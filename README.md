# LearnSphere — Learning Platform Student Portal

A polished, production-style student portal for an online learning platform:
browse a course catalogue, watch lessons, track progress, take timed quizzes
and earn a certificate. It echoes real LMS work — an instructor portal with
chunked video uploads to AWS S3, course authoring and quizzes — rebuilt here
as the student-facing side.

> **Live demo data:** courses load from a simulated API layer (`lib/api.ts`)
> with realistic latency and occasional transient failures, so loading, error
> and retry states are real. Progress, bookmarks, recently-viewed courses and
> quiz results persist to `localStorage`.

## Features

### Course catalogue
- 6 realistic courses (React, TypeScript, Next.js, Machine Learning, Design
  Systems, Docker & AWS) with full syllabuses
- Search (debounced, 300 ms) plus filters for category, level, maximum
  duration and minimum rating
- Bookmark / favourite courses, bookmark-only view, and a recently-viewed strip
- Skeleton loading states and an error state with retry

### Course pages
- Full overview: syllabus with per-lesson completion ticks, instructor card,
  skills covered, quiz preview with your best attempt
- Dynamic metadata per course and a custom 404 page for unknown courses

### Lesson player
- Lesson list with progress, simulated video player with transcript-style
  lesson content and key points
- Mark lessons complete — the animated progress bar updates instantly and
  persists per course
- Previous / next navigation and a direct jump to the final quiz

### Timed quizzes
- Three question types: single choice, multi-select (exact match, no partial
  credit) and true/false
- Countdown timer with auto-submit, per-question review with explanations,
  pass mark (70%) and retake; submitting with questions still unanswered
  warns first and can jump to the first gap
- Keyboard support: press 1–4 to pick an option, ← → to move between questions
- Best attempt saved per course

### Certificate
- When a course reaches 100%, a certificate-style completion screen appears
  with the student name, course, date and a print button

### Across the app
- Responsive layout, accessible markup (labelled controls, `aria` roles on
  progress bars, radio groups and tabs, visible focus states)
- Toast-free by design: state changes are visible inline (progress bars,
  ticks, result badges)

## Tech stack

| Layer | Choice |
| --- | --- |
| Framework | Next.js 16 App Router (React 19) |
| Language | TypeScript (strict) |
| Styling | Tailwind CSS v4 |
| State | React Context + localStorage persistence |
| Testing | Vitest |

## Architecture

```
app/
  page.tsx                 # catalogue (client): search, filters, recently viewed
  courses/[id]/page.tsx    # course overview (server: awaits params, 404s if unknown)
  courses/[id]/learn/      # lesson player + quiz (server shell, client view)
  bookmarks/page.tsx       # saved courses
  not-found.tsx / loading.tsx
components/
  ProgressProvider.tsx     # learning state: lessons, bookmarks, recents, quiz attempts
  CourseCard.tsx           # catalogue card with progress + bookmark
  LearnView.tsx            # lesson player + tabs
  Quiz.tsx                 # timed quiz engine (3 question types, keyboard nav)
  Certificate.tsx          # completion screen
  ProgressBar.tsx
lib/
  data.ts                  # 6 courses, 31 lessons, 6 quizzes (seed content)
  api.ts                   # simulated async API: latency, failures, withRetry()
  progress.ts              # pure logic: progress %, quiz scoring, filtering
  progress.test.ts         # 15 unit tests for the logic above
```

What makes it more than a basic tutorial app:

- **Simulated backend** — `lib/api.ts` behaves like a real API: 350–900 ms
  latency, ~10% transient failure rate, and `withRetry()` with exponential
  back-off. The catalogue has genuine loading, error and retry states.
- **Real state management** — a single typed context owns all learning state
  and persists it to `localStorage` on every change; components read it
  through one hook (`useProgress`).
- **Server/client split done properly** — route segments are server components
  (awaited `params`, `notFound()`, per-course metadata) while all
  interactivity lives in client components below them.
- **Tested logic** — progress calculation, quiz scoring (including the
  no-partial-credit rule for multi-select), catalogue filtering and the
  recently-viewed list are covered by Vitest.
- **Accessibility** — quizzes use real `radiogroup`/`radio`/`checkbox` roles
  with keyboard support, progress bars expose `aria-valuenow`, and every
  image-like region has a label.

## How to run

```bash
npm install
npm run dev        # start the dev server (http://localhost:3000)
npm run build      # production build
npm start          # serve the production build locally
npm test           # run the Vitest suite
```

## Screenshots

_Add screenshots here after running the app locally._

## Author

Ehsan Elahi — [github.com/Ehsan-Elahi](https://github.com/Ehsan-Elahi)
