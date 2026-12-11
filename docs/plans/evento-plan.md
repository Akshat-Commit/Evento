# Plan: Evento – Event Ticket Booking System

- Spec: `docs/specs/evento-spec.md` (Reviewed, D1–D9 confirmed 2026-12-12)
- HEAD at authoring: `7f1a62c8588cfbda7aa655122496f63889bbc4d7`
- Process tier: FULL · Risk: MEDIUM overall, HIGH on auth/authorization and seat integrity
- Tier distribution (build-agent tier per slice): 6 best · 13 excellent · 5 fast
- Tier rationale: auth, guards and seat integrity are where a subtle mistake costs most, so they get `best`. Standard CRUD, search and UI get `excellent`. Mechanical or passthrough slices get `fast`.

## How this plan is executed (developer's working style)
This project is **not** run through `/bee:plan-implementer`. The developer is learning TDD and builds every slice by hand with Claude, **one AC at a time**:
1. 🔴 RED: write one failing test for the next AC. Run it and confirm it fails for the expected reason. The developer commits `test: … (RED)`.
2. 🟢 GREEN: write the minimum code to pass. Run the full suite. The developer commits `feat: … (GREEN)`.
3. 🔵 REFACTOR, only when there is something to improve: tests stay green. The developer commits `refactor: …`.

Every commit ends with `Co-authored-by: Claude <noreply@anthropic.com>`. Each slice below lists its tests **in build order**. That order is the RED sequence.

## Plan-global rules

### Architecture (obey in every backend slice)
- **Style: layered MVC with per-feature modules.** Dependencies point inward: `*.routes.ts → *.controller.ts → *.service.ts → *.repository.ts (interface) ← Prisma*Repository`.
- Services hold **all business rules**. They depend only on interfaces (`UserRepository`, `EventRepository`, `BookingRepository`, `PasswordHasher`, `TokenService`, `Clock`), never on Prisma, Express or bcrypt directly.
- Controllers only read the request, call one service method and shape the response. They contain no rules.
- All wiring happens by hand in `createApp()` in `backend/src/app.ts`. No DI container.
- Expected failures are `AppError` subclasses thrown from services. Only `errorHandler` turns them into `{ error }` JSON.

### Lexicon (reuse these names exactly)
| Concept | Name / location |
|---|---|
| App factory | `createApp(deps?: Partial<AppDependencies>)` in `src/app.ts` (gains optional deps in B3 for an injectable `Clock`) |
| DB client | `prisma` from `src/db/prisma.ts` |
| Module file pattern | `src/<module>/<module>.routes.ts`, `.controller.ts`, `.service.ts`, `<entity>.repository.ts`, `<entity>.types.ts`, `<module>.validation.ts` |
| Modules | `auth` (exists), `events`, `bookings`, `middleware` (shared), `shared` (clock) |
| Errors (`src/errors/app.errors.ts`) | `AppError`, `ConflictError` (409) exist. Add `ValidationError` (400), `UnauthorizedError` (401), `ForbiddenError` (403) and `NotFoundError` (404) when the first test needs each one. |
| Public user | `PublicUser`, `toPublicUser()` in `src/auth/user.types.ts` |
| Test helpers | `testDb`, `resetDatabase()` in `tests/helpers/db.ts`. Add `registerAndLogin()`, `createAdminToken()` and `createEvent()` builders in `tests/helpers/` when they are first needed. |
| Test files | integration: `tests/<module>.<behaviour>.test.ts`, e.g. `auth.login.test.ts`. Unit: `tests/unit/<module>.service.test.ts` |
| Roles / statuses | strings `'USER' \| 'ADMIN'`, `'CONFIRMED' \| 'CANCELLED'`. Categories: `'concert' \| 'conference' \| 'sports' \| 'theatre'`. Keep each set as a `const` array plus a derived type in its types file. |

### Resolved technical decisions (do not re-decide)
- **Validation:** small hand-written validator functions per module (e.g. `validateRegisterInput(body): RegisterInput`). They throw `ValidationError` with the exact spec message. No validation library, so every rule stays visible and one test maps to one check.
- **JWT:** add `jsonwebtoken` plus `@types/jsonwebtoken`. Payload `{ sub: userId, role }`, `expiresIn: '24h'`, secret `process.env.JWT_SECRET`. `jwt.verify` throws `TokenExpiredError` or `JsonWebTokenError`, both subclasses of `JsonWebTokenError`, so catch that one class and map it to `UnauthorizedError('Authentication required')`.
- **Case-insensitive search on SQLite:** Prisma's `mode: 'insensitive'` is **not supported on SQLite**. Use plain `contains`, which compiles to SQLite `LIKE` and is already case-insensitive for ASCII text. Add a test with mixed case to lock this in.
- **Enums:** SQLite columns stay `String` (as `User.role` already is). Allowed values are enforced by the validators.
- **Money:** `ticketPrice` and `totalPrice` are Prisma `Float`. `totalPrice` is rounded to 2 decimals (`Math.round(price * tickets * 100) / 100`). This is a known trade-off for an SQLite kata and is noted in the README.
- **Time:** `interface Clock { now(): Date }` in `src/shared/clock.ts` with `systemClock`. Services that decide "upcoming" or "started" receive a `Clock`. Integration tests create events relative to `new Date()` (e.g. +7 days, −1 hour) instead of faking the clock, and unit tests pass a fixed clock.
- **Seat integrity (B9/B10/B13):** inside `prisma.$transaction(async tx => …)`, decrement with `tx.event.updateMany({ where: { id, seatsAvailable: { gte: tickets } }, data: { seatsAvailable: { decrement: tickets } } })`. `count === 0` means there aren't enough seats, so throw `ValidationError`. The booking insert happens in the same transaction. SQLite serialises writes, so this conditional update can never oversell.
- **Schema changes:** the developer runs `npx prisma migrate dev --name <name>` in their own terminal. Prisma blocks destructive commands from AI agents, and `migrate dev` may prompt. The test DB picks up new migrations automatically through `migrate deploy` in `tests/setup/globalSetup.ts`.
- **`resetDatabase()`** must delete child tables before parents: `booking → event → user`.

### Dragons
- Express 5 forwards rejected async handlers to `errorHandler` automatically, so don't add try/catch in controllers.
- Tests run `--runInBand` against one SQLite file. Never rely on test order, and always `resetDatabase()` in `beforeEach`.
- B10 concurrency tests fire parallel requests with `Promise.all` through Supertest. On SQLite these are serialised, so assert on the **outcomes** (counts of 201 vs 400, final seats), not on timing.
- `AuthService.register` has a race window between `findByEmail` and `create`. Two simultaneous sign-ups with the same email would hit the DB unique constraint (Prisma `P2002`) and return 500. Fix during a REFACTOR: map `Prisma.PrismaClientKnownRequestError` with `code === 'P2002'` to `ConflictError` in the repository. Reuse the same approach for `Event.code` in B4/B7.
- Express 5 uses the "simple" query parser, so `req.query` values are strings or arrays of strings. B6's `validateSearchQuery` must treat every value as `unknown` and parse it.
- `globalSetup` runs `migrate deploy` with `stdio: 'ignore'`, so a broken migration fails silently and shows up as "table does not exist". If that happens, run the command manually to see the error.
- CRLF warnings on commit are harmless. Optionally add `.gitattributes` with `* text=auto eol=lf` in a `chore:` commit.

---

# Backend slices

## Slice B1: Registration validation · tier `fast` · floored (auth)
- **Design intent:** reject bad input before any work happens. Validation is its own function, so the service stays focused on rules.
- **Structure:**
  - `src/errors/app.errors.ts`: add `ValidationError extends AppError` (400).
  - `src/auth/auth.validation.ts`: `validateRegisterInput(body: unknown): RegisterInput`.
  - `auth.controller.ts`: `register` calls `validateRegisterInput(req.body)` and passes the result to the service.
- **Collaborators:** controller → validator (pure) → service. The validator imports only `ValidationError` and types.
- **Control flow:** check `name`, `email` and `password` present and non-blank, in that order, giving `"<field> is required"`. Then check the email format (simple `x@y.z` regex) for `"Email is invalid"`, then password length ≥ 8 for `"Password must be at least 8 characters"`. Return a new object with only those three fields, so any `role` sent by the client is dropped.
- **Tests (extend `tests/auth.register.test.ts`), in order:**
  1. missing name → 400 `{ error: "name is required" }`
  2. missing email → 400 `"email is required"`
  3. missing password → 400 `"password is required"`
  4. invalid email → 400 `"Email is invalid"`
  5. 7-character password → 400 `"Password must be at least 8 characters"`
  6. a rejected registration leaves the user count at 0 (`testDb.user.count()`)
  7. body with `role: 'ADMIN'` → created user has role `USER`. This may pass straight away because the service already ignores role. If so, keep it as a characterisation test and say so in the commit.
- **Refactor opportunity:** after tests 1–3, extract a `requireField(body, name)` helper to remove repetition. `it.each` can table-drive the missing-field tests.
- **Standards:** `clean-code: SRP`, `clean-code: small functions`, `tdd-practices: behaviour-based naming`.
- **Quality checks:** the validator has no Express or Prisma import. Error messages match the spec's API Shape exactly. No validation logic lives in the controller or service.

## Slice B2: Login with JWT · tier `best` · floored (auth, security)
- **Design intent:** `AuthService.login` checks credentials. Token creation hides behind a `TokenService` interface.
- **Structure:**
  - install `jsonwebtoken` and `@types/jsonwebtoken`.
  - `src/auth/token.service.ts`: `interface TokenService { sign(payload: TokenPayload): string; verify(token: string): TokenPayload }`, `type TokenPayload = { sub: number; role: Role }`, `class JwtTokenService(secret: string, expiresIn = '24h')`.
  - `password.hasher.ts`: add `compare(plain: string, hash: string): Promise<boolean>` to `PasswordHasher`.
  - `errors`: add `UnauthorizedError` (401).
  - `auth.validation.ts`: `validateLoginInput(body): { email; password }`.
  - `AuthService.login(input): Promise<{ token: string; user: PublicUser }>`. The constructor gains `TokenService`.
  - `AuthController.login`, route `POST /login`.
- **Control flow:** validate (missing either field → 400 `"Email and password are required"`). Find by email: if not found, or the password doesn't match, throw `UnauthorizedError('Invalid email or password')`, using the **same message** for both cases. Then sign `{ sub: user.id, role: user.role }` and return the token with `toPublicUser(user)`.
- **Tests (new `tests/auth.login.test.ts`; register users through the API in `beforeEach`), in order:**
  1. valid credentials → 200 with `token` (string) and `user` equal to the public user
  2. `jwt.verify(token, 'test-secret')` gives `sub` = user id and `role` = `'USER'`
  3. wrong password → 401 `"Invalid email or password"`
  4. unknown email → 401 with the same message
  5. missing email or password → 400 `"Email and password are required"`
  6. the response body never contains the password or `passwordHash`
- **Refactor opportunity:** add a `registerUser(app, overrides?)` helper in `tests/helpers/auth.ts`, which B3+ reuses.
- **Standards:** `clean-code: dependency direction` (the service depends on the `TokenService` interface), `security: no user enumeration`.
- **Quality checks:** `JWT_SECRET` is read once, in `createApp`, never inside the service. No message reveals whether the email exists. Tokens carry no PII beyond id and role.

## Slice B3: Protected routes, admin guard, first event create, seed · tier `best` · floored (authorization, migrations)
- **Design intent:** two reusable middlewares (`requireAuth`, `requireAdmin`), proven through the first events route. The `Event` table is created here.
- **Structure:**
  - Prisma `Event` model: `id Int @id @default(autoincrement())`, `code String @unique`, `name`, `venue`, `category String`, `date DateTime`, `ticketPrice Float`, `seatsAvailable Int`, `createdAt`. Developer runs `npx prisma migrate dev --name create_events`.
  - `src/middleware/auth.middleware.ts`: `createRequireAuth(tokens: TokenService): RequestHandler` sets `req.user = { id, role }`. `requireAdmin: RequestHandler` throws `ForbiddenError('Admin access required')`. Add an Express `Request` type augmentation in `src/types/express.d.ts`.
  - `errors`: add `ForbiddenError` (403).
  - `src/events/`: `event.types.ts` (`EventRecord`, `CreateEventInput`, `CATEGORIES`), `event.repository.ts` (`EventRepository.create`, `PrismaEventRepository`), `events.service.ts` (`EventsService.create`), `events.controller.ts`, `events.routes.ts` (`createEventsRouter(controller, requireAuth)`).
  - `createApp(deps?: Partial<AppDependencies>)` where `AppDependencies = { clock: Clock }`. Add `src/shared/clock.ts`.
  - `prisma/seed.ts` exports `seedAdmin(db, env): Promise<void>`. It upserts by `ADMIN_EMAIL`, hashing `ADMIN_PASSWORD` with role `ADMIN`. Add the `"prisma": { "seed": "ts-node prisma/seed.ts" }` config and a `seed` npm script. Add the three ADMIN vars to `.env.example`.
- **Control flow (requireAuth):** a header that is missing or not `Bearer x` → 401. If `verify` throws → 401 `"Authentication required"`. Otherwise attach `req.user`. (requireAdmin): `req.user.role !== 'ADMIN'` → 403.
- **Tests (new `tests/events.create.test.ts` and `tests/seed.test.ts`), in order:**
  1. no token → 401 `"Authentication required"`
  2. tampered token (valid token with its last characters changed) → 401
  3. expired token (sign with `expiresIn: -1` using `jsonwebtoken` in the test) → 401
  4. a USER's token → 403 `"Admin access required"`
  5. an ADMIN's token with a valid body → 201 `{ event }` with an `id` (an admin is created in the test through `seedAdmin` or a direct `testDb` insert)
  6. `seedAdmin` creates the admin with role ADMIN and a hashed password
  7. running `seedAdmin` twice leaves exactly one admin
- **Helpers:** `tests/helpers/auth.ts` gains `createAdminToken()` and `createUserToken()`. `resetDatabase()` gains `event.deleteMany()` before `user`.
- **Standards:** `architecture-patterns: middleware is an adapter`, `clean-code: SRP`.
- **Quality checks:** the middleware depends on the `TokenService` interface, not on `jsonwebtoken` directly. Every admin route composes `requireAuth` before `requireAdmin`. The seed is idempotent and has no hard-coded credentials.

## Slice B4: Event validation and unique code · tier `excellent`
- **Structure:** `src/events/events.validation.ts`: `validateCreateEventInput(body): CreateEventInput`. `EventRepository.findByCode(code)`. `EventsService.create` throws `ConflictError('Event code already exists')`.
- **Control flow:** required fields in spec order → `"<field> is required"`. Category not in `CATEGORIES` → `"Category must be one of concert, conference, sports, theatre"`. The date doesn't parse to a valid `Date` → `"Date is invalid"`. `ticketPrice` is not a number or is < 0 → `"Ticket price must be 0 or more"`. `seatsAvailable` is not an integer or is < 0 → `"Seats available must be a whole number of 0 or more"`. Then the service checks the code is unique.
- **Tests (extend `tests/events.create.test.ts`):** 1. missing field, table-driven with `it.each` over the 7 fields · 2. bad category · 3. invalid date · 4. negative price · 5. negative or decimal seats · 6. duplicate code → 409 · 7. a rejected create leaves the event count unchanged.
- **Refactor opportunity:** share small guards (`isPositiveInteger`, `isNonNegativeNumber`) in `src/shared/validators.ts` with B9/B11.
- **Quality checks:** the uniqueness rule lives in the service, not in the validator. Messages are stable strings the frontend can show.

## Slice B5: List upcoming events · tier `excellent`
- **Structure:** `EventRepository.findUpcoming(now: Date): Promise<EventRecord[]>`, using `where date > now` and `orderBy date asc`. `EventsService.listUpcoming()` uses the injected `Clock`. Route `GET /api/events` with `requireAuth` only.
- **Tests (new `tests/events.list.test.ts`):** 1. future events are returned · 2. past events are excluded · 3. sorted soonest first · 4. the event shape has the exact fields · 5. empty → `{ events: [] }` · 6. no token → 401.
- **Helper:** `tests/helpers/events.ts` with `createEvent(overrides)` that inserts through `testDb`, plus `daysFromNow(n)` and `hoursAgo(n)`.
- **Quality checks:** "now" comes from `Clock`, never `new Date()` inside the service. The response key is `events`.

## Slice B6: Search events · tier `excellent`
- **Structure:** `events.validation.ts`: `validateSearchQuery(query): EventSearchFilters`. `EventRepository.search(filters, now)` builds the Prisma `where` (name/venue `contains`, category equals, date `gte`/`lte` with `gt now` always applied, price `gte`/`lte`). `EventsService.search(filters)`. Route `GET /api/events/search`, **registered before** `/:id` routes.
- **Tests (new `tests/events.search.test.ts`), one per AC, in spec order (10 tests).** The name and venue tests use mixed-case input (e.g. `"ROCK"` matches `"Rock Night"`) to lock in SQLite `LIKE` case-insensitivity.
- **Quality checks:** the filter → `where` mapping lives only in the repository. All filters are combined with AND, and the upcoming rule is always applied.

## Slice B7: Update an event · tier `excellent`
- **Structure:** `validateUpdateEventInput(body): Partial<CreateEventInput>`, which reuses B4's field checks for present fields only. `EventRepository.findById` and `update`. `EventsService.update(id, input)`. Errors: `NotFoundError('Event not found')` (404, added here) and `ConflictError` when the code belongs to a **different** id.
- **Tests (new `tests/events.update.test.ts`):** the 6 ACs in spec order. Include a "keeps its own code" success case.
- **Quality checks:** the B4 and B7 validators share field rules (no duplication). A non-numeric `:id` → 404.

## Slice B8: Delete an event · tier `fast`
- **Structure:** `EventRepository.delete(id)`. `EventsService.remove(id)`. `DELETE /api/events/:id` → 204.
- **Tests (new `tests/events.delete.test.ts`):** 1. delete, then the list no longer contains it · 2. missing → 404 · 3. USER → 403.
- **Quality checks:** reuses `findById` and `NotFoundError`.

## Slice B9: Book tickets · tier `best` · floored (migrations)
- **Design intent:** a new `bookings` module. Booking is one atomic unit of work.
- **Structure:**
  - Prisma `Booking` model: `id`, `userId → User`, `eventId → Event`, `tickets Int`, `totalPrice Float`, `bookedAt DateTime @default(now())`, `status String @default("CONFIRMED")`. Back-relations on User and Event. Developer runs `npx prisma migrate dev --name create_bookings`.
  - `src/bookings/`: `booking.types.ts` (`BookingRecord`, `BOOKING_STATUSES`), `booking.repository.ts` (`BookingRepository.createWithSeatDecrement(input): Promise<BookingRecord>`, which uses the transaction from the global decisions), `bookings.validation.ts` (`validateTicketCount(body): number`), `bookings.service.ts` (`BookingsService.book(userId, eventId, tickets)` with `EventRepository`, `BookingRepository`, `Clock`), `bookings.controller.ts`, `bookings.routes.ts`. The route `POST /api/events/:id/book` is mounted in `createApp`.
  - `resetDatabase()` order: booking → event → user.
- **Control flow:** validate tickets (an integer ≥ 1, else `"Tickets must be a whole number of at least 1"`). Find the event, or 404. If the event has started (`date <= clock.now()`) → 400 `"Event has already started"`. Compute `totalPrice`. Call the repository's atomic decrement plus insert. If there aren't enough seats → 400 `"Not enough seats available"`.
- **Tests (new `tests/bookings.book.test.ts`):** the 10 ACs in spec order. The invalid-ticket test is table-driven (`0, -1, 1.5, "two", missing`) and also asserts seats are unchanged.
- **Quality checks:** the seat check and decrement happen in one conditional update inside a transaction, with no read-then-write race. The price is captured at booking time.

## Slice B10: Seat integrity under concurrency · tier `best`
- **Structure:** no new production code is expected if B9 followed the transaction decision. This slice is mostly tests. If any test fails, fix the repository only.
- **Tests (new `tests/bookings.concurrency.test.ts`):** 1. an event with 5 seats and 5 parallel bookings of 2 tickets each → exactly 2 succeed, 3 are rejected, 1 seat is left · 2. seats never go negative · 3. confirmed tickets plus remaining seats equal the original seats · 4. failure partway: unit-test the service with a fake `BookingRepository` that throws, and assert no booking is saved and seats are unchanged (or an integration test that forces the insert to fail inside the transaction).
- **Quality checks:** assertions are on outcomes, not timing. The suite is not flaky across 3 consecutive runs.

## Slice B11: Add seats · tier `excellent`
- **Structure:** `EventRepository.addSeats(id, seats)` (an atomic `increment`). `EventsService.addSeats`. `POST /api/events/:id/add-seats`, admin only. Reuse `isPositiveInteger` for the `"Seats must be a whole number of at least 1"` message.
- **Tests (new `tests/events.addSeats.test.ts`):** the 5 ACs in spec order. The last one books a sold-out event after seats are added.

## Slice B12: My bookings · tier `fast`
- **Structure:** `BookingRepository.findByUser(userId)` with `include: { event: { select: { id, name, venue, date } } }`, ordered by `bookedAt desc`. `BookingsService.listMine`. `GET /api/bookings/me`.
- **Tests (new `tests/bookings.me.test.ts`):** the 6 ACs in spec order.

## Slice B13: Cancel a booking · tier `best` · floored (authorization)
- **Structure:** `BookingRepository.findById` and `cancelAndReturnSeats(bookingId)` (a transaction that sets the status to CANCELLED **only where the status is CONFIRMED** and increments the event's seats when exactly one row changed). `BookingsService.cancel(userId, bookingId)`. `POST /api/bookings/:id/cancel`.
- **Control flow:** booking not found → 404 `"Booking not found"`. Not the owner → 403 `"You can only cancel your own bookings"`, and this applies to admins too. Already cancelled → 409 `"Booking is already cancelled"`. Event started → 400 `"Event has already started"`. Otherwise cancel and return the seats.
- **Tests (new `tests/bookings.cancel.test.ts`):** the 8 ACs in spec order. Each rejection also asserts that the status and seats are unchanged.
- **Quality checks:** the ownership check uses `req.user.id` from the token, never the body. Cancelling twice can't add seats twice, even when both requests run at once.

## Slice B14: Deleting events with bookings · tier `fast`
- **Structure:** `BookingRepository.countConfirmedForEvent(eventId)`. `EventsService.remove` throws `ConflictError('Event has confirmed bookings')`. Deleting an event whose bookings are all cancelled also deletes those bookings, via `onDelete: Cascade` on `Booking.event` (requires a migration) or an explicit `deleteMany` in a transaction. **Decision: explicit `deleteMany` in a transaction**, so there's no extra migration.
- **Tests (extend `tests/events.delete.test.ts`):** the 2 ACs.

---

# Frontend slices (all `excellent` except F8)
Before F1: scaffold `frontend/` with Vite React-TS, Tailwind, Vitest, RTL, jsdom and React Router (a `chore:` commit). Before F3: run bee's `design-agent` to create `.claude/DESIGN.md` for the Evento brand.

- **Shared structure:** `src/api/client.ts` (a typed `apiClient` with `register`, `login`, `listEvents`, `searchEvents`, `bookEvent`, `myBookings`, `cancelBooking` and the admin calls; it throws an `ApiError` carrying the server's `error` message). `src/auth/AuthContext.tsx` (token and user in `localStorage`). `src/components/*`, `src/pages/*`. Tests in `src/**/*.test.tsx` mock `apiClient` with `vi.mock`.
- **F1 Register/Login pages:** `RegisterPage` and `LoginPage` with a shared `FormField`. 7 tests, one per AC.
- **F2 Session and nav shell:** `AuthProvider`, `ProtectedRoute`, `AdminRoute`, `Header`. The client intercepts 401 and logs the user out. 6 tests.
- **F3 Events dashboard:** `EventsPage`, `EventCard`. Loading, empty, error and retry states, and a text "Sold out" label. 5 tests.
- **F4 Search and filters:** `EventFilters` (controlled form → `searchEvents`). 9 tests.
- **F5 Book modal:** `BookingDialog` (accessible dialog, focus return, quantity clamped between 1 and seats). The button states come from `isSoldOut` and `hasStarted` helpers in `src/lib/eventStatus.ts`. 9 tests.
- **F6 My Bookings:** `MyBookingsPage`, `BookingRow`, `StatusBadge`, a confirm step before cancelling. 7 tests.
- **F7 Admin UI:** `AdminPage`, `EventForm` (create and edit, shares validation rules with the backend messages), delete confirmation, `AddSeatsForm`. 8 tests.
- **F8 Look and feel · tier `fast`:** manual checklist at 375, 768, 1024 and 1440px, plus screenshots for the README. No automated tests.
- **Quality checks (all F slices):** components never call `fetch` directly, only through `apiClient`. Tests query by role and label (RTL best practice), not by CSS class. Every input has a linked label.

# Deliverables slice D · tier `fast`
README sections (overview, backend and frontend setup, seeding the admin, screenshots, test report from `npm run test:coverage` in both apps, **My AI Usage** naming Claude Code and the Incubyte bee plugin with a reflection). `prompts/` holds the raw exported sessions. Check the history with `git log` for RED → GREEN → REFACTOR order and the co-author trailers.

---

## Hard floors (marked; never lowered)
| Slice | Category | Floor tier |
|---|---|---|
| B1 | auth (input to account creation) | ≥ excellent |
| B2 | auth, security (token issuance, password compare) | ≥ excellent |
| B3 | authorization/guard, migrations | ≥ excellent |
| B9 | migrations (Booking table) | ≥ excellent |
| B13 | authorization (booking ownership) | ≥ excellent |

## End-of-spec review
- `reviewer` (excellent): always.
- `review-coupling` (excellent): **mandatory**, because slices are floored.
- `review-code-quality` (excellent): SOLID and clean code are explicit grading criteria in the brief.
- `review-tests` (excellent): the brief grades meaningful tests and coverage.
- `review-team-practices` (fast): the brief grades the commit narrative and co-author trailers.

## Escalation Log
_(empty, to be appended when a slice needs a higher tier than planned)_
