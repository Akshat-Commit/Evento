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
- Past events cannot be booked.
- A booking stores user, event, tickets, totalPrice (price at booking × tickets), bookedAt, and status CONFIRMED/CANCELLED.
- Cancel: owner only (403), only before the event starts, not twice; returns seats.
- Admin only: create, update and delete events, and add seats.

## Design system (frontend)
- The look of the app is defined in `frontend/DESIGN.md`, written in Google's open DESIGN.md format
  (spec saved at `docs/design-md-spec.md`, from github.com/google-labs-code/design.md, Apache-2.0, format version alpha).
- YAML tokens (colors, typography, rounded, spacing, components) are the source of truth; UI code must use them, never ad-hoc colors or sizes.
- Check it with `npx -p @google/design.md designmd lint DESIGN.md` (no errors, contrast warnings fixed: WCAG AA 4.5:1).
- Generate the Tailwind v4 theme from it with `designmd export --format css-tailwind DESIGN.md`; do not hand-edit the generated theme.
