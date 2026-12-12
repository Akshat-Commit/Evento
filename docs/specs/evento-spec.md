# Spec: Evento – Event Ticket Booking System

- [x] Reviewed (developer accepted decisions D1–D9 on 2026-12-12)

## Overview
Evento lets people sign up, browse and search upcoming events, book tickets, and cancel bookings. Admins create, update and delete events and add seats. It is the Incubyte TDD kata: a REST API (Express + Prisma/SQLite + JWT) and a React + Tailwind SPA, built strictly test-first.

Requirements come from `docs/ASSESSMENT.md` and `CLAUDE.md`. Where those documents leave something open, this spec picks a default and lists it under **Decisions to confirm**.

How to read this spec:
- Each slice is small and vertical, and builds on the slices before it. Build them in the order shown.
- Each AC is meant to be roughly **one test**, so one RED, GREEN, REFACTOR cycle and one commit series.
- Status codes and error messages appear in the API Shape section. The ACs describe behaviour.

---

## Decisions (gaps in the brief) – confirmed by the developer on 2026-12-12

| # | Question | Decision |
|---|---|---|
| D1 | How does an admin account come into existence? | A seed script creates one admin from env vars (`ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_NAME`). Public registration always creates role `USER`, and a `role` sent in the register body is ignored. |
| D2 | Registration validation rules | name, email and password are required. Email must look like an email. Password needs at least 8 characters. |
| D3 | How long a login token lasts | 24 hours. The secret comes from the `JWT_SECRET` env var. |
| D4 | Search matching | name and venue match partially and ignore case. Category must match exactly. Date range and price range are inclusive. All filters are combined with AND. Only upcoming events are returned. |
| D5 | PUT /api/events/:id: full or partial update? | Partial. Any subset of the event fields may be sent, and fields that are sent are validated the same way as on create. |
| D6 | Deleting an event that has confirmed bookings | Rejected with 409. Events with no bookings, or only cancelled bookings, can be deleted. |
| D7 | Status code for cancelling twice, or cancelling after the event started | 409 for already cancelled. 400 for an event that has already started. |
| D8 | Can admins book tickets? | Yes. Any logged-in user can book. Admins cannot cancel other users' bookings, because the brief says owner only. |
| D9 | When an event counts as "started" | Its date and time is at or before the current server time. Dates are stored and exchanged as ISO-8601 in UTC. |

---

## Already done (built and tested)
- [x] `GET /api/health` returns `{ status: "ok" }`
- [x] User can register with name, email and password and gets back `{ user: { id, name, email, role } }`
- [x] Password is stored hashed and never appears in any response
- [x] Registering with an email that is already registered is rejected with "Email is already registered"

---

# Backend slices

## Slice B1: Registration validation
- [ ] Registering without a name is rejected with a clear error
- [ ] Registering without an email is rejected with a clear error
- [ ] Registering without a password is rejected with a clear error
- [ ] Registering with an invalid email format is rejected with a clear error
- [ ] Registering with a password shorter than 8 characters is rejected with a clear error
- [ ] A rejected registration creates no user
- [ ] A newly registered user always has role USER, even if the request asks for ADMIN

## Slice B2: Login with JWT
- [ ] User can log in with a registered email and password and gets back a token and their public user details
- [ ] The token identifies the user and their role
- [ ] Logging in with a wrong password is rejected with "Invalid email or password"
- [ ] Logging in with an unknown email is rejected with the same "Invalid email or password" message
- [ ] Logging in without an email or password is rejected with a clear error
- [ ] The login response never includes the password or password hash

## Slice B3: Protected routes and the admin guard (walking skeleton for events)
Tested through `POST /api/events` with a valid event body.
- [ ] A request without a token is rejected as unauthenticated
- [ ] A request with a malformed or tampered token is rejected as unauthenticated
- [ ] A request with an expired token is rejected as unauthenticated
- [ ] A logged-in non-admin is rejected as forbidden
- [ ] A logged-in admin can create an event and gets back the created event with its id
- [ ] The seed script creates the admin account from environment variables
- [ ] Running the seed script twice does not create a duplicate admin

## Slice B4: Event validation and unique event code
- [ ] Creating an event without one of the required fields (code, name, venue, category, date, ticketPrice, seatsAvailable) is rejected with a clear error
- [ ] Creating an event with a category other than concert, conference, sports or theatre is rejected
- [ ] Creating an event with an invalid date is rejected
- [ ] Creating an event with a negative ticket price is rejected
- [ ] Creating an event with seats that are negative or not a whole number is rejected
- [ ] Creating an event with a code that already exists is rejected with "Event code already exists"
- [ ] A rejected create leaves the number of events unchanged

## Slice B5: List upcoming events
- [ ] A logged-in user sees all events whose date is still in the future
- [ ] Events that have already started are not listed
- [ ] Events are listed soonest first
- [ ] Each listed event includes id, code, name, venue, category, date, ticketPrice and seatsAvailable
- [ ] An empty list is returned when there are no upcoming events
- [ ] Listing events without a token is rejected as unauthenticated

## Slice B6: Search events
- [ ] Searching by name returns upcoming events whose name contains the text, ignoring case
- [ ] Searching by venue returns upcoming events whose venue contains the text, ignoring case
- [ ] Searching by category returns only upcoming events in that category
- [ ] Searching by date range returns only events between the from and to dates, inclusive
- [ ] Searching by price range returns only events priced between the min and max, inclusive
- [ ] Combining several filters returns only events that match all of them
- [ ] Searching with no filters returns all upcoming events
- [ ] Search never returns events that have already started
- [ ] An invalid filter value (unknown category, a non-numeric price, an invalid date) is rejected with a clear error
- [ ] Searching without a token is rejected as unauthenticated

## Slice B7: Update an event (admin)
- [ ] Admin can update any subset of an event's fields and gets back the updated event
- [ ] Updating an event to a code used by a different event is rejected with "Event code already exists"
- [ ] Updating an event while keeping its own code succeeds
- [ ] Updating with an invalid field value is rejected, and the event is unchanged
- [ ] Updating an event that does not exist is rejected as not found
- [ ] A non-admin cannot update an event

## Slice B8: Delete an event (admin)
- [ ] Admin can delete an event, and it no longer appears in the list
- [ ] Deleting an event that does not exist is rejected as not found
- [ ] A non-admin cannot delete an event

## Slice B9: Book tickets
- [ ] A logged-in user can book tickets for an upcoming event and gets back a confirmed booking
- [ ] The booking records the user, event, ticket count, total price, booked-at time and status CONFIRMED
- [ ] Total price equals the event's ticket price at booking time multiplied by the ticket count
- [ ] Booking reduces the event's available seats by the number of tickets
- [ ] Booking zero, negative, decimal, non-numeric or missing tickets is rejected, and seats stay the same
- [ ] Booking more tickets than the seats available is rejected, and seats stay the same
- [ ] Booking an event that has already started is rejected, and seats stay the same
- [ ] Booking an event that does not exist is rejected as not found
- [ ] Booking without a token is rejected as unauthenticated
- [ ] Changing an event's price later does not change the total price of existing bookings

## Slice B10: Seat integrity under concurrent booking
- [ ] When simultaneous bookings together ask for more tickets than remain, only the bookings that fit succeed and the rest are rejected
- [ ] Available seats never go below zero
- [ ] The confirmed tickets for an event plus its remaining seats always equal the seats it had before booking began (ignoring later seat additions)
- [ ] If a booking fails partway, no booking is saved and seats stay the same

## Slice B11: Add seats (admin)
- [ ] Admin can add seats to an event, and its seats available go up by that amount
- [ ] Adding zero, negative, decimal, non-numeric or missing seats is rejected, and seats stay the same
- [ ] Adding seats to an event that does not exist is rejected as not found
- [ ] A non-admin cannot add seats
- [ ] A sold-out event can be booked again after seats are added

## Slice B12: My bookings
- [ ] A logged-in user sees all of their own bookings, confirmed and cancelled
- [ ] A user never sees other users' bookings
- [ ] Each booking includes its event's name, venue and date along with tickets, total price, booked-at and status
- [ ] Bookings are listed newest first
- [ ] An empty list is returned when the user has no bookings
- [ ] Viewing bookings without a token is rejected as unauthenticated

## Slice B13: Cancel a booking
- [ ] The owner can cancel a confirmed booking for an upcoming event, and its status becomes CANCELLED
- [ ] Cancelling returns the booking's tickets to the event's seats available
- [ ] A user who does not own the booking cannot cancel it (forbidden), and nothing changes
- [ ] An admin who does not own the booking cannot cancel it
- [ ] Cancelling a booking that is already cancelled is rejected, and seats do not go up again
- [ ] Cancelling a booking for an event that has already started is rejected, and nothing changes
- [ ] Cancelling a booking that does not exist is rejected as not found
- [ ] Cancelling without a token is rejected as unauthenticated

## Slice B14: Deleting events that have bookings
- [ ] Deleting an event that has confirmed bookings is rejected with a clear error, and the event and its bookings remain
- [ ] An event whose bookings are all cancelled can be deleted

---

# Frontend slices

UI ACs are tested with Vitest + React Testing Library against a mocked API client. Visual styling follows the design system in `frontend/DESIGN.md` (Google DESIGN.md format; references in `docs/design-references.md`). ACs that depend on colour or layout are checked manually (slice F8).

## Slice F1: Register and login pages
- [ ] Visitor can register with name, email and password and is taken to the login page with a success message
- [ ] The register form shows an inline message for an empty field, an invalid email, or a password under 8 characters, without calling the API
- [ ] The register form shows the server's error message (for example "Email is already registered")
- [ ] Visitor can log in and is taken to the events dashboard
- [ ] The login form shows "Invalid email or password" when the server rejects the credentials
- [ ] The submit button is disabled and shows a busy label while the request is in flight
- [ ] Every form field has a visible label linked to its input

## Slice F2: Session and navigation shell
- [ ] A logged-in user stays logged in after a page reload
- [ ] Visiting a protected page while logged out redirects to the login page
- [ ] The header shows the "Evento" brand, the user's name, and links to Events and My Bookings
- [ ] The Admin link appears only for admins
- [ ] Logging out clears the session and returns to the login page
- [ ] When the server rejects the token (expired or invalid), the user is logged out and sent to the login page

## Slice F3: Events dashboard
- [ ] The dashboard shows each upcoming event's name, venue, category, date and time, price, and seats left
- [ ] A loading indicator shows while events are being fetched
- [ ] A friendly empty state shows when there are no upcoming events
- [ ] An error message with a retry action shows when events fail to load
- [ ] A sold-out event shows a "Sold out" label in text, not colour alone

## Slice F4: Search and filters
- [ ] User can filter events by name text
- [ ] User can filter events by venue text
- [ ] User can filter events by category from a list of the four categories
- [ ] User can filter events by a from and to date
- [ ] User can filter events by a minimum and maximum price
- [ ] Applying filters shows only the matching events returned by search
- [ ] A "No events match your filters" message shows when nothing matches
- [ ] Clearing filters shows all upcoming events again
- [ ] The form shows an inline message when the minimum price is above the maximum or the from date is after the to date

## Slice F5: Book tickets modal
- [ ] Each upcoming event with seats has an enabled Book button
- [ ] The Book button is disabled and labelled "Sold out" when no seats remain
- [ ] The Book button is disabled and labelled "Started" when the event has started
- [ ] Clicking Book opens a dialog with the event name and a ticket quantity that starts at 1
- [ ] The quantity cannot go below 1 or above the seats available
- [ ] The dialog shows the total price as the quantity changes
- [ ] Confirming the booking shows a success message and updates the event's seats left
- [ ] A rejected booking shows the server's error message in the dialog
- [ ] The dialog closes on Cancel or Escape, and focus returns to the Book button

## Slice F6: My Bookings page
- [ ] My Bookings lists each booking's event name, venue, date, tickets, total price, booked-at and status
- [ ] Status shows as a text badge (Confirmed or Cancelled), not colour alone
- [ ] A Cancel button appears only on confirmed bookings for events that have not started
- [ ] Cancelling asks for confirmation before calling the API
- [ ] After a successful cancel, the booking shows as Cancelled and its Cancel button disappears
- [ ] A rejected cancel shows the server's error message
- [ ] A friendly empty state with a link to browse events shows when the user has no bookings

## Slice F7: Admin UI
- [ ] A non-admin who visits the admin page is redirected to the events dashboard
- [ ] Admin can create an event through a form with code, name, venue, category, date and time, price, and seats
- [ ] The event form shows inline messages for missing or invalid fields without calling the API
- [ ] The event form shows "Event code already exists" when the server rejects a duplicate code
- [ ] Admin can edit an event using a form pre-filled with its current values
- [ ] Admin can delete an event after confirming, and it disappears from the list
- [ ] A rejected delete (for example, the event has confirmed bookings) shows the server's error message
- [ ] Admin can add a positive whole number of seats to an event and sees the new seat count

## Slice F8: Look, feel and responsiveness (manual checks, with screenshots for the README)
- [ ] Every page has no horizontal scroll and a usable layout at 375, 768, 1024 and 1440px widths
- [ ] The event grid shows one column on phones and more columns on wider screens
- [ ] All interactive elements have a visible keyboard focus state and a hover state
- [ ] Text meets WCAG AA contrast (4.5:1 for normal text)
- [ ] Buttons and controls are at least 44x44px touch targets
- [ ] The app uses the Evento brand, colours and fonts from the design brief consistently

---

# Deliverables slice

## Slice D: Submission package
- [ ] The README explains what Evento is and lists its features
- [ ] The README gives local setup steps for the backend (install, env vars, migrate, seed the admin, run, test)
- [ ] The README gives local setup steps for the frontend (install, env vars, run, test)
- [ ] The README includes screenshots of the dashboard, booking modal, My Bookings and admin UI
- [ ] The README has a "My AI Usage" section covering the tools used, how they were used, and a reflection
- [ ] The README includes a test report with backend and frontend test results and coverage summaries
- [ ] The `prompts/` folder holds every AI chat session, exported raw and unedited
- [ ] Every AI-assisted commit carries the `Co-authored-by: Claude <noreply@anthropic.com>` trailer
- [ ] The git history shows test: / feat: / refactor: commits in RED, GREEN, REFACTOR order for each behaviour

---

## API Shape (indicative)

```
POST /api/auth/register   { name, email, password }
  -> 201 { user: { id, name, email, role } }
  -> 400 { error: "<field> is required" | "Email is invalid" | "Password must be at least 8 characters" }
  -> 409 { error: "Email is already registered" }

POST /api/auth/login      { email, password }
  -> 200 { token, user: { id, name, email, role } }
  -> 400 { error: "Email and password are required" }
  -> 401 { error: "Invalid email or password" }

Auth header on all other routes: Authorization: Bearer <token>
  missing/invalid/expired -> 401 { error: "Authentication required" }
  non-admin on admin route -> 403 { error: "Admin access required" }

Event: { id, code, name, venue, category: "concert"|"conference"|"sports"|"theatre",
         date (ISO-8601 UTC), ticketPrice (number >= 0), seatsAvailable (integer >= 0) }

POST   /api/events               (admin) Event minus id -> 201 { event } | 400 | 409 { error: "Event code already exists" }
GET    /api/events               (user)  -> 200 { events: Event[] }  upcoming, soonest first
GET    /api/events/search?name=&venue=&category=&dateFrom=&dateTo=&minPrice=&maxPrice=
                                 (user)  -> 200 { events: Event[] } | 400
PUT    /api/events/:id           (admin) partial Event -> 200 { event } | 400 | 404 | 409
DELETE /api/events/:id           (admin) -> 204 | 404 | 409 { error: "Event has confirmed bookings" }
POST   /api/events/:id/add-seats (admin) { seats } -> 200 { event } | 400 | 404

Booking: { id, userId, eventId, tickets, totalPrice, bookedAt, status: "CONFIRMED"|"CANCELLED",
           event: { id, name, venue, date } }

POST /api/events/:id/book      (user)  { tickets } -> 201 { booking } | 400 (invalid tickets / not enough seats / event started) | 404
GET  /api/bookings/me          (user)  -> 200 { bookings: Booking[] } newest first
POST /api/bookings/:id/cancel  (owner) -> 200 { booking } | 400 (event started) | 403 | 404 | 409 (already cancelled)
```

All errors use the `{ error: "<message>" }` format through the existing central error handler.

---

## Out of Scope
- Email verification, password reset, and changing profile details
- Self-service admin sign-up and promoting users to admin from the UI (the admin comes from the seed script)
- Refresh tokens, token revocation and server-side logout (logout only clears the client session)
- Payments and any real payment provider
- Seat maps or assigned seating (only a seat count)
- Partial cancellation (a booking is cancelled in full)
- Editing an existing booking's ticket count
- Pagination, sorting controls, and full-text or fuzzy search
- Event images and uploads
- Waitlists and notifications (email, push, in-app)
- Rate limiting and brute-force protection on login
- Multiple currencies and time-zone selection (dates are UTC ISO and shown in the browser's local time)
- Admin reports and analytics
- Dark mode
- End-to-end browser tests (Playwright/Cypress), since unit and integration tests cover the ACs
- Live deployment (optional in the brief, and not required by this spec)

---

## Technical Context
- **Patterns to follow:** per-feature module folders like `backend/src/auth`, with routes → controller → service (business rules) → repository (Prisma), each behind an interface and wired by hand in `backend/src/app.ts`. Expected errors extend `AppError` in `backend/src/errors/app.errors.ts` (add 400/401/403/404 subclasses alongside `ConflictError`). The central `errorHandler` turns them into `{ error }` JSON.
- **Testability needs:** business rules that depend on the time ("has started", "upcoming") need a time source that tests can control, so past and future events can be tested without sleeping. Services are unit-tested with fake repositories, and routes are integration-tested with Supertest against `prisma/test.db`.
- **Seat integrity:** the seat decrement, booking insert, cancellation and seat return each run atomically, and the decrement only succeeds when enough seats remain (B10).
- **Schema:** `User` already exists. `Event` (unique `code`) and `Booking` (relation to User and Event, with status) are added only when a test first needs them.
- **Frontend:** a typed API client module is the single place that talks HTTP, and components are tested against a mock of it. The JWT is kept client-side for the session (D3).
- **Design:** greenfield, with no `.claude/DESIGN.md` yet. A design brief (palette, typography, shape language) should be produced before slice F3, and F8 is checked against it.
- **Risk level:** MODERATE overall. HIGH on authentication and authorization (B2, B3, B13 ownership) and on seat-count integrity (B9, B10, B13). Those slices carry the extra failure-mode and concurrency ACs.
