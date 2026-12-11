# Assessment summary – TDD Kata: Event Ticket Booking System

This is my own summary of the Incubyte assessment brief, kept as a reference while building.

## Backend API (RESTful)
- Tech: Node.js/TypeScript (Express). Database: SQLite through Prisma (an in-memory DB is not allowed).
- Users register and log in. Token-based auth (JWT) protects endpoints.

| Method | Path | Access |
|---|---|---|
| POST | /api/auth/register | public |
| POST | /api/auth/login | public |
| POST | /api/events | admin |
| GET | /api/events | logged in – upcoming events |
| GET | /api/events/search | logged in – name, venue, category, date range, price range |
| PUT | /api/events/:id | admin |
| DELETE | /api/events/:id | admin |
| POST | /api/events/:id/book | logged in – body `{ "tickets": 2 }` |
| POST | /api/events/:id/add-seats | admin – body `{ "seats": 50 }` |
| GET | /api/bookings/me | logged in |
| POST | /api/bookings/:id/cancel | booking owner |

Event fields: id, unique event code, name, venue, category (concert, conference, sports, theatre), date and time, ticket price, seats available.

## Business rules
- **Unique event code**: adding or updating an event with an existing code is rejected with a clear error.
- **Ticket count**: an integer ≥ 1 and ≤ seats available. Invalid requests are rejected and seats don't change.
- **No past events**: an event that has already started can't be booked.
- **Booking record**: user, event, tickets, total price (price at booking × tickets), booked at, status (confirmed or cancelled).
- **Cancellation**: only by the owner, only before the event starts, and not twice. Seats are returned.

## Frontend (React + Tailwind SPA)
- Register and login forms.
- A dashboard of upcoming events, with search and filters.
- A Book button with ticket quantity. It's disabled when the event is sold out or has started.
- A My Bookings page, with Cancel on bookings that can still be cancelled.
- Admin UI to add, update and delete events, and to add seats.
- Visually appealing and responsive.

## Process
- TDD with a visible Red → Green → Refactor commit history, and high meaningful coverage.
- Clean code and SOLID, with clear naming and docs.
- Frequent, descriptive commits.
- An AI co-author trailer on every AI-assisted commit.

## Deliverables
- A public GitHub repo, or a git bundle (`git bundle create <full-name>.bundle --all`).
- README covering: project explanation, local setup (backend + frontend), screenshots, a **"My AI Usage"** section (tools, how they were used, reflection), and a test report.
- `prompts/`: every AI chat session, exported raw and unedited. Only credentials, personal info and paths may be redacted.
- Optional: a live deployment.
- The repo must be fresh, with its first commit after receiving the assessment. No reuse and no plagiarism.
