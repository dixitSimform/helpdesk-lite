# HelpDesk Lite

A support-ticket tracker. Agents sign in, log customer problems as tickets, assign them, change their status, discuss them in comments and watch a dashboard of what is open. Admins can also delete tickets.

It is a **learning project**: a **React** client and a **NestJS** API, built step by step to practise Days 1–31 of the React Foundational tracker, mainly **API & data integration** (Days 22–27) and **state & server state** (Days 28–31).

## Prerequisites

- **Node.js 20 or newer** (`node -v`) and npm
- Nothing else: the database is SQLite, a single file created by the setup below

## Setup

From the repository root:

```bash
# 1. Install the root, server and client dependencies
npm run setup

# 2. Create the two .env files from their examples
cp server/.env.example server/.env
cp client/.env.example client/.env

# 3. Create the SQLite database, run the migrations and add the demo data
npm run db:reset

# 4. Start the API and the client together
npm run dev
```

Change `JWT_SECRET` in `server/.env` to any long random string. The `.env` files are git-ignored; only the `.env.example` files are committed.

## URLs

| What | URL |
|---|---|
| App (React) | http://localhost:5173 |
| API | http://localhost:3000/api (for example `/api/health`) |
| Swagger UI | http://localhost:3000/api/docs (click **Authorize** and paste a token from `POST /api/auth/login`) |

## Seed accounts (local development only)

| Name | Email | Password | Role |
|---|---|---|---|
| Asha Admin | `admin@helpdesk.test` | `Password123!` | admin |
| Ravi Agent | `ravi@helpdesk.test` | `Password123!` | agent |
| Meera Agent | `meera@helpdesk.test` | `Password123!` | agent |

`npm run db:reset` wipes the database and loads the seed again.

## Features

- **Sign in and register** with JWT. A 401 signs you out; admin-only actions answer 403 to everyone else
- **Dashboard**: counts by status and priority, overdue and unassigned tickets, your open tickets, recently viewed tickets
- **Tickets**: a list with search, filters, sort and pagination kept in the URL; a bulk status change; create, edit (PUT), quick status or agent change (PATCH) and admin-only delete
- **Ticket detail** with nested routes (Overview and Edit) and comments
- **Customers**: a list and an add-customer form with an async email-availability check
- **Settings**: your profile, a dark theme and a compact ticket-card view
- **Server state** with TanStack Query (tickets) and a hand-made cache (customers and agents), with an optimistic status change
- **UI state** with Context (auth, theme, toasts) and a Zustand store (compact view, recently viewed, dev flags)
- **Dev tools** (development only): a panel that makes every API call fail on purpose or turns off the client's own validation, so the error states and the server's 400 messages can be seen. The server also adds an artificial delay (`DEV_DELAY_MS`) so loading states are visible

## Structure

```
helpdesk-lite/
├─ client/   React app (Vite, React 19, TypeScript, react-router, TanStack Query, Zustand, CSS Modules)
│  └─ src/   app/ · api/ · config/ · features/ (auth, tickets, comments, customers, agents, dashboard, ui) · shared/ · stores/ · pages/
├─ server/   API (NestJS, Prisma 6, SQLite, JWT)
│  └─ src/   auth/ · tickets/ · customers/ · agents/ · comments/ · common/ · prisma/ · health/
├─ docs/     project definition, roadmap and the notes written during the steps
├─ requests.http   the API requests for the VS Code REST Client extension
└─ package.json    root scripts (run the client and the server together)
```

## Scripts

| Command (from the root) | What it does |
|---|---|
| `npm run setup` | Installs the dependencies of the root, `server/` and `client/` |
| `npm run dev` | Starts the API (`:3000`) and the client (`:5173`) with `concurrently` |
| `npm run db:reset` | Drops the database, applies the migrations and runs the seed |
| `npm --prefix server run build` / `lint` | Build and lint the API |
| `npm --prefix client run build` / `lint` | Build and lint the client |

## Documentation

| File | What it holds |
|---|---|
| [docs/PROJECT.md](docs/PROJECT.md) | The project definition: data model, API, auth, screens, and the Day → code coverage map |
| [docs/ROADMAP.md](docs/ROADMAP.md) | The 25-step build plan and its status |
| [docs/API-NOTES.md](docs/API-NOTES.md) | What each endpoint really returns (status codes and bodies) |
| [docs/AUTH-NOTES.md](docs/AUTH-NOTES.md) | How authentication works and the trade-offs of keeping the token in `localStorage` |
| [docs/STATE-MAP.md](docs/STATE-MAP.md) | Every piece of client state, who owns it and why |
| [docs/STATE-DECISIONS.md](docs/STATE-DECISIONS.md) | Hand-made cache vs TanStack Query, Context vs Zustand, Redux awareness, and how to choose |
| [CLAUDE.md](CLAUDE.md) | The rules Claude Code follows when it builds a step |
