# 🎓 EduSpark Academy

Online learning platform with user accounts, course enrolment and lesson-by-lesson progress tracking.

**Live demo:** https://syedmuxamilshah2021-byte.github.io/eduspark/

## Tech stack

- **Backend:** Node.js, Express (REST API)
- **Database:** JSON file store (`data/db.json`, created automatically from `data/seed.json`)
- **Frontend:** HTML5, CSS3 (responsive, no framework), vanilla JavaScript (Fetch API)
- **Auth:** email + password, scrypt password hashing, bearer-token sessions

## Features

- Sign up / log in with hashed passwords (scrypt) and token sessions
- Course catalogue from the API with category, level and keyword filters
- Course detail page with curriculum, instructor and one-click enrolment
- Student dashboard: enrolled courses, mark lessons complete, progress bars and certificates on 100%
- Profile update and password change
- Protected routes on the server (401 when not logged in) and redirect to login on the client
- Contact form, responsive layout, floating WhatsApp button

## Pages

- `/` - Home
- `/courses` - All Courses
- `/course` - Course Details
- `/login` - Login
- `/register` - Create Account
- `/dashboard` - My Dashboard
- `/about` - About Us
- `/contact` - Contact

## API endpoints

| Method | Route | Description |
|---|---|---|
| POST | `/api/auth/register` | Create an account |
| POST | `/api/auth/login` | Log in |
| POST | `/api/auth/logout` | Log out |
| GET / PATCH | `/api/auth/me` | Current user / update profile |
| GET | `/api/courses?category=&level=&q=` | List courses |
| GET | `/api/courses/:id` | Course details |
| POST | `/api/courses/:id/enroll` | Enrol (login required) |
| GET | `/api/my/enrollments` | My courses with progress (login required) |
| PATCH | `/api/my/enrollments/:courseId` | Mark a lesson done / undone (login required) |
| POST | `/api/contact` | Send a message |

## Run locally

```bash
npm install
npm start
```

Then open http://localhost:3000

## GitHub Pages demo

GitHub Pages only serves static files, so `docs/` holds a static build where the same API code runs in the browser and data is saved in `localStorage`. After changing the app, rebuild it with `npm run build:pages` and commit `docs/`.

Pages settings: Deploy from a branch, branch `main`, folder `/docs`.

## Deploy (free) on Render

1. Push this folder to a GitHub repo.
2. On render.com: New > Web Service > pick the repo.
3. Build command: `npm install` | Start command: `npm start`.
4. (Optional) add env var `ADMIN_KEY`.

Note: on free hosts the JSON data resets when the server restarts. That is fine for a portfolio demo.

## Contact

WhatsApp: [0331-0331124](https://wa.me/923310331124)
