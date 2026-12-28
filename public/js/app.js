/* EduSpark Academy - page logic */
(function () {
  const { api, store, toast, esc, money, param, handleForm, fmtDate, statCards, auth } = window.App;
  const price = (p) => (p === 0 ? 'Free' : money(p));

  function courseCard(c) {
    return `
      <a class="card card-hover course-card" href="/course?id=${encodeURIComponent(c.id)}">
        <div class="card-media">${c.emoji}</div>
        <span class="badge">${esc(c.category)}</span> <span class="badge badge-gray">${esc(c.level)}</span>
        <h3 style="margin-top:10px">${esc(c.title)}</h3>
        <p class="muted" style="font-size:.9rem">${esc(c.summary)}</p>
        <p class="muted" style="font-size:.85rem;margin:0">👤 ${esc(c.instructor)} · ${c.lessonCount} lessons · ${c.hours} hrs</p>
        <div class="card-row">
          <span class="rating">★ ${c.rating} <span class="muted">(${c.students.toLocaleString()})</span></span>
          <span class="price">${price(c.price)}</span>
        </div>
      </a>`;
  }

  async function initHome() {
    const grid = document.getElementById('topCourses');
    try {
      const list = await api.get('/api/courses');
      grid.innerHTML = list.sort((a, b) => b.students - a.students).slice(0, 3).map(courseCard).join('');
    } catch (e) { grid.innerHTML = `<div class="empty">${esc(e.message)}</div>`; }
  }

  async function initCourses() {
    const grid = document.getElementById('coursesGrid');
    const q = document.getElementById('cSearch');
    const cat = document.getElementById('cCategory');
    const lvl = document.getElementById('cLevel');
    try {
      const cats = await api.get('/api/categories');
      cat.innerHTML += cats.map((c) => `<option>${esc(c)}</option>`).join('');
    } catch (e) { /* ignore */ }
    let t;
    async function load() {
      try {
        const list = await api.get(`/api/courses?category=${encodeURIComponent(cat.value)}&level=${encodeURIComponent(lvl.value)}&q=${encodeURIComponent(q.value.trim())}`);
        grid.innerHTML = list.length ? list.map(courseCard).join('') : '<div class="empty">No courses found.</div>';
      } catch (e) { grid.innerHTML = `<div class="empty">${esc(e.message)}</div>`; }
    }
    cat.addEventListener('change', load);
    lvl.addEventListener('change', load);
    q.addEventListener('input', () => { clearTimeout(t); t = setTimeout(load, 250); });
    load();
  }

  async function initCourse() {
    const courseId = param('id');
    if (!courseId) { location.replace('/courses'); return; }
    const info = document.getElementById('courseInfo');
    const box = document.getElementById('enrollBox');
    let course;
    try {
      course = await api.get('/api/courses/' + encodeURIComponent(courseId));
    } catch (e) {
      info.innerHTML = `<div class="empty">${esc(e.message)}. <a href="/courses">All courses</a></div>`;
      box.classList.add('hidden');
      return;
    }
    document.title = course.title + ' | EduSpark Academy';
    document.getElementById('courseTitle').textContent = course.title;
    document.getElementById('courseSub').textContent = `${course.category} · ${course.level} · by ${course.instructor}`;
    info.innerHTML = `
      <div class="card-media" style="height:220px;font-size:6rem">${course.emoji}</div>
      <h2>${esc(course.title)}</h2>
      <p class="muted">${esc(course.summary)}</p>
      <div class="grid grid-3" style="margin:18px 0">
        <div><strong>${course.lessonCount}</strong><br><span class="muted">Lessons</span></div>
        <div><strong>${course.hours} hours</strong><br><span class="muted">Total content</span></div>
        <div><strong>★ ${course.rating}</strong><br><span class="muted">${course.students.toLocaleString()} students</span></div>
      </div>
      <h3>Curriculum</h3>
      <ol class="curriculum">${course.lessons.map((l) => `<li>${esc(l)}</li>`).join('')}</ol>
      <h3 style="margin-top:22px">Your instructor</h3>
      <p><strong>${esc(course.instructor)}</strong><br><span class="muted">${esc(course.instructorRole)}</span></p>`;

    let enrolled = false;
    if (auth.loggedIn()) {
      try {
        const mine = await api.get('/api/my/enrollments');
        enrolled = mine.some((m) => m.course.id === course.id);
      } catch (e) { /* not logged in anymore */ }
    }
    function renderBox() {
      box.innerHTML = `
        <div class="price" style="font-size:1.8rem">${price(course.price)}</div>
        <p class="muted" style="font-size:.9rem">Lifetime access · Certificate on completion</p>
        ${enrolled
          ? '<span class="badge badge-green">✓ You are enrolled</span><a class="btn btn-block" style="margin-top:14px" href="/dashboard">Go to Dashboard</a>'
          : `<button class="btn btn-block" id="enrollBtn">${course.price ? 'Enrol Now' : 'Enrol for Free'}</button>
             <p class="muted" style="font-size:.82rem;margin-top:10px">${auth.loggedIn() ? '' : 'You will be asked to log in or sign up first.'}${course.price ? ' Demo checkout: no real payment is taken.' : ''}</p>`}
        <ul class="list-check" style="margin-top:16px">
          <li>${course.lessonCount} step-by-step lessons</li><li>Hands-on project</li><li>Progress tracking</li>
        </ul>`;
    }
    renderBox();
    box.addEventListener('click', async (e) => {
      if (e.target.id !== 'enrollBtn') return;
      if (!auth.require()) return;
      e.target.disabled = true;
      try {
        await api.post(`/api/courses/${encodeURIComponent(course.id)}/enroll`);
        enrolled = true;
        renderBox();
        toast('Enrolled! Find it in your dashboard.');
      } catch (err) { toast(err.message, 'error'); e.target.disabled = false; }
    });
  }

  async function initDashboard() {
    if (!auth.require()) return;
    const list = document.getElementById('myCourses');
    const user = auth.user() || {};
    document.getElementById('hello').textContent = `Welcome, ${user.name || 'student'} 👋`;
    document.getElementById('pname').value = user.name || '';

    function courseBlock(m) {
      const c = m.course;
      return `
        <div class="card my-course" data-course="${esc(c.id)}">
          <div class="card-row" style="margin-top:0;flex-wrap:wrap">
            <div style="display:flex;gap:14px;align-items:center">
              <div class="icon-box" style="margin:0">${c.emoji}</div>
              <div><h3 style="margin:0">${esc(c.title)}</h3><span class="muted" style="font-size:.88rem">Enrolled ${fmtDate(m.enrolledAt)} · ${m.completed.length}/${c.lessonCount} lessons</span></div>
            </div>
            ${m.progress === 100 ? '<span class="badge badge-green">🏅 Certificate earned</span>' : `<strong>${m.progress}%</strong>`}
          </div>
          <div class="progress"><span style="width:${m.progress}%"></span></div>
          <details ${m.progress < 100 ? 'open' : ''}>
            <summary>Lessons</summary>
            <div class="lessons">
              ${c.lessons.map((l, i) => `
                <label class="lesson"><input type="checkbox" data-lesson="${i}" ${m.completed.includes(i) ? 'checked' : ''}> <span>${i + 1}. ${esc(l)}</span></label>`).join('')}
            </div>
          </details>
        </div>`;
    }

    let data = [];
    function renderStats() {
      const done = data.filter((m) => m.progress === 100).length;
      const lessons = data.reduce((s, m) => s + m.completed.length, 0);
      document.getElementById('dashStats').innerHTML = statCards([
        ['Courses enrolled', data.length], ['Lessons completed', lessons], ['Certificates', done],
      ]);
    }
    async function load() {
      data = await api.get('/api/my/enrollments');
      renderStats();
      list.innerHTML = data.length ? data.map(courseBlock).join('')
        : '<div class="card empty">You have not enrolled in any course yet.<br><br><a class="btn" href="/courses">Browse Courses</a></div>';
    }

    list.addEventListener('change', async (e) => {
      const cb = e.target.closest('[data-lesson]');
      if (!cb) return;
      const block = cb.closest('[data-course]');
      try {
        const updated = await api.patch('/api/my/enrollments/' + encodeURIComponent(block.dataset.course), { lesson: Number(cb.dataset.lesson), done: cb.checked });
        data = data.map((m) => (m.course.id === updated.course.id ? updated : m));
        block.outerHTML = courseBlock(updated);
        renderStats();
        if (updated.progress === 100 && cb.checked) toast('🎉 Course completed! Certificate unlocked.');
      } catch (err) { cb.checked = !cb.checked; toast(err.message, 'error'); }
    });

    handleForm(document.getElementById('profileForm'), async (d, form) => {
      const body = { name: d.name };
      if (d.newPassword) { body.newPassword = d.newPassword; body.currentPassword = d.currentPassword; }
      const u = await api.patch('/api/auth/me', body);
      store.set('user', u);
      document.getElementById('hello').textContent = `Welcome, ${u.name} 👋`;
      form.elements.currentPassword.value = '';
      form.elements.newPassword.value = '';
      toast('Profile updated');
    });

    load().catch((e) => { list.innerHTML = `<div class="empty">${esc(e.message)}</div>`; });
  }

  document.addEventListener('DOMContentLoaded', () => {
    const inits = { index: initHome, courses: initCourses, course: initCourse, dashboard: initDashboard };
    const fn = inits[document.body.dataset.page];
    if (fn) fn();
  });
})();
