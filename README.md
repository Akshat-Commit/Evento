# Evento – Event Ticket Booking System

[![CI](https://github.com/Akshat-Commit/Evento/actions/workflows/ci.yml/badge.svg)](https://github.com/Akshat-Commit/Evento/actions/workflows/ci.yml)

A full-stack ticket booking app, built **test-first** for the Incubyte TDD kata.
People browse and search upcoming events, book tickets and cancel them. Admins create, edit and delete
events and add seats. Every business rule in the brief is covered by an automated test, and the git history
shows each behaviour as a failing test (RED) followed by the code that makes it pass (GREEN).

**Live demo:** <https://evento-murex.vercel.app> · **API:** <https://evento-api-fyc9.onrender.com/api/health>

> The live API runs on Render's free plan. It sleeps after 15 minutes without visitors, so the first request can
> take up to a minute, and its database starts fresh on every restart (see [Known limitations](#known-limitations)).
> Register a new account to try it. Admin access is available on request.

![Events dashboard](docs/screenshots/events.png)

---

## Contents

- [Features](#features)
- [Screenshots](#screenshots)
- [Tech stack](#tech-stack)
- [Run it locally](#run-it-locally)
- [API](#api)
- [Business rules](#business-rules)
- [Test report](#test-report)
- [How it was built: TDD](#how-it-was-built-tdd)
- [CI/CD and deployment](#cicd-and-deployment)
- [Project structure](#project-structure)
- [Known limitations](#known-limitations)
- [My AI Usage](#my-ai-usage)
- [Credits](#credits)

## Features

**Everyone (after logging in)**
- Register and log in (passwords hashed with bcrypt, JWT sessions for 24 hours).
- Browse upcoming events in a poster spotlight and a card grid, by category tile, or with search
  (name, venue, category, date range, price range) and live suggestions in the header.
- Book 1 or more tickets in a dialog with a ticket stepper and a running total.
- **My Bookings**: every booking with its status. Cancel a confirmed booking any time before the show starts.
- **Live now**: a show stays listed for 3 hours after it starts, marked "Live now" with booking closed.

**Admins**
- Create events (code, name, venue, category, date and time, price, seats, poster, description).
- Edit any field, delete events with no confirmed bookings, and add seats.

**Quality**
- Clear errors everywhere: the API answers `{ "error": "<message>" }` with the right status code, and the UI shows
  that message next to the field or in the dialog.
- Accessible: keyboard friendly, labelled controls, focus returned after dialogs, status in text and not only
  colour, reduced motion respected.
- Responsive from phones to wide screens. The look comes from one design system,
  [`frontend/DESIGN.md`](frontend/DESIGN.md), in Google's DESIGN.md format.

## Screenshots

| | |
|---|---|
| **Log in**<br>![Log in](docs/screenshots/login.png) | **Register**<br>![Register](docs/screenshots/register.png) |
| **Book tickets**<br>![Booking dialog](docs/screenshots/booking-dialog.png) | **Admin: manage events**<br>![Admin events](docs/screenshots/admin.png) |
| **Admin: new event**<br>![New event form](docs/screenshots/admin-new-event.png) | **Phone**<br><img src="docs/screenshots/mobile-events.png" alt="Events on a phone" width="260"> |

<details>
<summary><b>My Bookings</b> (confirmed, cancelled and a live show)</summary>

![My Bookings](docs/screenshots/my-bookings.png)
</details>

<details>
<summary><b>The whole events page</b></summary>

![Events page, full length](docs/screenshots/events-full.png)
</details>

## Tech stack

| Part | Tools |
|---|---|
| Backend | Node 24, TypeScript, Express 5, Prisma ORM with SQLite (a file database), JWT, bcrypt |
| Backend tests | Jest, Supertest (real HTTP calls against a separate test database) |
| Frontend | React 19, Vite, TypeScript, Tailwind CSS v4, React Router, `motion` |
| Frontend tests | Vitest, React Testing Library, user-event |
| Design | [`frontend/DESIGN.md`](frontend/DESIGN.md) checked with `designmd lint`; the Tailwind theme is generated from it |
| CI/CD | GitHub Actions, Render (API), Vercel (frontend) |

The backend is layered: **routes → controllers → services (business rules) → repositories (Prisma)**.
Services receive their repositories and a clock through the constructor, so business rules are unit-tested
with fakes and a pinned time.

## Run it locally

**Needs:** Node 20.12 or newer (Node 24 recommended) and npm.

### 1. Backend (port 4000)

```bash
cd backend
npm install
cp .env.example .env        # Windows PowerShell: Copy-Item .env.example .env
```

Open `backend/.env` and fill in:
- `JWT_SECRET`: at least 32 characters. Make one with
  `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`.
- `ADMIN_EMAIL` and `ADMIN_PASSWORD` (8–72 characters): the admin account the seed creates.

```bash
npx prisma migrate deploy   # create the SQLite database (prisma/dev.db)
npm run seed                # create the admin account from .env
npm run seed:demo           # optional: four demo events with posters
npm run dev                 # API on http://localhost:4000
```

### 2. Frontend (port 5173)

```bash
cd frontend
npm install
npm run dev                 # http://localhost:5173
```

The frontend needs no settings: Vite forwards `/api` to the backend on port 4000.

### 3. Tests and checks

| Where | Command | What it does |
|---|---|---|
| `backend/` | `npm test` | All backend tests, one file at a time, against a throwaway `prisma/test.db` |
| `backend/` | `npm run test:coverage` | The same, with a coverage report in `backend/coverage/` |
| `backend/` | `npm run build` | Type-check and compile |
| `frontend/` | `npm test` | All frontend tests (the clock is pinned, so dates never drift) |
| `frontend/` | `npm run lint` | oxlint |
| `frontend/` | `npm run design:lint` | Checks `DESIGN.md`, including colour contrast (WCAG AA) |
| `frontend/` | `npm run build` | Type-check and production build |

## API

All routes except register and login need `Authorization: Bearer <token>`. Errors are always
`{ "error": "<message>" }`.

| Method | Path | Who | What |
|---|---|---|---|
| POST | `/api/auth/register` | anyone | Create a user account (role is always USER) |
| POST | `/api/auth/login` | anyone | Returns `{ token, user }` |
| GET | `/api/events` | logged in | Upcoming events (including shows live in the last 3 hours) |
| GET | `/api/events/search` | logged in | Filters: `name`, `venue`, `category`, `dateFrom`, `dateTo`, `minPrice`, `maxPrice` |
| POST | `/api/events` | admin | Create an event |
| PUT | `/api/events/:id` | admin | Change any subset of fields |
| DELETE | `/api/events/:id` | admin | Delete (refused with 409 if it has confirmed bookings) |
| POST | `/api/events/:id/add-seats` | admin | Add seats |
| POST | `/api/events/:id/book` | logged in | Book `{ "tickets": n }` |
| GET | `/api/bookings/me` | logged in | My bookings, newest first |
| POST | `/api/bookings/:id/cancel` | owner | Cancel before the event starts |
| GET | `/api/health` | anyone | `{ "status": "ok" }` |

## Business rules

Each rule has named tests. Decisions the brief left open (D1–D9) are recorded in
[`docs/specs/evento-spec.md`](docs/specs/evento-spec.md) and cited in code comments.

| Rule | Behaviour |
|---|---|
| Unique event code | On create **and** update; a taken code returns 409 |
| Ticket count | A whole number from 1 to the seats left; otherwise 400 and the seats stay unchanged |
| No booking of past events | From the exact start time an event cannot be booked (400) |
| Booking record | Stores user, event, tickets, total price (price at booking × tickets), booked-at time and status CONFIRMED/CANCELLED; a later price change does not alter the total |
| Cancellation | Owner only (403), only before the start, never twice (409); the seats come back exactly once |
| Admin only | Create, update, delete and add seats (403 for others) |
| No overselling | Seats are checked and taken in one database statement inside a transaction; tested with 5 and 10 people booking at the same moment |
| Live window | A show stays listed for 3 hours after it starts, shown as "Live now", with booking and cancelling closed |

## Test report

Run on 13 Dec 2026, every one passing, and run again by CI on every push.

| Suite | Files | Tests | Result |
|---|---:|---:|---|
| Backend (Jest + Supertest) | 22 | 185 | ✅ all passing |
| Frontend (Vitest + React Testing Library) | 22 | 145 | ✅ all passing |

**Backend coverage** (`npm run test:coverage`):

| Statements | Branches | Functions | Lines |
|---:|---:|---:|---:|
| 98.0% | 95.2% | 100% | 98.0% |

What the tests cover:
- **Backend HTTP tests** (`backend/tests/<module>.<action>.test.ts`) call the real Express app against a fresh
  SQLite database: auth, every event and booking endpoint, validation, permissions, error shapes, security
  headers, the demo seed, and concurrent bookings and cancels.
- **Backend unit tests** (`backend/tests/unit/`) check the business rules with fake repositories and a pinned
  clock, including the exact-millisecond edges of "started" and of the 3-hour live window.
- **Frontend tests** are page-level and use the app the way a person does (roles, labels, keyboard): login and
  register, search and filters, booking, My Bookings, the admin screens, menus, toasts and focus handling.
  The API is mocked at the module boundary and the clock is frozen.
- One test checks that the frontend and backend use the same live window, so the two cannot drift apart.

<details>
<summary>Sample output</summary>

```text
backend$ npm run test:coverage
Test Suites: 22 passed, 22 total
Tests:       185 passed, 185 total
All files    |   98.02 |    95.18 |     100 |   97.97 |

frontend$ npm test
 Test Files  22 passed (22)
      Tests  145 passed (145)
```
</details>

## How it was built: TDD

The history is meant to be read. Each behaviour was added in this order:

1. `test: ... (RED)`: a failing test that describes the behaviour.
2. `feat: ... (GREEN)`: the least code that makes it pass.
3. `refactor: ...`: clean-up while the tests stay green, when there was something to clean.

At the time of writing the history has **56 RED/GREEN pairs** and **12 refactor commits**. Every AI-assisted
commit carries a `Co-authored-by: Claude <noreply@anthropic.com>` trailer.

Being open about the exceptions:
- **Characterisation tests.** A few tests pinned behaviour that already worked (for example the exact moment
  booking closes, and the edges of the live window). They passed when written, so they are committed as
  `test: ... (characterisation)`. Each was checked by breaking the rule on purpose and watching the test fail.
- **Visual polish without tests.** Six `feat:` commits are animation and layout polish (page fade, scroll
  reveal, nav slide, stepper shake, animated login grid, footer). The footer links and the stepper's limits are
  still untested; they are next on the list.
- **One bundled pair.** A review found five small UI bugs that were fixed as one RED/GREEN pair rather than five.
- **A bug found by CI.** The first GitHub Actions run failed: on Linux, 10 bookings at the same moment fought over
  SQLite's single write lock and some timed out. A stricter test (RED) and a write queue for booking and cancel
  transactions (GREEN) fixed it.

## CI/CD and deployment

- **CI:** [`.github/workflows/ci.yml`](.github/workflows/ci.yml) runs on every push and pull request.
  - Backend job: type-check and build, then all tests with coverage (uploaded as an artifact).
  - Frontend job: lint, the DESIGN.md lint, a check that `theme.css` still matches DESIGN.md, the tests, and the build.
- **API on Render:** [`render.yaml`](render.yaml). Each start applies migrations, creates the admin account and
  adds the demo events, then starts the server. Render redeploys after CI passes on `main`.
- **Frontend on Vercel:** [`frontend/vercel.json`](frontend/vercel.json) forwards `/api/*` to the Render API, so
  the browser sees one site and no CORS setup is needed. Every push to `main` redeploys.

## Project structure

```text
backend/
  prisma/            schema and migrations (SQLite)
  src/
    auth/            register, login, JWT, password hashing, admin seed
    events/          event routes, controller, service, repository, validation, demo seed
    bookings/        booking routes, controller, service, repository
    middleware/      auth guard, admin guard, security headers
    errors/          error types and the JSON error handler
    shared/          clock, shared words and limits (e.g. LIVE_FOR_MS)
    db/              Prisma client and the write queue
  tests/             HTTP tests; unit/ for service tests
frontend/
  DESIGN.md          design tokens and rules (source of truth for the look)
  public/posters/    event posters
  src/
    api/             typed API client (the only code that talks HTTP)
    auth/            session, login and register
    events/          cards, spotlight, booking dialog, search, availability rules
    admin/           event form, add seats, delete dialog
    components/      header, menu, footer, modal, buttons, toasts
    pages/           pages and their tests
docs/
  ASSESSMENT.md      the brief
  specs/             the spec with decisions D1–D9
  plans/             the build plan
  screenshots/       images used in this README
prompts/             raw AI chat exports (unedited)
```

## Known limitations

- **Free hosting resets the live database.** Render's free plan has no lasting disk, so the SQLite file starts
  fresh whenever the server restarts: after a deploy, or when it wakes after 15 minutes idle. The admin account
  and demo events come back by themselves; registered users and bookings do not. A paid disk or a hosted
  database (e.g. PostgreSQL) would fix this.
- **Slow first request** after the free server sleeps (up to about a minute).
- **One server instance.** SQLite allows one writer at a time, and the write queue works within one process.
  Running several API instances would need a database server such as PostgreSQL.
- **Session in localStorage.** Simple and survives reloads, but a script injected into the page could read it.
  The app never renders raw HTML, which keeps that risk low. HTTP-only cookies would be stronger.
- **No email verification or password reset.**
- **No end time for events.** The 3-hour live window stands in for one.
- **Poster artwork** shows its own printed dates, which may differ from an event's real date in the app.

## My AI Usage

### Tools

- **Claude Code** (Anthropic's coding agent, in the Claude desktop app) as a pair programmer for the whole project.
- **Incubyte's bee plugin** for Claude Code, as Incubyte suggested:
  - `/bee:spec-writer` to turn the brief into a spec with open decisions D1–D9;
  - `/bee:planner` for a slice-by-slice build plan;
  - `/bee:review`: seven reviewers (behaviour, code quality, tests, coupling, team practices, project rules,
    AI-friendliness) over the whole branch.
- **Claude Code `/code-review`** for bug-focused reviews of the changes.
- **21st.dev** (through its MCP connector) to find UI references and check components against design rules.
- **Google's DESIGN.md format and `designmd` CLI** to keep design tokens in one checked file.

### How I used them

- **Spec and plan first.** AI helped turn the brief into acceptance criteria and surfaced the decisions the brief
  left open (who can create admins, partial updates, deleting events with bookings, what counts as "started").
  I made each decision; they are recorded as D1–D9.
- **Strict RED → GREEN.** For each behaviour Claude wrote the failing test first. I checked that it failed for the
  right reason, then it wrote the smallest code to pass, followed by refactors. Claude made the commits with the
  co-author trailer.
- **Reviews as a second pair of eyes.** The bee review and `/code-review` found real bugs:
  - dialogs that could close while a request was still running;
  - a search suggestion that stayed stale after pressing Enter;
  - an edit that dropped the seconds from a start time;
  - a test that would have started failing on its own in May 2027.

  Each was fixed test-first.
- **CI caught what my machine could not.** The first GitHub Actions run exposed a concurrency bug that only
  appears on Linux. It was reproduced locally on Linux (WSL), then fixed test-first.
- **Design and deployment.** AI helped write `DESIGN.md`, the CI workflow, and the Render and Vercel config.
  I created the accounts and set the secrets myself.
- **Transparency.** Every AI-assisted commit has the co-author trailer, and the raw chat history is in
  [`prompts/`](prompts/), unedited.

### Reflection

> _To be written by me, in my own words: what worked well with AI, where I had to correct or steer it, what I
> learned about TDD, and what I would do differently._

## Credits

- Built by [Akshat-Commit](https://github.com/Akshat-Commit) for the Incubyte TDD assessment.
- UI ideas from these [21st.dev](https://21st.dev) components, used as **visual references only**. The Evento code
  is my own, built on the DESIGN.md tokens. Full list and notes: [`docs/design-references.md`](docs/design-references.md).
  - [Event RSVP Card](https://21st.dev/@cnippet-dev/components/v-card-19) for the event card details.
  - [Ticket Card](https://21st.dev/@ham7a311/components/ticket-card) for the booking card's tear line.
  - [Quantity Stepper](https://21st.dev/@arihantcodes_1f7b8c4d/components/quantity-stepper) for the ticket stepper.
  - [Toast (Geist)](https://21st.dev/@shugar/components/toast) for the toasts.
  - [Skeleton (shadcn/ui)](https://21st.dev/@shadcn/components/skeleton) for the loading skeletons.
  - [Stagger Reveal Grid](https://21st.dev/@pulkitxm/components/stagger-reveal-grid) for the scroll reveal.
  - [Presence Fade](https://21st.dev/@corr/components/presence-fade) for the page transitions.
  - [Button (Fluid Functionalism)](https://21st.dev/@micka_design/components/button) and
    [coss Button](https://21st.dev/@coss.com/components/coss-button) for the button styles.
- [Animated Grid Pattern](https://github.com/magicuidesign/magicui) by Magic UI (MIT licence, code adapted with the
  licence kept in the file) for the grid behind the login logo.
- [DESIGN.md](https://github.com/google-labs-code/design.md) format by Google (Apache-2.0).
- Event posters were supplied by the author for this demo.
