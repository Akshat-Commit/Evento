---
version: alpha
name: Evento — Obsidian & Pearl
description: A monochrome, gallery-like ticketing interface. Textured obsidian surfaces frame pearl-white content, echoing the pixel-and-serif Evento wordmark.
colors:
  primary: "#0B0B0C"
  obsidian-raised: "#17171A"
  obsidian-line: "#2A2A2F"
  obsidian-hover: "#26262B"
  pearl: "#F6F4EF"
  pearl-soft: "#EDEAE3"
  pearl-white: "#FFFFFF"
  ink-muted: "#5C5A55"
  pearl-muted: "#A8A6A0"
  lustre: "#C9A96E"
  amber-ink: "#8A5A12"
  success: "#1F6B45"
  success-soft: "#E3EFE7"
  danger: "#A12A2A"
  danger-soft: "#F6E3E1"
typography:
  display:
    fontFamily: Space Grotesk
    fontSize: 36px
    fontWeight: 400
    lineHeight: 1.1
    letterSpacing: -0.02em
  headline:
    fontFamily: Space Grotesk
    fontSize: 24px
    fontWeight: 600
    lineHeight: 1.25
    letterSpacing: -0.015em
  title:
    fontFamily: Space Grotesk
    fontSize: 18px
    fontWeight: 600
    lineHeight: 1.35
  body:
    fontFamily: Space Grotesk
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: Space Grotesk
    fontSize: 14px
    fontWeight: 500
    lineHeight: 1.4
  caption:
    fontFamily: Space Grotesk
    fontSize: 12px
    fontWeight: 500
    lineHeight: 1.4
    letterSpacing: 0.04em
  eyebrow:
    fontFamily: Space Grotesk
    fontSize: 12px
    fontWeight: 500
    lineHeight: 1.4
    letterSpacing: 0.14em
  numeric:
    fontFamily: Space Grotesk
    fontSize: 14px
    fontWeight: 500
    lineHeight: 1.4
rounded:
  sm: 6px
  md: 10px
  lg: 16px
  full: 9999px
spacing:
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 40px
  2xl: 64px
motion:
  state-change:
    duration: 120ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 240ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 160ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
  reveal-stagger:
    duration: 320ms
    delay: 60ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
components:
  app-shell-dark:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.pearl}"
  header:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.pearl}"
    height: 64px
  footer:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.pearl-muted}"
    typography: "{typography.label}"
  footer-heading:
    backgroundColor: "{colors.pearl}"
    textColor: "{colors.primary}"
    typography: "{typography.eyebrow}"
    rounded: "{rounded.sm}"
  nav-link-muted:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.pearl-muted}"
    typography: "{typography.label}"
  nav-link-hover:
    backgroundColor: "{colors.obsidian-hover}"
    textColor: "{colors.pearl}"
  divider-dark:
    backgroundColor: "{colors.obsidian-line}"
    height: 1px
  page:
    backgroundColor: "{colors.pearl}"
    textColor: "{colors.primary}"
  card-event:
    backgroundColor: "{colors.pearl-white}"
    textColor: "{colors.primary}"
    rounded: "{rounded.lg}"
    padding: 24px
  card-event-meta:
    backgroundColor: "{colors.pearl-white}"
    textColor: "{colors.ink-muted}"
    typography: "{typography.label}"
  card-feature-dark:
    backgroundColor: "{colors.obsidian-raised}"
    textColor: "{colors.pearl}"
    rounded: "{rounded.lg}"
    padding: 24px
  price-on-dark:
    backgroundColor: "{colors.obsidian-raised}"
    textColor: "{colors.lustre}"
    typography: "{typography.numeric}"
  chip-category:
    backgroundColor: "{colors.pearl-soft}"
    textColor: "{colors.ink-muted}"
    typography: "{typography.caption}"
    rounded: "{rounded.full}"
    padding: 4px 10px
  seats-low:
    backgroundColor: "{colors.pearl-white}"
    textColor: "{colors.amber-ink}"
    typography: "{typography.label}"
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.pearl}"
    typography: "{typography.label}"
    rounded: "{rounded.md}"
    height: 44px
    padding: 0 20px
  button-primary-hover:
    backgroundColor: "{colors.obsidian-hover}"
    textColor: "{colors.pearl}"
  button-primary-disabled:
    backgroundColor: "{colors.pearl-soft}"
    textColor: "{colors.ink-muted}"
  button-on-dark:
    backgroundColor: "{colors.pearl}"
    textColor: "{colors.primary}"
    typography: "{typography.label}"
    rounded: "{rounded.md}"
    height: 44px
  button-secondary:
    backgroundColor: "{colors.pearl-soft}"
    textColor: "{colors.primary}"
    typography: "{typography.label}"
    rounded: "{rounded.md}"
    height: 44px
  button-danger:
    backgroundColor: "{colors.danger}"
    textColor: "{colors.pearl-white}"
    typography: "{typography.label}"
    rounded: "{rounded.md}"
    height: 44px
  input:
    backgroundColor: "{colors.pearl-white}"
    textColor: "{colors.primary}"
    typography: "{typography.body}"
    rounded: "{rounded.md}"
    height: 44px
    padding: 0 14px
  field-error:
    backgroundColor: "{colors.pearl-white}"
    textColor: "{colors.danger}"
    typography: "{typography.label}"
  badge-confirmed:
    backgroundColor: "{colors.success-soft}"
    textColor: "{colors.success}"
    typography: "{typography.caption}"
    rounded: "{rounded.full}"
  badge-cancelled:
    backgroundColor: "{colors.danger-soft}"
    textColor: "{colors.danger}"
    typography: "{typography.caption}"
    rounded: "{rounded.full}"
  dialog:
    backgroundColor: "{colors.pearl-white}"
    textColor: "{colors.primary}"
    rounded: "{rounded.lg}"
    padding: 24px
  toast:
    backgroundColor: "{colors.pearl-white}"
    textColor: "{colors.primary}"
    typography: "{typography.label}"
    rounded: "{rounded.md}"
    padding: 16px
  skeleton:
    backgroundColor: "{colors.pearl-soft}"
    rounded: "{rounded.sm}"
  skeleton-on-dark:
    backgroundColor: "{colors.obsidian-raised}"
    rounded: "{rounded.sm}"
  eyebrow-on-dark:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.pearl-muted}"
    typography: "{typography.eyebrow}"
  button-ghost-on-dark:
    backgroundColor: "{colors.obsidian-raised}"
    textColor: "{colors.pearl}"
    typography: "{typography.label}"
    rounded: "{rounded.md}"
    height: 44px
  pixel-grid-line:
    backgroundColor: "{colors.obsidian-line}"
    width: 1px
  hero-title-dark:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.pearl}"
    typography: "{typography.display}"
  section-title:
    backgroundColor: "{colors.pearl}"
    textColor: "{colors.primary}"
    typography: "{typography.headline}"
  card-title:
    backgroundColor: "{colors.pearl-white}"
    textColor: "{colors.primary}"
    typography: "{typography.title}"
---

## Overview

Evento sells tickets, so the interface should feel like a well-lit gallery: calm, high-contrast and confident.
The brand is strictly monochrome. **Obsidian** is a deep, faintly textured black used for the app shell,
the login panel and hero areas. **Pearl** is a warm off-white used for pages, cards, forms and dialogs, so the
things people read and click always sit on a light, easy surface.

The wordmark mixes chunky pixel letters with one flowing serif italic "e". The interface stays quiet so the
logo carries that personality: crisp geometric UI (square-ish 10px corners, even-width numbers) set in one
geometric typeface, Space Grotesk, with its largest size for hero lines such as "Book the moment.". The logo is the only
serif element in the product.

The logo lives in `src/assets/`: `evento-logo-pearl.webp` on obsidian, `evento-logo-obsidian.webp` on pearl.
It appears on the login screen and in the dashboard header, always with the accessible name "Evento".

## Colors

- **Obsidian (`primary`, #0B0B0C):** the app shell, header, login panel and primary buttons. On large obsidian
  areas add the grain texture (a 3–4% opacity SVG noise overlay) so it reads as stone, not flat screen black.
- **Obsidian raised / line / hover:** layered dark surfaces, hairline dividers and hover fills inside the shell.
- **Pearl (#F6F4EF):** the default page background. **Pearl white (#FFFFFF)** is for cards, inputs and dialogs so
  they lift slightly off the page. **Pearl soft (#EDEAE3)** is for chips, secondary buttons and disabled states.
- **Ink muted / pearl muted:** secondary text on light and on dark surfaces. Both pass WCAG AA.
- **Lustre (#C9A96E):** a quiet champagne accent, used **only on obsidian** (prices in hero areas, the focus ring
  on dark). It does not pass contrast on pearl, so never use it as text on light surfaces.
- **Amber ink:** "Only 3 seats left" warnings. **Success / danger** with their soft fills: booking status badges,
  form errors and destructive buttons. Status is always written in words too, never shown by colour alone.

## Typography

- **Space Grotesk everywhere**, one typeface for the whole app, so every screen reads in the same voice.
  Geometric and calm, it sits next to the pixel-and-serif logo without competing with it.
- **Display** (36px, regular, -0.02em): one hero line per screen, such as an event name in the spotlight.
- Headline 24/600, title 18/600, body 16/400, label 14/500, caption 12/500 with slight tracking for chips and badges.
- **Eyebrow** (12px, 500, 0.14em tracking, UPPERCASE): short labels above headlines and in hero bands, such as
  "UPCOMING · 12 EVENTS" or "YOUR TICKETS". Muted pearl on obsidian, muted ink on pearl.
- **Numeric** (14px, 500) for prices, dates, times, seat counts and booking ids, with tabular (even-width) figures
  so numbers line up.
- Body text never goes below 16px on inputs, so phones do not zoom in when a field is focused.

## Layout

- Spacing scale is 4 / 8 / 16 / 24 / 40 / 64px. Inside cards use 16–24px, between sections 40–64px.
- Content width is capped at 1200px and centred, with 16px side padding on phones and 24px from tablet up.
- The event grid is 1 column on phones, 2 from 640px, 3 from 1024px, with a 24px gap.
- Login and register use a split layout from 1024px: a textured obsidian panel on the left with the pearl logo
  (320px wide) and the display line centred under it, 24px apart; the pearl form card on the right. On phones the
  obsidian panel shrinks to a header band with the logo (160px) centred and the display line hidden.
- The logo files are trimmed to the visible letters, so spacing set around them is exactly what you see.

## Elevation & Depth

Depth comes from surface colour first (obsidian → pearl → pearl white), then from a soft, warm shadow on cards
and dialogs (`0 1px 2px rgb(11 11 12 / 0.06), 0 8px 24px rgb(11 11 12 / 0.06)`). Cards lift a little more on hover.
Dialogs sit on an obsidian scrim at 60% opacity with a light backdrop blur.

## Shapes

**Pixel grid motif.** The dashboard hero band and the spotlight carry a faint, still grid of 64px squares drawn
with 1px `obsidian-line` strokes. Only some cells are drawn, in stepped clusters that hug the edges and corners,
echoing the pixel letters of the logo; the grid fades to transparent towards the centre so it never sits behind
text or controls. It is decoration only: `aria-hidden`, no motion, and dropped below 640px. The login panel and the
footer use the animated version instead: 40px cells with pearl lines at 10%, where a few cells light up in lustre
(see Motion).

Corners are 6px for small controls, 10px for buttons and inputs, 16px for cards and dialogs, and fully round for
chips and status badges. Icons are 1.5px-stroke line icons at 16–20px.

## Motion & Micro-interaction

Motion is short and purposeful. Hover and press feedback uses `state-change` (120ms). Dialogs rise in on the
`surface-enter` curve over 320ms and close at once; toasts enter with `surface-enter` and leave with
`surface-exit`. The spotlight's blurred backdrop cross-fades over 600ms when the slide changes. A new page fades in and settles 4px upward with `surface-enter`; the
old page leaves at once, and the header never moves. Event and booking cards fade and rise 8px the first time they
scroll into view, one after another along each row of three, using `reveal-stagger` (60ms apart); they never
replay on scrolling back. The quantity stepper gives a small
horizontal shake when it hits its minimum or maximum. Only `transform` and `opacity` are animated. With
`prefers-reduced-motion: reduce`, everything appears instantly and nothing shakes. Nothing loops, with three
exceptions: loading skeletons pulse their opacity slowly so the wait reads as progress, the small red dot of a
"Live now" pill (event cards, spotlight, bookings) pulses, and behind the logo on the
login panel and in the footer a few grid cells (Animated Grid Pattern, Magic UI) slowly light up in lustre at 25% and
fade, inside a mask so the edges stay still. All hold still under reduced motion (the grids show their lines only).

## Voice & Content Strategy

Short, friendly and exact. Buttons start with a verb in sentence case: "Book tickets", "Cancel booking",
"Add seats". Numbers are specific: "3 seats left", "Total ₹1,500". Errors say what happened and what to do:
"Not enough seats available. Try fewer tickets." Statuses are single words: Confirmed, Cancelled, Sold out, Started (plus "Live now" and "Booking closed" for a
show that is on).

## Components

- **Spotlight** (dashboard, replaces the plain hero band): a tall obsidian panel (about 38-40rem) where the next 5
  events **that have a poster** take turns; events without one appear only as cards. Behind it, the current poster
  blurred and faded, under a wash from `primary` on the left to translucent on the right, so the text stays readable
  and each slide takes on its poster's colours. Left: an uppercase eyebrow with date and time, the event name as the one
  Space Grotesk display line, venue, price and seats, then a pearl **Book tickets** button (reads "Sold out" and is
  disabled at 0 seats). Right: the poster, upright, 2:3, rounded with the `card` shadow; on phones it sits above the
  text. It **plays by itself** every 6 seconds, pauses while hovered or focused, starts paused for reduced motion, and
  a Pause / Play button sits after the dots. Round ghost arrows on each side (hidden on phones).
- **Category tiles** ("Explore events"): one toggle tile per category, pearl-white with an 8x8 **pixel-art icon**
  drawn in code. The chosen tile turns obsidian with a lustre icon and filters the event grid; pressing it again
  shows everything.
- **Header search** (`role="search"`, every page): a rounded-full `obsidian-raised` field with a muted magnifier
  and a small pearl round submit button with an arrow. Enter or the button opens the dashboard with the name in
  the address, keeping filters already applied. From two letters, after a 250ms pause in typing, a pearl-white
  card drops 8px below the field with up to six **suggestions** (a combobox and listbox): a 40px poster thumbnail
  (or the category's pixel icon on obsidian), the event name, and date · venue in caption. Arrow keys move a
  `pearl-soft` highlight, Enter or a click opens that event's results, Escape closes the card and keeps the text.
  "View all results for “…”" closes the card at its foot; no match reads "No events match “…”".
- **Filters card** ("Filter events"): a pearl-white card under the category tiles. A ghost **Filters** toggle with a
  short status ("2 filters on"), opening Venue, From/To date and Min/Max price with Clear filters and the primary
  Apply filters. It opens pre-filled when the address carries filters. Impossible ranges are stopped in the form
  with a danger message.
- **Search state lives in the address** (`/events?name=jazz&category=concert&maxPrice=2000`): header search,
  tiles and Filters card all write there, so results survive a reload, can be shared, and Back undoes a search.
  While any filter is on, the list heading reads "Search results" and an empty result offers Clear filters.
- **Hero band** (dashboard): a textured obsidian band under the header with the pixel grid motif, an uppercase eyebrow,
  one Space Grotesk display line and a muted one-line subtitle, all centred, with the search bar below it.
  Calls to action on obsidian come in a pair: `button-on-dark` (pearl, primary) next to `button-ghost-on-dark`
  (obsidian raised with a 1px `obsidian-line` border, secondary).
- **Header** (`header`): flat obsidian bar with a 1px `obsidian-line` bottom edge, **pinned to the top** of the
  window while the page scrolls under it, and full width (24px side padding) rather than the 1200px page column, so
  its ends sit at the window's edges. Left: a round **menu button** with two short pearl lines (`obsidian-raised`,
  1px `obsidian-line` border, 44px, heard as "Open menu") and, 24px further on (16px on phones), the pearl logo
  at 144px wide (112px on phones); middle: the search; far right: a lustre
  initials avatar, the user's name, and **Log out** at the right edge as its own pill (`obsidian-hover` with border, turning pearl with
  obsidian text on hover). On phones the search moves to a second row and the name hides behind the avatar.
- **Menu** (`nav-link-muted`, `nav-link-hover`): the menu button opens an obsidian panel that slides in from the left
  (20rem, at most 85% of the screen) over a blurred backdrop, with surface-enter timing. The logo and a round Close
  button at the top; then Events, My Bookings, Settings, and Admin for admins only, as 48px rows: muted pearl text,
  the current page on a lighter `obsidian-hover` row; the user's name and email at the foot. It is a modal dialog
  ("Menu"): focus moves to the first link and stays inside, Escape, Close or the backdrop shut it, choosing a link goes
  there and closes it, and focus returns to the menu button.
- **Settings** (every logged-in user): eyebrow "YOUR ACCOUNT" and the title; a pearl-white Account card listing
  Name, Email and Role (User or Admin) as label and value rows, read-only, with a secondary **Log out** at its foot.
- **Footer** (`footer`, every logged-in page): textured obsidian with the login panel's animated grid behind it
  (lustre cells at 25%, faded out towards the edges by an elliptical mask), closing the page. Four link columns (Explore, Categories,
  Account with a Settings link, Booking) each under a `footer-heading` tag: a small pearl block with obsidian uppercase text. Links are
  `pearl-muted`, turning pearl on hover. Then a row between two `obsidian-line` rules with a lustre square and
  "Book the moment." on the left and the city on the right; the pearl wordmark across the full width (decorative,
  empty alt, since the header logo already names the site); and a caption row with the credit and the year. On
  phones the columns go two by two.
- **Event card** (`card-event`): pearl-white card with the event's **poster** on top in a 4:5 frame that keeps the
  poster's top (lazy-loaded, alt "Poster for <name>"); an event without a poster has no picture area at all, so
  the card starts with its details and never shows a dark stand-in or a broken image. Below: category chip and title; date, time and venue as icon
  rows in muted ink with numbers in the numeric style; price and seats left at the bottom (`seats-low` when 5 or fewer);
  one full-width primary button. Sold out or started events show the disabled button with the word on it.
  A show stays listed for its first 3 hours (events have no end time); while it is on, its seats chip gives way to a
  danger-soft "Live now" pill with a pulsing red dot, and the disabled button reads "Booking closed". The spotlight
  shows the same pill above its date line, but features bookable events first (a live show leads only when no
  other event has a poster). Admin rows mark a live show with the same pill. These labels re-check the time every
  minute, so an open page stops offering Book or Cancel once a show starts. A dialog waiting on the server (booking,
  deleting) ignores Escape and backdrop clicks until the answer comes back.
- **Book dialog** (`dialog`): a pearl-white panel over a blurred obsidian backdrop (a sheet at the bottom on phones,
  centred from 640px). With a poster it widens to 56rem and shows the poster on the left in a 4:5 frame (a short
  16:10 banner on top on phones), District-style. Eyebrow date and time, event name as title, venue; an **About**
  section with the event's description in muted body text when it has one; a − / count / + stepper from 1 up to the
  seats left, with the price per ticket; a live total in the numeric style; then "Cancel" (secondary) and "Confirm
  booking" (primary). The server's reason shows in a danger note if it refuses. On success a success note ("Booked 2
  tickets for … Total paid ₹2,998.") and Done. Escape, Cancel or the backdrop closes it; focus stays inside while
  open and returns to the Book button after.
- **Forms** (`input`, `field-error`): a visible label above every field, a 2px obsidian focus ring on pearl
  (lustre on obsidian), and the error message under the field in danger red.
- **Status badges** (`badge-confirmed`, `badge-cancelled`): a rounded pill with the word in it.
- **Toasts** (`toast`): short confirmations after an action that leaves the user where they are ("Cancelled 2
  tickets for …", "Created …", "Saved …", "Added 10 seats to …"). A pearl-white card with the card shadow, a small
  success dot, the message and a quiet × to dismiss it. They stack at the bottom right (bottom, full width on phones),
  newest last, at most three. Each one leaves by itself after 6 seconds, but waits while the pointer or keyboard focus
  is on it. Screen readers hear the message once. Errors are not toasts: they stay next to what failed.
- **Loading skeletons** (`skeleton`, `skeleton-on-dark`): while something loads, grey blocks in the shape of what is
  coming take its place, so the page does not jump when it arrives: event cards in the grid, booking cards on My
  Bookings, rows in the admin table, and the spotlight's text and poster on obsidian. The blocks are hidden from
  screen readers; one status line ("Loading events…") is announced instead.
- **My Bookings**: eyebrow "YOUR TICKETS · N BOOKINGS" and the page title, then one ticket-like pearl-white card per
  booking, newest first: eyebrow date and time, event name, venue; status badge, total and ticket count on the right;
  a dashed line, then "Booked <date>" and a secondary **Cancel booking** button only while cancelling is allowed.
  Once a confirmed booking's event has started, Cancel gives way to a note saying why: for the first 3 hours (events
  have no end time) a danger-soft "Live now" pill with a pulsing red dot and "The show has started, so this booking
  can't be cancelled."; after that a quiet pearl "Event over" pill and "This event has ended, so this booking can't
  be cancelled." Cancelled bookings get no note.
  Cancelling asks inline first ("Cancel 2 tickets for …?", Keep booking / Yes, cancel), then confirms in a toast.
  Empty state: "No bookings yet" with a primary **Browse events** link.
- **Admin: Manage events** (admins only): eyebrow "ADMIN", the title and a primary **New event** button; then the
  upcoming events in a pearl-white table (code, event and venue, date and time, price, seats left), numbers in the
  numeric style; on phones the table scrolls sideways inside its card. **New event** opens the event form in the same
  dialog as booking: two columns from 640px (code and category, date and time, price and seats; name, venue,
  poster and a four-line **About (optional)** text area, up to 1000 characters, full width), each problem under its field, the server's reason in a danger note, then Cancel and Create event.
  Each row ends with secondary **Edit** and **Add seats** buttons and a quiet danger-red **Delete** (heard as
  "Edit <event>", "Add seats to <event>" and "Delete <event>"). Delete asks first in a small dialog ("Delete <event>?",
  the date and time, what goes with it, and "This cannot be undone." in obsidian) with **Keep event** (secondary,
  focused first, the safe choice) and **Delete event** (`button-danger`, "Deleting…" while busy). The server refuses
  while the event has confirmed bookings and its reason shows in a danger note in the dialog. After a delete the row
  goes, a toast says "Deleted <event>.", and focus moves to the page heading.
  Edit opens the same form filled in, without a seats field, and saves only what changed ("Save changes"). Add seats
  turns the buttons into a small inline form: a seats number, primary **Add** and a quiet Cancel; Escape also cancels.

## Do's and Don'ts

- Do keep text and controls on pearl surfaces; use obsidian for framing (shell, hero, login panel).
- Do meet WCAG AA (4.5:1) for all text, and give every control a visible focus state and a 44px touch target.
- Do use the numeric style (tabular figures) for every number a user compares (price, seats, dates).
- Don't use lustre as text on pearl, and don't add other brand colours.
- Don't add serif fonts; the logo's italic "e" is the only serif, which keeps it special.
- Don't use more than one display line per screen.
- Don't animate layout properties, and don't loop animations beyond the exceptions listed under Motion.
