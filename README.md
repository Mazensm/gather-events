# Gather

[![CI](https://github.com/Mazensm/gather-events/actions/workflows/ci.yml/badge.svg)](https://github.com/Mazensm/gather-events/actions/workflows/ci.yml)
![Next.js](https://img.shields.io/badge/Next.js-16-black)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6)
![Postgres](https://img.shields.io/badge/Postgres-Drizzle_ORM-336791)

A full stack event platform for student organizations. Organizers post events, students RSVP, the waitlist moves up automatically when someone cancels, and the door team checks people in by scanning a QR ticket.

I built it because running events for a student org usually means a Google Form, a spreadsheet and someone squinting at names at the door.

![Home](docs/home.png)

| Organizer dashboard | Attendee tickets |
| --- | --- |
| ![Manage](docs/manage.png) | ![Tickets](docs/tickets.png) |

## Features

* **Accounts** with bcrypt hashed passwords and signed, httpOnly JWT session cookies
* **Events** with categories, capacity, start/end times and filtering
* **RSVPs with a real waitlist**: when the event is full you join the waitlist; when someone with a seat cancels, the person who's waited longest gets promoted automatically
* **Race-safe seat allocation**: RSVPs run in a transaction that locks the event row (`SELECT ... FOR UPDATE`), so two people can't both grab the last seat. There's a test that fires concurrent RSVPs at a 2 seat event and asserts exactly 2 get in
* **QR tickets** generated server side as inline SVG, with readable codes like `GTH-7K2M-Q9XD` (no ambiguous 0/O/1/I)
* **Door check-in** by typing the code or scanning with the phone camera (`BarcodeDetector` API), with clear feedback for waitlisted, cancelled or already checked in tickets
* **Organizer dashboard** with going / waitlist / turnout stats, attendee table, live capacity changes (raising it promotes people off the waitlist), and **CSV export** that guards against spreadsheet formula injection
* **Authorization everywhere**: management pages and the CSV export 404 for anyone but the organizer, and login redirects only allow same-site paths (no open redirects)

## Tech stack

| Layer | Choice |
| --- | --- |
| Framework | Next.js 16 App Router, React 19 Server Components and Server Actions |
| Language | TypeScript (strict) |
| Database | PostgreSQL via Drizzle ORM, with SQL migrations checked in |
| Zero-setup dev DB | PGlite (Postgres compiled to WASM) when `DATABASE_URL` isn't set |
| Validation | Zod |
| Auth | `jose` JWTs + `bcryptjs` |
| Styling | Tailwind CSS v4 |
| Tests | Vitest, running the RSVP engine against a real in-memory Postgres |
| CI | GitHub Actions: lint, typecheck, tests, build, and migrations against a Postgres service container |

## Architecture

```
src/
├── app/
│   ├── actions.ts                  # Server Actions: auth, create event, RSVP, check-in, capacity
│   ├── page.tsx                    # upcoming events + category filter
│   ├── (auth)/login, (auth)/signup
│   ├── events/new                  # create form
│   ├── events/[id]                 # public event page + RSVP
│   ├── events/[id]/manage          # organizer dashboard + door check-in
│   ├── events/[id]/attendees.csv   # route handler for CSV export
│   ├── tickets                     # attendee's QR tickets
│   └── dashboard                   # events you organize
├── db/
│   ├── schema.ts                   # users, events, rsvps (+ enum, indexes, relations)
│   └── index.ts                    # Postgres or PGlite, auto-migrates
├── lib/
│   ├── rsvp.ts                     # the core domain logic (transactions, waitlist, check-in)
│   ├── rsvp.test.ts                # 12 tests against real Postgres semantics
│   ├── auth.ts / session.ts        # data access layer for the current user
│   ├── queries.ts                  # read models for pages
│   └── validation.ts               # Zod schemas
└── components/                     # Server + Client components
```

Domain rules live in `lib/rsvp.ts`, not in the UI, so they're tested directly and every entry point (pages, actions, the seed script) goes through the same logic.

## Run it

```bash
git clone https://github.com/Mazensm/gather-events.git
cd gather-events
npm install
npm run db:seed     # optional demo data
npm run dev         # http://localhost:3000
```

No database setup needed: without `DATABASE_URL` it uses an embedded Postgres stored in `.pglite/`.

Demo login after seeding: `organizer@demo.dev` / `password123` (students: `amira@demo.dev`, `bilal@demo.dev`, ... same password).

To use a real Postgres:

```bash
docker compose up -d
DATABASE_URL=postgres://gather:gather@localhost:5432/gather npm run dev
```

In production set `SESSION_SECRET` to a long random string (the app refuses to start without it).

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Dev server |
| `npm test` | Vitest suite |
| `npm run lint` / `npm run typecheck` | ESLint / `tsc --noEmit` |
| `npm run db:generate` | Generate a new SQL migration after editing `schema.ts` |
| `npm run db:seed` | Load demo users and events |

## What I'd add next

* Email notifications when you get promoted off the waitlist (the promote function already returns who moved up)
* Org pages with multiple organizers and roles
* Recurring events
* Rate limiting on auth routes

## License

MIT
