const { createApp, start } = require('./lib/server-base');
const { db, save } = require('./lib/db');
const { mountContact } = require('./lib/util');
const { mountAuth, requireAuth } = require('./lib/auth');

const app = createApp();
mountAuth(app);

// Course list without the full lesson names (lighter payload)
const summary = (c) => ({ ...c, lessonCount: c.lessons.length, lessons: undefined });

function withProgress(enr) {
  const course = db().courses.find((c) => c.id === enr.courseId);
  if (!course) return null;
  const done = enr.completed.length;
  return {
    course: { ...course, lessonCount: course.lessons.length },
    completed: enr.completed,
    progress: Math.round((done / course.lessons.length) * 100),
    enrolledAt: enr.enrolledAt,
    completedAt: enr.completedAt || null,
  };
}

app.get('/api/courses', (req, res) => {
  const { category, level, q } = req.query;
  let list = db().courses;
  if (category) list = list.filter((c) => c.category === category);
  if (level) list = list.filter((c) => c.level === level);
  if (q) {
    const s = String(q).toLowerCase();
    list = list.filter((c) => `${c.title} ${c.summary} ${c.instructor}`.toLowerCase().includes(s));
  }
  res.json(list.map(summary));
});

app.get('/api/categories', (req, res) => res.json([...new Set(db().courses.map((c) => c.category))]));

app.get('/api/courses/:id', (req, res) => {
  const course = db().courses.find((c) => c.id === req.params.id);
  if (!course) return res.status(404).json({ error: 'Course not found' });
  res.json({ ...course, lessonCount: course.lessons.length });
});

app.post('/api/courses/:id/enroll', requireAuth, (req, res) => {
  const course = db().courses.find((c) => c.id === req.params.id);
  if (!course) return res.status(404).json({ error: 'Course not found' });
  const data = db();
  let enr = data.enrollments.find((e) => e.userId === req.user.id && e.courseId === course.id);
  if (enr) return res.json({ alreadyEnrolled: true, ...withProgress(enr) });
  enr = { userId: req.user.id, courseId: course.id, completed: [], enrolledAt: new Date().toISOString() };
  data.enrollments.push(enr);
  course.students += 1;
  save();
  res.status(201).json(withProgress(enr));
});

app.get('/api/my/enrollments', requireAuth, (req, res) => {
  const list = db().enrollments
    .filter((e) => e.userId === req.user.id)
    .map(withProgress)
    .filter(Boolean);
  res.json(list);
});

app.patch('/api/my/enrollments/:courseId', requireAuth, (req, res) => {
  const enr = db().enrollments.find((e) => e.userId === req.user.id && e.courseId === req.params.courseId);
  if (!enr) return res.status(404).json({ error: 'You are not enrolled in this course' });
  const course = db().courses.find((c) => c.id === enr.courseId);
  const lesson = Number(req.body && req.body.lesson);
  if (!Number.isInteger(lesson) || lesson < 0 || lesson >= course.lessons.length) {
    return res.status(400).json({ error: 'Invalid lesson' });
  }
  const done = Boolean(req.body.done);
  enr.completed = enr.completed.filter((n) => n !== lesson);
  if (done) enr.completed.push(lesson);
  enr.completed.sort((a, b) => a - b);
  enr.completedAt = enr.completed.length === course.lessons.length ? (enr.completedAt || new Date().toISOString()) : null;
  save();
  res.json(withProgress(enr));
});

mountContact(app);
start(app, 'EduSpark Academy');
