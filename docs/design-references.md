# Design references (21st.dev)

A shortlist of 21st.dev components used as **visual reference** for the Evento frontend.
We take ideas for layout, spacing and motion from these, then build our own components test-first
and style them only with the tokens in `frontend/DESIGN.md`. We do not paste code in unchanged.

| Part of Evento | Reference | What we take from it |
|---|---|---|
| Event card (dashboard) | [Event RSVP Card](https://21st.dev/@cnippet-dev/components/v-card-19) | Clean white card: title + category tag, icon rows for date, time, venue, seats-left in an accent colour, one full-width action button |
| Event card (alternative) | [Event Card (motion)](https://21st.dev/@ravikatiyar162/components/event-card) | Subtle hover lift and motion |
| Event card (dark option) | [Event Card (chatcn)](https://21st.dev/@aadixc0de/components/event-card) | Date / time / venue shown as small chips |
| Login and register | [Login Card](https://21st.dev/@mohammadshehadeh/components/login-01) | Centered card, brand mark, labelled fields, one strong primary button, "No account yet? Create one" link |
| Book tickets popup | [Dialog (Origin UI)](https://21st.dev/@originui/components/dialog) | Checkout-style dialog: icon, title, short summary, primary confirm button |
| Ticket quantity | [Quantity Stepper](https://21st.dev/@arihantcodes_1f7b8c4d/components/quantity-stepper) | − / number / + control, price follows the quantity, shakes at the limits |
| Event grid on scroll | [Stagger Reveal Grid](https://21st.dev/@pulkitxm/components/stagger-reveal-grid) | Cards fade and rise in one after another as the grid loads |
| Sections on scroll | [Scroll Reveal](https://21st.dev/@cnippet-dev/components/scroll-reveal) | Gentle reveal of content as it scrolls into view |

## Rules for using them
- Motion must respect `prefers-reduced-motion`: with it on, content simply appears, with no movement.
- Motion is short (about 150–300 ms) and never blocks a click.
- Sold out, started, confirmed and cancelled are always shown in **text**, never by colour alone.
- Every component gets checked with the 21st `check` tool (accessibility, tokens, motion) before it is committed.

## Page-level reference (shared by the user, 2026-12-12)

A dark product landing page (Dovetail's homepage, seen on Mobbin) was shared as a **mood reference only**.
Nothing is copied: no text, imagery, logos, layout or brand assets. What we take is a handful of general ideas
that fit Evento's own pixel-and-serif logo:

| Idea | How Evento uses it |
|---|---|
| Faint outlined square grid, clustered at the edges and fading to the centre | The **pixel grid motif** on obsidian areas (DESIGN.md, Shapes), echoing the logo's pixel letters |
| Small uppercase, letter-spaced mono labels | The **eyebrow** type style in Geist Mono, e.g. "UPCOMING · 12 EVENTS" |
| One big, centred, confident headline on black with a muted subtitle | The dashboard **hero band**, with Evento's own copy |
| A solid light button next to a quiet outlined dark button | `button-on-dark` + `button-ghost-on-dark` |
| Plain white nav text on black, generous spacing | Matches our existing obsidian header |

Deliberately **not** taken: mixed pixel-serif words in headlines (our logo already does that), 3D objects,
star-rating rows and customer logo strips (not relevant to a ticket booking app).
