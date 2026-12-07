# HelpDesk Lite — rules for Claude Code

HelpDesk Lite is a **learning project**: a support-ticket tracker with a **React** frontend and a **NestJS** backend. It's built one step at a time to practise every topic from **Days 1–31** of the React Foundational tracker, with the main focus on **Module 5 (API & Data Integration, Days 22–27)** and **Module 6 (State & Server State, Days 28–31)**.

- Project definition, API, auth, and the Day → code coverage map: `docs/PROJECT.md`
- The build plan, one section per step: `docs/ROADMAP.md`
- My mentor's rule: **all implementation is done through Claude Code.** I don't hand-write code. My job is to run each step, check the result, and understand every line of it.
- The tracker is about React. The backend steps should be clean and conventional, but **simple**: no extra patterns beyond what the step asks for.

## Repository layout

```
helpdesk-lite/
├─ client/   React app (Vite + React 19 + TypeScript)
├─ server/   API (NestJS + Prisma + SQLite)
├─ docs/     PROJECT.md · ROADMAP.md · notes written during the steps
├─ package.json   root scripts only (runs client and server together)
└─ CLAUDE.md
```

## How to work on a step

1. Read the step's section in `docs/ROADMAP.md` in full before touching any file.
2. Build **only** what that step lists. Don't start later steps, don't add packages the step doesn't name, and don't "improve" unrelated files. If something outside the step looks wrong, mention it in the summary instead of fixing it.
3. If the spec is unclear, conflicts with existing code, or a package's current version behaves differently from the spec, stop and ask me before guessing.
4. When you finish, run the checks (below), update the status table in `docs/ROADMAP.md` (mark the step **Done**), and commit with the exact commit message in the step.
5. Finish with the **learning summary** (below).

## Tech stack (don't change it)

**Server** (`server/`)
- NestJS (TypeScript), created with the Nest CLI
- Prisma **v6** (`prisma@6`, `@prisma/client@6`) with **SQLite**. It's pinned to v6 so the setup matches NestJS's Prisma recipe; Prisma 7 changed how the client is generated and configured.
- `@nestjs/config` for env variables, `class-validator` + `class-transformer` for DTO validation, `@nestjs/swagger` for API docs
- Auth: `@nestjs/jwt` with a custom global guard (no Passport), `bcryptjs` for password hashing
- Global prefix `/api`, port `3000`

**Client** (`client/`)
- Vite + React 19 + TypeScript (strict mode), port `5173`
- `react-router` (v7, declarative `BrowserRouter` / `Routes` / `Route`; import from `"react-router"`)
- From Step 24: `@tanstack/react-query` and `@tanstack/react-query-devtools`
- From Step 25: `zustand`
- Plain CSS with CSS Modules. No UI or CSS frameworks, form libraries, axios or lodash: the point is to learn what those libraries do.

**Root**: `concurrently`, so that `npm run dev` starts both apps.

## Code style (written for a learner)

- Small, readable functions and components. Prefer clear names to clever code.
- `const` by default; never use `var`. No `any`: use `unknown` and narrow it.
- **Client:** named exports everywhere, except page components, which use `export default`. Keep the feature folders from `docs/PROJECT.md`. Components never call `fetch` directly; they go through `client/src/api/` and the feature's `api/` service files.
- **Server:** the standard Nest layout. One module per resource (`*.module.ts`, `*.controller.ts`, `*.service.ts`, `dto/`). Controllers stay thin; logic and Prisma calls live in services.
- **Learning comments:**
  - Client: add a short comment above any line that practises a tracker concept, naming the day, e.g. `// Day 17 – cleanup: abort the request on unmount`.
  - Server: add a short comment naming the Nest or HTTP concept, e.g. `// Nest – DTO validation: rejects unknown fields with 400`.
  - Keep each to one line; don't comment the obvious.
- Accessible markup: real `<button>`s, `<label htmlFor>`, `aria-invalid` and `aria-describedby` on invalid fields.
- Never commit secrets. `.env` files are git-ignored; commit the `.env.example` files.

## Checks to run before committing

Run only the checks for the parts the step touched:

1. **Server:** `npm --prefix server run build` and `npm --prefix server run lint` pass. If the step changed the API, start the server and test the new endpoints with `curl -i`, logging in first when they're protected. Report the status codes you actually got.
2. **Client:** `npm --prefix client run build` and `npm --prefix client run lint` pass.
3. List the step's **manual checks** for me to do in the browser or in Swagger. Don't claim you've checked something in the browser that you can't see.

## Commits

- Use the exact commit message in the step. One commit per step.
- Don't commit `node_modules`, `dist`, `.env` or `server/prisma/*.db`.
- Don't push unless I ask.

## Learning summary (always end with this)

1. **What was built**: 2–3 sentences.
2. **Files changed**: each with one line on its job.
3. **Concepts practised**: each with its tracker day (or "Backend") and the file and function where it lives, e.g. `Day 23 – API service layer → client/src/features/tickets/api/ticketsApi.ts, ticketsApi.list()`.
4. **Manual checks** for me to do now.
5. "Run `/review` when you're ready to be quizzed on this step."
