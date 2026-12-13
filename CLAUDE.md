# Evento – Event Ticket Booking System (Incubyte TDD Kata)

This repository is a take-home assessment for Incubyte. Full spec: `docs/ASSESSMENT.md`.

## Stack
- `backend/`: Node + TypeScript + Express, Prisma ORM with SQLite (file DB, not in-memory), JWT auth, bcrypt. Tests: Jest + Supertest.
- `frontend/`: React + Vite + TypeScript + Tailwind. Tests: Vitest + React Testing Library.
- Workflow: Incubyte's **bee** plugin (`/bee:start`).

## Non-negotiable process rules
1. **Strict TDD.** For every behaviour, commit in this order:
   - `test: ...` with a failing test (RED)
   - `feat: ...` with the minimum code to pass (GREEN)
   - `refactor: ...` when there is something to clean up
2. **AI co-author trailer** on every AI-assisted commit: one blank line after the message, then
   `Co-authored-by: Claude <noreply@anthropic.com>` (git's own trailer format, e.g.
   `git commit -m "<message>" --trailer "Co-authored-by: Claude <noreply@anthropic.com>"`)
3. **Never edit or summarise files in `prompts/`.** They hold raw exported AI chat history.
4. Clean code and SOLID. Layers: routes → controllers → services (business rules) → repositories (Prisma). Inject dependencies so services can be unit-tested.
5. Errors are returned as clear JSON: `{ "error": "<message>" }` with the right HTTP status.

## Business rules (must all be tested)
- Event code is unique on create **and** update → 409.
- Tickets must be an integer ≥ 1 and ≤ seats available → 400, and seats stay unchanged.
- Past events cannot be booked: once an event has started (at or after its start time) it cannot be booked or cancelled.
- Live window: events have no end time, so a show stays listed for 3 hours after it starts, shown as "Live now" with
  booking closed, and disappears after that. `LIVE_FOR_MS` lives in `backend/src/shared/domain.ts` and is mirrored in
  `frontend/src/events/availability.ts`; `availability.test.ts` fails if the two differ.
- A booking stores user, event, tickets, totalPrice (price at booking × tickets), bookedAt, and status CONFIRMED/CANCELLED.
- Cancel: owner only (403), only before the event starts, not twice; returns seats.
- Admin only: create, update and delete events, and add seats.

## Docs and commands
- Spec with decisions D1–D9 (cited in code comments): `docs/specs/evento-spec.md`; plan: `docs/plans/evento-plan.md`.
- Backend (`backend/`): `npm test` (Jest, one file at a time against `prisma/test.db`), `npm run test:coverage`,
  `npm run dev` (port 4000), `npm run build`, `npx prisma migrate deploy`, `npm run seed` (admin user from `.env`),
  `npm run seed:demo` (demo events).
- Frontend (`frontend/`): `npm test` (Vitest, clock frozen at 2026-12-01T09:00Z in `src/test/setup.ts`), `npm run lint`,
  `npm run build` (type-check + bundle), `npm run design:lint`, `npm run dev` (port 5173, proxies `/api` to 4000).
- Tests: backend HTTP tests in `backend/tests/<module>.<action>.test.ts`, unit tests in `backend/tests/unit/`;
  frontend tests are page-level, in `src/pages/<Feature>.test.tsx`, plus a few next to their component.
- Values mirrored between backend and frontend (change both): `LIVE_FOR_MS`, the category list
  (`event.types.ts` / `frontend/src/events/categories.ts`), and the event limits (`shared/limits.ts` and
  `events.validation.ts` / `frontend/src/admin/EventFormDialog.tsx`).
- A test that already passes when written (a characterisation test) is committed as `test: ... (characterisation)`.

## Design system (frontend)
- The look of the app is defined in `frontend/DESIGN.md`, written in Google's open DESIGN.md format
  (spec saved at `docs/design-md-spec.md`, from github.com/google-labs-code/design.md, Apache-2.0, format version alpha).
- YAML tokens (colors, typography, rounded, spacing, components) are the source of truth; UI code must use them, never ad-hoc colors or sizes.
- Check it with `npx -p @google/design.md designmd lint DESIGN.md` (no errors, contrast warnings fixed: WCAG AA 4.5:1).
- Generate the Tailwind v4 theme from it with `designmd export --format css-tailwind DESIGN.md`; do not hand-edit the generated theme.
