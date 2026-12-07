# HelpDesk Lite — build roadmap

A support-ticket tracker with a **React** client and a **NestJS + Prisma + SQLite** API with **JWT authentication**. It's built step by step with Claude Code to practise every topic from **Days 1–31** of the React Foundational tracker, with the main focus on **Module 5 (Days 22–27)** and **Module 6 (Days 28–31)**. The project definition, API, auth and the coverage map are in `docs/PROJECT.md`.

**How to use this file:** in Claude Code, run `/step` (next step) or `/step 7` (a specific step) to build, then `/review` to be walked through the code and quizzed on it. Claude Code follows the rules in `CLAUDE.md`. If your mentor wants a step changed, edit that step's section here and `/step` will follow the new version.

**Phase A (backend)** is built by Claude Code and reviewed by you, but none of it is on your tracker. Understand what each piece does and how the API behaves; you don't need to master NestJS.

## Status

| Step | Title | Days | Status |
|---|---|---|---|
| 1 | Monorepo scaffold: client, server, root scripts | 4, 21, 24 | Done |
| 2 | Database: Prisma schema, migration & seed | Backend | Not started |
| 3 | API foundations: validation, errors, CORS, Swagger, dev helpers | Backend · 22 | Not started |
| 4 | Authentication & roles | Backend · 22 | Not started |
| 5 | Tickets API | Backend · 22 | Not started |
| 6 | Customers, agents & comments API | Backend · 22 | Not started |
| 7 | Explore the API: Swagger & REST Client | **22**, 3 | Not started |
| 8 | Client types, constants & pure utilities | 1, 2, 4, 5, 6, 7 | Not started |
| 9 | HTTP client: `request<T>()`, `ApiError`, token & 401 | 3, 6, 7, **22, 23** | Not started |
| 10 | Service layer & data transformation | 4, **23, 24** | Not started |
| 11 | App shell, routing & shared components | 8, 9, 10, 19, 20, 21 | Not started |
| 12 | Login, auth state & protected routes | 3, 6, 8, 11, 13, 14, 16, 19, 20, **22**, 29 | Not started |
| 13 | Ticket list & dashboard: every async state | 2, 10, 11, 12, 13, 15, 17, 18, **25** | Not started |
| 14 | Filters, search & pagination in the URL | 7, 13, 15, 16, 17, 18, 20, **22** | Not started |
| 15 | Ticket detail with nested routes | 3, 15, 19, 20, **22, 25** | Not started |
| 16 | Create ticket (POST) | 8, 11, 13, 14, 20, **24, 25** | Not started |
| 17 | Validation: client and server, field and form errors | 6, 7, 15, **26** | Not started |
| 18 | Edit (PUT), quick change (PATCH) & admin-only delete | 1, 12, **22, 24, 25** | Not started |
| 19 | Comments & the submission flow | 6, **27** | Not started |
| 20 | Customers & async validation ✅ *Module 5 milestone* | 16, 17, **27** | Not started |
| 21 | State ownership refactor | **28** | Not started |
| 22 | Context: auth review, theme, toasts | **29** | Not started |
| 23 | Hand-made cache, stale data & optimistic update | 17, **30** | Not started |
| 24 | TanStack Query refactor ✅ *Module 6 milestone* | **30, 31** | Not started |
| 25 | Zustand awareness, state decisions & README | **31** | Not started |

---

## Phase A — Backend with NestJS

## Step 1 — Monorepo scaffold: client, server, root scripts

**Days:** 4 (npm, dependencies vs devDependencies) · 21 (project organization) · 24 (environment configuration)

**Goal:** an empty React app and an empty Nest API in one repo, both started with one command.

**Do:**
1. The root already contains `CLAUDE.md`, `docs/` and `.claude/`. Run `git init` if it isn't a repo yet, and add a root `.gitignore` (`node_modules`, `dist`, `.env`, `*.db`, `*.db-journal`, `coverage`).
2. **Server:** `npx @nestjs/cli new server --package-manager npm --skip-git`. Remove the sample `AppController` and `AppService`, leaving an empty `AppModule`. Set the port from `PORT` (default 3000).
3. **Client:** `npm create vite@latest client -- --template react-ts` (if the CLI asks to install or start now, answer **No**), then `npm --prefix client install` and `npm --prefix client install react-router`. Replace the Vite demo with a heading "HelpDesk Lite" and the API URL from env; delete the unused demo assets and CSS.
4. **Env files:**
   - `client/.env` and `client/.env.example`: `VITE_API_URL=http://localhost:3000/api`
   - `client/src/config/env.ts` reads `import.meta.env.VITE_API_URL`, throws a clear error if it's missing, and exports `env.apiUrl`; type it in `vite-env.d.ts`
   - `server/.env.example` with every key from `docs/PROJECT.md` §2 and placeholder values (`JWT_SECRET=change-me-to-a-long-random-string`); `server/.env` with real local values (generate a random 64-character `JWT_SECRET`)
5. **Root `package.json`** (private, no dependencies except `concurrently` as a devDependency), with scripts:
   - `setup`: installs both apps
   - `dev`: runs `dev:server` and `dev:client` together with `concurrently`, using labelled, coloured output
   - `dev:server`: `npm --prefix server run start:dev` · `dev:client`: `npm --prefix client run dev`
6. Create the empty folder structure only where this step adds files; don't create placeholder files.

**Manual checks:** `npm run dev` in the root starts both · `http://localhost:5173` shows the heading and the API URL · `http://localhost:3000` responds (a 404 is fine; there are no routes yet).

**Commit:** `chore: scaffold client (Vite React TS) and server (NestJS) monorepo`

**Review questions:**
1. Why does each app have its own `package.json` and `node_modules`, and what does the root one do?
2. Why does the client's variable have to start with `VITE_`, and why must `JWT_SECRET` never be in the client?
3. Why commit the `.env.example` files but not `.env`?

---

## Step 2 — Database: Prisma schema, migration & seed

**Days:** Backend (supports Day 24 data and Day 22 relations)

**Do:**
1. In `server/`: `npm install @prisma/client@6` and `npm install -D prisma@6 tsx`, then `npx prisma init --datasource-provider sqlite`. Set `DATABASE_URL="file:./dev.db"` in `server/.env` and `.env.example`.
2. Write `prisma/schema.prisma` exactly as in `docs/PROJECT.md` §4. Use Prisma `enum`s for `Role`, `TicketStatus`, `TicketPriority` and `TicketCategory`; if the installed Prisma 6 version rejects enums on SQLite, use `String` fields instead and note it in the summary.
3. `npx prisma migrate dev --name init`.
4. `prisma/seed.ts` (run with `tsx`, configured under `"prisma": { "seed": … }` in `server/package.json`). It clears the tables in a safe order, then creates:
   - the 3 agents from `docs/PROJECT.md` §3, with passwords hashed with `bcryptjs` (install `bcryptjs` and `@types/bcryptjs`)
   - 6 customers
   - **24 tickets** across every status, priority and category (some unassigned, some with a past `dueDate`, some with none, and `createdAt` spread over the last 30 days)
   - 20 comments across 8 tickets (some `internal`)
5. `PrismaModule` (global) and `PrismaService` (extends `PrismaClient`, connects in `onModuleInit`), following the NestJS Prisma recipe.
6. Scripts in `server/package.json`: `db:migrate`, `db:seed`, `db:reset` (`prisma migrate reset --force`, which re-runs the seed), `db:studio`. Add `db:reset` to the root `package.json` too.

**Manual checks:** `npm --prefix server run db:studio` opens Prisma Studio; browse the tables and check the passwords are hashes, not plain text · `npm run db:reset` rebuilds everything.

**Commit:** `feat(server): add Prisma schema, migration and seed data`

**Review questions:**
1. What does a migration file contain, and why do we commit migrations but not `dev.db`?
2. Why store `passwordHash` instead of the password, and why does each seeded hash look different even though the passwords are the same?
3. What does `@relation` (a foreign key) guarantee that a plain `customerId` number field wouldn't?

---

## Step 3 — API foundations: validation, errors, CORS, Swagger, dev helpers

**Days:** Backend · 22 (status codes, headers, request body)

**Do:**
1. `npm install @nestjs/config @nestjs/swagger class-validator class-transformer` in `server/`. Load `ConfigModule.forRoot({ isGlobal: true })` and validate that the required env keys exist at startup.
2. In `main.ts`:
   - `app.setGlobalPrefix('api')`
   - **CORS** for `CLIENT_ORIGIN` only, allowing the `Authorization`, `Content-Type` and `X-Simulate-Error` headers
   - a global `ValidationPipe` with `whitelist: true`, `forbidNonWhitelisted: true` and `transform: true`, plus an `exceptionFactory` that turns validation errors into `{ statusCode: 400, message: 'Validation failed', fieldErrors: { [field]: firstMessage } }`
   - **Swagger** at `/api/docs` with `addBearerAuth()`
3. `common/filters/`:
   - an `HttpExceptionFilter` that makes **every** error use the shape from `docs/PROJECT.md` §5 (`statusCode`, `message`, optional `fieldErrors`)
   - a `PrismaExceptionFilter`: `P2002` (unique constraint) → **409** with a `fieldErrors` entry for the field; `P2025` (record not found) → **404**
   - unknown errors → 500 `"Internal server error"`, logged on the server without leaking details to the client
4. `common/middleware/` (registered only when `NODE_ENV !== 'production'`):
   - `DevDelayMiddleware` waits `DEV_DELAY_MS`
   - `SimulateErrorMiddleware` responds 500 `{ message: 'Simulated server error' }` when the header `X-Simulate-Error: true` is present
5. `HealthModule`: `GET /api/health` → `{ status: 'ok', time }`.
6. `common/dto/pagination-query.dto.ts` (`page` ≥ 1, default 1; `pageSize` 1–50, default 10) and `common/types/paginated.ts` (`Paginated<T>`).

**Manual checks:** `http://localhost:3000/api/health` returns ok after about 600 ms · `http://localhost:3000/api/docs` opens Swagger · `curl -i -H "X-Simulate-Error: true" http://localhost:3000/api/health` → 500 with the standard error shape · `/api/nope` → 404 with the same shape.

**Commit:** `feat(server): add API foundations - validation, error shape, CORS, Swagger, dev helpers`

**Review questions:**
1. What does `whitelist` + `forbidNonWhitelisted` do if the client sends an extra field?
2. Why does every error share one shape, and how will that help the React side?
3. Why does CORS exist, and why do we allow only `CLIENT_ORIGIN` instead of every origin?

---

## Step 4 — Authentication & roles

**Days:** Backend · 22 (the `Authorization` header, 401 vs 403)

**Do:**
1. `npm install @nestjs/jwt` in `server/`. `AuthModule` registers `JwtModule` with the secret and expiry from config.
2. DTOs: `LoginDto` (`email` is an email; `password` is required) and `RegisterDto` (`name` 2–60 characters, `email`, `password` at least 8 characters with at least one letter and one number).
3. `AuthService`:
   - `register`: hash with `bcryptjs`, create the agent with role `agent` (a duplicate email gives 409 through the Prisma filter), and return `{ accessToken, user }`
   - `login`: find the agent by email and compare the password; on **any** failure throw `UnauthorizedException('Invalid email or password')` (same message whether the email or the password was wrong); return `{ accessToken, user }`
   - The JWT payload is `{ sub: agent.id, email, role }`. The returned `user` **never** includes `passwordHash` (use a `toPublicAgent()` mapper).
4. Guards and decorators:
   - `JwtAuthGuard`, registered **globally** with `APP_GUARD`: reads `Authorization: Bearer <token>`, verifies it, and attaches the payload to `request.user`; a missing, invalid or expired token gives **401**
   - `@Public()`: a decorator that skips the guard (use it on login, register and health)
   - `@Roles('admin')` and a global `RolesGuard` that gives **403** when the role doesn't match
   - `@CurrentUser()`: a param decorator that returns `request.user`
5. `AuthController`: `POST /auth/register` (201), `POST /auth/login` (200, using `@HttpCode(200)`), `GET /auth/me` (returns the fresh agent from the database).
6. Swagger: mark the protected controllers with `@ApiBearerAuth()`.
7. Write `docs/AUTH-NOTES.md` (server half): the login flow as numbered steps, what's inside a JWT (decode the admin's token's payload locally with a one-line `node -e` command using `Buffer.from(…, 'base64url')`, show the result, and explain that a JWT is **signed, not encrypted**), and 401 vs 403 with examples from this API.

**Manual checks:** in Swagger, `POST /auth/login` with the admin account → copy `accessToken` → **Authorize** → `GET /auth/me` works · without authorizing → 401 · a wrong password → 401 "Invalid email or password" · registering the same email twice → 409.

**Commit:** `feat(server): add JWT authentication, global guard and roles`

**Review questions:**
1. Why does login give the same error for a wrong email and a wrong password?
2. A JWT is readable by anyone who has it. Why is that OK, and what must never go in its payload?
3. What's the difference between the 401 and the 403 this API returns? Give one request that causes each.

---

## Step 5 — Tickets API

**Days:** Backend · 22 (methods, query params, route params, status codes)

**Do:**
1. DTOs:
   - `TicketQueryDto` extends the pagination DTO with optional `status`, `priority`, `category` (validated against the enums), `agentId` and `customerId` (numbers, transformed from strings), `q` (at most 100 characters), and `sort` (`'newest' | 'oldest' | 'dueDate' | 'updated'`, default `newest`)
   - `CreateTicketDto`: `subject` 5–120 characters, `description` at least 20, `priority`, `category`, `customerId`, optional `agentId` (nullable), optional `dueDate` (an ISO date string that isn't in the past). Add a custom validator: `urgent` priority requires an `agentId`.
   - `ReplaceTicketDto` (PUT: every editable field **required**, including `status`)
   - `PatchTicketDto` (PATCH: `PartialType` of the replace DTO)
2. `TicketsService`:
   - `findMany(query)`: builds a Prisma `where` (with `q` matching the subject **or** description) and an `orderBy`; returns `Paginated<TicketWithRelations>` using `prisma.$transaction([findMany, count])`; includes `agent` (`id`, `name` only) and `customer` (`id`, `name`)
   - `findOne(id)`: includes the customer and agent; throws `NotFoundException` when missing
   - `create`, `replace`, `patch`, `remove`: check the referenced customer and agent exist (a missing one gives 400 with a `fieldErrors` entry)
   - `stats()`: counts by status and priority (Prisma `groupBy`), the overdue count, and the unassigned count
3. `TicketsController`, using `ParseIntPipe` for `:id` (a non-numeric id gives 400):
   - `GET /tickets`, `GET /tickets/stats` (declared **before** `:id`), `GET /tickets/:id`
   - `POST /tickets` (201), `PUT /tickets/:id`, `PATCH /tickets/:id`
   - `DELETE /tickets/:id` with `@Roles('admin')` and `@HttpCode(204)`
4. Swagger decorators on every route (`@ApiOkResponse`, `@ApiCreatedResponse`, `@ApiNotFoundResponse`, `@ApiQuery` for the filters…), so the docs page shows the response codes.

**Manual checks** (in Swagger, signed in): filter `status=open&priority=high&page=1&pageSize=5` → check `total` · `GET /tickets/9999` → 404 · `GET /tickets/abc` → 400 · `POST` with a 3-letter subject → 400 with `fieldErrors.subject` · urgent with no agent → 400 · sign in as **Ravi (agent)** and `DELETE` → 403; as **admin** → 204.

**Commit:** `feat(server): add tickets module with filters, pagination and CRUD`

**Review questions:**
1. Why must `GET /tickets/stats` be declared before `GET /tickets/:id`?
2. Why does PUT require every field while PATCH accepts any subset?
3. What does `$transaction([findMany, count])` give the client that `findMany` alone doesn't?

---

## Step 6 — Customers, agents & comments API

**Days:** Backend · 22 (nested routes, 409 Conflict)

**Do:**
1. **Agents:** `GET /agents` returns public agents only (no `passwordHash`), sorted by name.
2. **Customers:**
   - `GET /customers` with a `ticketCount` for each (Prisma `_count`), sorted by name
   - `GET /customers/:id`
   - `GET /customers/email-availability?email=` → `{ available: boolean }` (validate the email; case-insensitive check by storing emails lower-cased)
   - `POST /customers` (`name` 2–80 characters, `email`, optional `company`), with a duplicate email giving **409** and `fieldErrors.email`
3. **Comments**, nested under tickets in a `CommentsController` at `tickets/:ticketId/comments`:
   - `GET` (oldest first, including the author `id` and `name`) gives 404 if the ticket doesn't exist
   - `POST` (`body` 1–1000 characters, `internal` boolean): the author **comes from `@CurrentUser()`**, never from the request body, and the response is 201 with the created comment including its author
4. Swagger decorators on every route.
5. Add a short "Endpoints & status codes" section to `docs/AUTH-NOTES.md` listing which routes are public, which need sign-in, and which are admin-only.

**Manual checks:** `GET /customers/email-availability?email=` with a seeded customer's email → `false` · `POST /customers` with that email → 409 · post a comment as Meera → its author is Meera, even if you add `"authorId": 1` to the body (that should give 400, because the field isn't allowed).

**Commit:** `feat(server): add customers, agents and nested comments endpoints`

**Review questions:**
1. Why does the comment's author come from the token instead of the request body?
2. Why do we need **both** the availability endpoint and the 409 on POST?
3. What does `GET /tickets/7/comments` tell you that `GET /comments?ticketId=7` doesn't?

---

## Phase B — Explore the API

## Step 7 — Explore the API: Swagger & REST Client

**Days:** **22 (all sub-points)** · 3 (asynchronous request/response)

**Goal:** understand exactly what the API expects and returns before writing any React code for it.

**Do:**
1. Create `requests.http` in the root (for the VS Code **REST Client** extension):
   - variables: `@api = http://localhost:3000/api`
   - a **named login request** (`# @name login`), followed by `@token = {{login.response.body.accessToken}}`
   - one clearly titled request (`### …`) for each of: health · login with a wrong password (401) · `me` without a token (401) · `me` with the token · the ticket list with **query params** (status, priority, q, sort, page, pageSize) · `GET /tickets/stats` · a ticket by **route param** · `/tickets/9999` (404) · `/tickets/abc` (400) · the **nested** comments route · `POST` a valid ticket with a JSON **body** (201) · `POST` an invalid one (400 `fieldErrors`) · **PUT** it · **PATCH** only `status` · `DELETE` as an agent (403; add a second named login for Ravi) · `DELETE` as admin (204) · `X-Simulate-Error: true` (500) · a customer with a duplicate email (409)
2. Write `docs/API-NOTES.md`. Before writing it, **run every request** (with `curl -i` against the running server) and record what actually came back, not what you expect:
   - a table: request → method → **status code** → what the body looked like → notes
   - which part of a request carries what: **path** (route params), **query string**, **headers** (`Authorization`, `Content-Type`, `X-Simulate-Error`), **body**
   - "PUT vs PATCH", using a real result
   - "What each status code means to the UI": what the React app should do for 200, 201, 204, 400, 401, 403, 404, 409 and 500
3. Run `npm run db:reset` afterwards, so the test data doesn't stay in the database.

**Manual checks:** click **Send Request** above each request in `requests.http` and compare with `API-NOTES.md` · in Swagger, find the response codes documented for `DELETE /tickets/{id}` · open DevTools → Network on `http://localhost:3000/api/health` and find the response headers.

**Commit:** `docs: explore the API with Swagger and REST Client and record findings`

**Review questions:**
1. You send `PUT /tickets/3` with only `{ "status": "closed" }`. What happens, and why would PATCH be different?
2. What should the React app do differently for a 401 and a 403?
3. Where do the total and the page count come from in the list response?

---

## Phase C — Client foundation, HTTP layer & auth

## Step 8 — Client types, constants & pure utilities

**Days:** 1 (scope, destructuring, spread/rest, operators, conditionals, primitive vs reference) · 2 (callbacks, HOFs, map/filter/find/reduce, `?.`, `??`) · 4 (modules) · 5 (interfaces, type aliases, optional properties) · 6 (unions, intersections) · 7 (generics)

**Do:**
1. Client types **matching the API responses you recorded in Step 7** (`docs/API-NOTES.md`), not the Prisma schema:
   - `features/tickets/types.ts`: `TicketStatus`, `TicketPriority` and `TicketCategory` unions; `Ticket` (dates as ISO `string`s; `agentId: number | null`; `dueDate: string | null`); `TicketWithRelations = Ticket & { customer: CustomerSummary; agent: AgentSummary | null }`; `TicketFormValues`; `TicketFilters`; `TicketSort`; `TicketStats`
   - `features/auth/types.ts`: `Role`, `AuthUser`, `LoginRequest`, `LoginResponse`
   - `customers`, `agents` and `comments` types
   - `api/types.ts`: generic `Paginated<T>` and `ApiErrorBody`
2. `config/constants.ts`: the status, priority, category and sort options as `readonly` arrays (`as const`), labels as `Record<…, string>`, and `PAGE_SIZE = 8`.
3. `shared/utils/array.ts`: `groupBy<T, K extends PropertyKey>`, `sortBy<T>` (returns a **new** array), `findById<T extends { id: number }>`.
4. `shared/utils/format.ts`: `formatDate`, `formatRelative` ("3 days ago"), `pluralize`.
5. `features/tickets/utils/ticketUtils.ts`: `countByStatus` (reduce, every status starting at 0) · `isOverdue(ticket, now)` · `priorityRank` (switch) · `makeTicketFilter({ status, priority, q })` (a HOF that returns a predicate) · `getAgentName` (`?.` and `??`) · `withStatus(ticket, status)` (returns a copy using spread).
6. `features/tickets/index.ts`: the feature's public exports (the module boundary).
7. A temporary, clearly labelled "Utils check" in `App.tsx` that runs these on a few sample tickets in `features/tickets/utils/sampleTickets.ts` (copied from a real API response). Step 11 removes it.

**Manual checks:** the numbers on the page match the sample data when you count by hand.

**Commit:** `feat(client): add API types, constants and pure utilities`

**Review questions:**
1. Why are the client types based on the API responses and not copied from `schema.prisma`?
2. Why does `withStatus` return a new object instead of setting `ticket.status`?
3. What does `makeTicketFilter` return, and why is that useful with `.filter()`?

---

## Step 9 — HTTP client: `request<T>()`, `ApiError`, token & 401

**Days:** 3 (async/await, try/catch) · 6 (narrowing, unknown) · 7 (generic functions) · **22 (headers: `Authorization`, `Content-Type`)** · **23 (fetch, response handling)**

**Do:**
1. `api/errors.ts`:
   - `class ApiError extends Error` with `status`, `fieldErrors?: Record<string, string>` and `body?: unknown`
   - `isApiError(err: unknown): err is ApiError`
   - `getErrorMessage(err: unknown)`: narrows `ApiError` → `Error` → `string` → a fallback; an AbortError → "Request was cancelled"; 401 → "Please sign in again"; 403 → "You don't have permission to do that"; 404 → "Not found"; 500+ → "The server had a problem"; a network `TypeError` → "Can't reach the server. Is it running?"
2. `config/devFlags.ts`: `getSimulateErrors()` / `setSimulateErrors()` kept in `localStorage` (with try/catch).
3. `api/tokenStorage.ts`: `getToken`, `setToken`, `clearToken`, using `localStorage` key `helpdesk.token`, with try/catch.
4. `api/client.ts`: `request<T>(path, { method, params, body, signal, auth = true })`:
   - builds the URL from `env.apiUrl` + the path + `params` via `URLSearchParams` (skip `undefined` and `''`)
   - sends `Content-Type: application/json` and a `JSON.stringify`d body when there is one
   - adds `Authorization: Bearer <token>` when `auth` is true and there's a token
   - adds `X-Simulate-Error: true` when the dev flag is on
   - **checks `res.ok`** and throws an `ApiError` from the standard error body (`message`, `fieldErrors`)
   - handles **204** (no body)
   - on **401** for an authenticated request: clears the token and calls the registered `onUnauthorized` handler (`setUnauthorizedHandler(fn)`, which the auth context will register in Step 12), then throws
5. A temporary "API check" in `App.tsx`: `GET /health` (public) succeeds, and `GET /tickets` (no token yet) shows "Please sign in again".

**Manual checks:** you see "ok" and the 401 message · stop the server → "Can't reach the server" · the Network tab shows no `Authorization` header (you aren't signed in yet).

**Commit:** `feat(client): add typed fetch client with ApiError, token and 401 handling`

**Review questions:**
1. `fetch` resolves on a 404. What does `request` do next, step by step?
2. Why does the client keep a `setUnauthorizedHandler` hook-in instead of importing React code into `client.ts`?
3. Why is the `catch` parameter `unknown`, and how does `getErrorMessage` narrow it?

---

## Step 10 — Service layer & data transformation

**Days:** 4 (module boundaries) · **23 (API service layer)** · **24 (data transformation, CRUD functions)**

**Do:**
1. `features/auth/api/authApi.ts`: `login`, `register` (both with `auth: false`), `me`.
2. `features/tickets/api/ticketsApi.ts`: `list(filters, signal)` (maps `TicketFilters` to query params, with `pageSize = PAGE_SIZE`) → `Paginated<TicketView>` · `stats()` · `get(id, signal)` · `create(values)` · `replace(id, values)` (PUT) · `patch(id, changes)` (PATCH) · `remove(id)` (DELETE).
3. `features/tickets/api/mappers.ts`: `toTicketView(dto)` returns `TicketView = TicketWithRelations & { isOverdue: boolean; agentName: string; priorityRank: number }`. This is the **data transformation** layer, so components never touch raw DTOs.
4. `customersApi` (`list`, `get`, `checkEmail(email, signal)`, `create`), `agentsApi.list`, and `commentsApi` (`list(ticketId)` and `create(ticketId, values)`, using the nested route).
5. Export the services from each feature's `index.ts`. Keep the temporary check in `App.tsx`, now calling `authApi.login` with the seeded admin account, then `ticketsApi.list({ page: 1 })`, showing `total` and the first ticket's `agentName`. (This is only to prove the layer works; Step 12 replaces it.)

**Manual checks:** the total shows 24 · the Network tab shows the login request, then the tickets request **with** `Authorization: Bearer …` and the full query string.

**Commit:** `feat(client): add API service layer with response mappers`

**Review questions:**
1. Name two benefits of components calling `ticketsApi.list()` instead of `fetch`.
2. What does `toTicketView` add, and why transform here instead of in each component?
3. Why do `login` and `register` pass `auth: false`?

---

## Step 11 — App shell, routing & shared components

**Days:** 8 (typing props, children, reusable component types) · 9 (components, JSX, styles) · 10 (composition) · 19 (routing, nested routes) · 20 (navigation, 404) · 21 (organization)

**Do:**
1. `app/routes.tsx` with `BrowserRouter`, `Routes` and `Route`, matching `docs/PROJECT.md` §6: public `/login` and `/register`, and an `AppLayout` route for the rest. `/tickets/:ticketId` is a **layout route** with an index child and an `edit` child. Add a `*` catch-all to `NotFoundPage`. (Protection is added in Step 12.)
2. `AppLayout`: a header with the app name, `NavLink` navigation (Dashboard, Tickets, Customers, Settings) with active styling, and `<Outlet />`.
3. One **default-exported** placeholder page per route.
4. Shared components with CSS Modules: `Button` (`variant` and `size` unions, extends `ComponentPropsWithoutRef<'button'>`, passes `...rest`) · `Badge` · `Card` (`title?`, `actions?: ReactNode`, `children`) · `PageHeader` · `Spinner` · `EmptyState` · `ErrorState` (`message`, `onRetry?`) · `Field` (label, control as children, hint, error).
5. `StatusBadge` and `PriorityBadge` in `features/tickets/components`.
6. A global stylesheet with CSS variables for colours (for the theme in Step 22). Remove the temporary checks from `App.tsx`.

**Manual checks:** each nav link changes the URL and active style without a full reload · `/nope` → 404 · `/tickets/5` and `/tickets/5/edit` both render inside the ticket layout.

**Commit:** `feat(client): add routing, app layout and shared UI components`

**Review questions:**
1. What does extending `ComponentPropsWithoutRef<'button'>` and spreading `...rest` give `Button`?
2. How does the `/tickets/:ticketId` layout show both the overview and the edit page?
3. What's the difference between `NavLink` and `Link`?

---

## Step 12 — Login, auth state & protected routes

**Days:** 3 (async flow) · 6 (discriminated union) · 8 (typed form events) · 11, 13, 14 (controlled form) · 16 (custom hook) · 19, 20 (protected routes, redirect back) · **22 (Authorization header, 401)** · 29 (Context, introduced here)

**Do:**
1. `features/auth/AuthContext.tsx`:
   - state: `type AuthState = { status: 'checking' } | { status: 'signedOut'; reason?: 'expired' } | { status: 'signedIn'; user: AuthUser }`
   - on start-up: if there's a stored token, call `authApi.me()` to **restore the session** (an invalid token → `signedOut`); otherwise `signedOut`
   - `login(email, password)` stores the token and sets `signedIn`; `register(values)` does the same; `logout()` clears the token and sets `signedOut`
   - registers `setUnauthorizedHandler` so that any 401 from the API sets `signedOut` with `reason: 'expired'`
   - `useAuth()` throws a clear error when used outside the provider
   - add a comment explaining why auth is a good fit for Context (Day 29 is covered properly in Step 22)
2. `RequireAuth` (a layout route around everything except `/login` and `/register`): `checking` → a full-page spinner; `signedOut` → `<Navigate to="/login" replace state={{ from: location }} />`; `signedIn` → `<Outlet />`.
3. `RequireRole({ role, children, fallback? })` for admin-only UI (used in Step 18).
4. `LoginPage`: a controlled email and password form · Submit disabled while signing in · a 401 → "Invalid email or password" under the form · on success, go back to `from` (or `/`) · a signed-in user visiting `/login` is redirected to `/` · shows "Your session expired, please sign in again" when `reason === 'expired'` · a hint box listing the seed accounts (dev only, `import.meta.env.DEV`).
5. `RegisterPage`: name, email and password with simple checks (Step 17 adds full validation); a 409 shows "This email is already registered" under the email field.
6. The header shows the user's name, a role badge and **Sign out**.
7. Add a "Client side" half to `docs/AUTH-NOTES.md`: where the token is kept (`localStorage`) and the trade-offs against in-memory storage and httpOnly cookies (XSS, CSRF, surviving a reload), why the session is restored with `/auth/me`, and what happens on a 401.

**Manual checks:** visiting `/tickets` signed out → `/login` → after signing in you land back on `/tickets` · reload → still signed in (the spinner shows briefly while `/auth/me` runs) · Sign out → back to login, and the Back button can't reach protected pages · in DevTools → Application, edit the stored token to garbage and reload → you're signed out · a wrong password → the error message, and the form keeps the email.

**Commit:** `feat(client): add login, auth context and protected routes`

**Review questions:**
1. Why does `AuthState` have a `checking` state, and what would go wrong without it?
2. Walk through what happens when the token expires while you're on the ticket list.
3. Why is hiding a page in React not enough on its own to protect data?

---

## Phase D — Reading data

## Step 13 — Ticket list & dashboard: every async state

**Days:** 2 (reduce) · 10 (composition) · 11 (state) · 12 (derived values, conditional rendering) · 13 (map, keys) · 15 (useEffect, useMemo) · 17 (cleanup) · 18 (loading/error behaviour) · **25 (loading, success, errors, empty, retry)**

**Do:**
1. `TicketsPage` loads page 1 with `ticketsApi.list` **in a `useEffect` written inline in the page** (Step 14 extracts it into a hook):
   - state as a discriminated union: `loading | error(message) | success(data)`
   - an `AbortController` with **cleanup**, ignoring the AbortError
   - a `reloadKey` counter; `ErrorState onRetry` increments it to **refetch**
2. Render every state: `Spinner` · `ErrorState` with Retry · `EmptyState` when there are no items · otherwise `TicketCard`s keyed by `ticket.id`.
3. `TicketCard`: the subject linking to `/tickets/:id`, badges, `agentName`, `formatRelative(createdAt)`, and an "Overdue" badge.
4. A **derived** summary line, worked out during render ("Showing 8 of 24 · 2 overdue on this page", using `countByStatus` / `isOverdue`).
5. `DashboardPage`: loads `ticketsApi.stats()` with the same three states; shows stat cards by status and priority (built with `useMemo` from the stats), overdue and unassigned counts, and "Welcome, {name}" from `useAuth`.
6. `DevPanel` in the footer (dev only): a "Simulate API errors" checkbox.

**Manual checks:** the spinner shows for about 600 ms, then the content · turn on simulate errors, reload → the error state · turn it off → Retry works · filter the list to show nothing (temporarily pass `q=zzzz` in code, then remove it) → the empty state · leave the page while it's loading → the request shows as cancelled in the Network tab.

**Commit:** `feat(client): ticket list and dashboard with loading, error, empty and retry states`

**Review questions:**
1. Why is one `status` union better than separate `isLoading`, `error` and `data` states?
2. What would happen without the abort cleanup if you left the page mid-request?
3. Why is "2 overdue" worked out during render instead of being kept in `useState`?

---

## Step 14 — Filters, search & pagination in the URL

**Days:** 7 (generic component) · 13 (controlled inputs) · 15 (useMemo) · 16 (custom hooks, useCallback, Rules of Hooks) · 17 (dependency arrays, cleanup) · 18 (common useEffect mistakes) · 20 (query params) · **22 (query params on the API)**

**Do:**
1. Keep the filters in the **URL** with `useSearchParams`, parsed into `TicketFilters` (`status`, `priority`, `category`, `q`, `sort`, `page`) and validated against the constants.
2. `shared/hooks/useDebounce.ts`: a generic hook with `clearTimeout` cleanup.
3. A controlled search input whose **debounced** value goes into `q`, resetting `page` to 1.
4. A generic `Select<T extends string>` shared component, used for status, priority, category and sort.
5. Extract the fetching into `useTickets(filters)` in `features/tickets/hooks/`, returning `{ state, reload }`. Its effect depends on **primitive** values, not the `filters` object; add a comment explaining why.
6. `Pagination` (Previous/Next, "Page 2 of 3"), using the `total` and `pageSize` from the response, and disabled at the edges.
7. A "Clear filters" button with `useCallback`; use `useMemo` only for the parsed filters object, with a comment explaining why.

**Manual checks:** search "printer" → only one request after you stop typing · copy the URL into a new tab → same results · Back and Forward step through filter changes · page 2 → `page=2` in both the browser URL and the API request.

**Commit:** `feat(client): URL-driven filters, debounced search and pagination`

**Review questions:**
1. Name two user-facing benefits of keeping filters in the URL.
2. What infinite-loop bug happens if the effect depends on a `filters` object created on every render?
3. Why must `useTickets` never be called inside an `if`?

---

## Step 15 — Ticket detail with nested routes

**Days:** 3 (Promise.all) · 15 (useRef) · 19 (route params, nested routes) · 20 (404, `navigate(-1)`) · **22 (route params, nested API route)** · **25**

**Do:**
1. `TicketLayout`: `useParams` → parse to a number (an invalid id shows `TicketNotFound` with **no** request) → `ticketsApi.get`. Show the loading state and errors; an `ApiError` with **status 404** shows `TicketNotFound`, not the generic error.
2. The header shows the subject, badges, customer (linking to `/customers/:id`), agent, due date and the created/updated dates · Back (`navigate(-1)`) · Overview and Edit tabs. Pass the ticket to the children with `<Outlet context>` and a typed `useTicketOutlet()`.
3. `TicketOverview` (the index route): the description and the comments, loading `commentsApi.list` and `agentsApi.list` **in parallel with `Promise.all`**; each comment shows its author, its time and an "Internal" badge.
4. `shared/hooks/useDocumentTitle` (an effect whose cleanup restores the previous title); the ticket page sets the title to its subject.

**Manual checks:** `/tickets/3` loads its overview and comments · `/tickets/9999` → TicketNotFound · `/tickets/abc` → TicketNotFound, with no request in the Network tab · the comments and agents requests run in parallel · the tab title changes, then goes back when you leave.

**Commit:** `feat(client): ticket detail layout with nested routes and comments`

**Review questions:**
1. How does the page tell "this ticket doesn't exist" apart from "the server is down"?
2. Why validate the id on the client when the server's `ParseIntPipe` would reject it anyway?
3. What's the advantage of `Promise.all` here over two `await`s one after another?

---

## Phase E — CRUD & forms

## Step 16 — Create ticket (POST)

**Days:** 8 (typed event handlers) · 11 (state updates) · 13 (controlled inputs) · 14 (form submission, form state, input events) · 20 (navigate after save) · **24 (Create)** · **25 (disabled actions, success state)**

**Do:**
1. `TicketForm`: a reusable controlled form taking `initialValues`, `onSubmit(values) → Promise<void>` and `submitLabel`. It holds one `values` object in state and uses a single generic `handleChange` for inputs, textareas and selects. Fields: subject, description, priority, category, customer (a select loaded from `customersApi.list`), agent (with an "Unassigned" option; defaults to the signed-in agent) and an optional due date.
2. `NewTicketPage`: calls `ticketsApi.create`; while saving, the button reads "Saving…" and is **disabled**; on success, navigate to `/tickets/:newId` with router state `{ created: true }`, and the detail page shows a one-time "Ticket created" message. On failure, show the message above the form (Step 17 makes this better).
3. A "New ticket" button in the `TicketsPage` header.

**Manual checks:** create a ticket → you land on its page with the message · reload → the message is gone · double-clicking Save creates only one ticket · with simulated errors, the error shows and your values stay.

**Commit:** `feat(client): create ticket form with POST and redirect`

**Review questions:**
1. How does one `handleChange` update the right field for every input?
2. Why disable the submit button during the request?
3. Why must a failed submit keep the user's values?

---

## Step 17 — Validation: client and server, field and form errors

**Days:** 6 (function types) · 7 (`FieldErrors<T>`) · 15 (useRef to focus) · **26 (form state, client-side validation, field errors, form errors)**

**Do:**
1. `shared/utils/validation.ts`: `FieldErrors<T> = Partial<Record<keyof T, string>>` and `Validator<T> = (values: T) => FieldErrors<T>`.
2. `features/tickets/utils/validateTicket.ts`, mirroring the server's rules from Step 5: subject 5–120 characters · description at least 20 · customer required · due date not in the past · `urgent` requires an agent.
3. In `TicketForm`: a `touched` state; errors show after **blur** or after a submit attempt · an invalid submit marks every field touched and **focuses the first invalid field** (refs) · `aria-invalid` and `aria-describedby` · a **form-level** error banner.
4. **Server errors:** if `onSubmit` throws an `ApiError` with `fieldErrors` (a 400 from Nest), merge them into the field errors; anything else goes in the banner. Add a dev-only "Skip client validation" checkbox in `DevPanel` so you can see the server's 400 messages.
5. Apply the same pattern to `RegisterPage`, mirroring the `RegisterDto` rules.

**Manual checks:** blur an empty subject → its error shows · submit the empty form → every error shows and the cursor jumps to Subject · urgent with no agent → an error on Agent · turn on "Skip client validation" and submit → the **server's** messages appear under the fields · with simulated errors, the banner shows.

**Commit:** `feat(client): client and server validation with field and form errors`

**Review questions:**
1. What's the difference between a field error and a form error? Give one example of each from this form.
2. Why validate on both the client and the server?
3. What happens to a `fieldErrors` key from the server that matches no field on the form?

---

## Step 18 — Edit (PUT), quick change (PATCH) & admin-only delete

**Days:** 1 (primitive vs reference, spread) · 12 (conditional rendering by role) · **22 (403)** · **24 (Update and Delete)** · **25 (disabled actions during requests)**

**Do:**
1. `EditTicketPage`: reuses `TicketForm` (including validation) with the outlet ticket; saves with `ticketsApi.replace` (PUT, the full object); updates the layout's ticket through the outlet context; and navigates to the overview with a success message.
2. **Quick change** in the `TicketLayout` header: status and agent selects that call `ticketsApi.patch` with only the changed field; disabled while saving; on failure, an inline error and the **previous value put back** (copied before the request).
3. `ConfirmButton` (shared): click once → "Click again to delete" → resets after 3 s (with timer cleanup).
4. **Delete**, wrapped in `RequireRole role="admin"` so agents don't see it; calls `ticketsApi.remove` (204); disabled while deleting; then navigates to `/tickets` with a "Ticket deleted" message. Also handle a **403** with "Only admins can delete tickets" (to test it, temporarily remove the `RequireRole` wrapper, try as Ravi, then put it back).
5. Add "Which method does each UI action use, and why" to `docs/API-NOTES.md`.

**Manual checks:** edit as Ravi → saved · quick status change → one PATCH with only `status` in the body · with simulated errors, the select goes back · Ravi doesn't see Delete; the admin does, it needs two clicks, and the ticket is gone.

**Commit:** `feat(client): edit with PUT, quick PATCH and admin-only delete`

**Review questions:**
1. Why does Edit use PUT but the quick status change use PATCH?
2. Hiding Delete from agents is a UX choice. What actually stops an agent from deleting?
3. How is the previous status put back when the PATCH fails?

---

## Step 19 — Comments & the submission flow

**Days:** 6 (discriminated unions) · **27 (submission flow)**

**Do:**
1. `CommentForm`: a textarea and an "Internal note" checkbox; validated (required, at most 1000 characters, with a live character counter derived from the value).
2. An explicit `SubmitState = idle | submitting | success | error(message)`:
   - **idle** → **submitting** (button disabled, textarea read-only) → **success** (clear the form, "Comment added", back to idle after 2 s, with cleanup) or **error** (keep the text, show the message, Retry)
   - Ctrl/Cmd+Enter submits; double submits are impossible
3. Add the created comment from the **server response** (which includes the author from the token) to the list, without refetching everything.

**Manual checks:** add a comment as Meera → it appears with Meera as the author · with simulated errors, the text stays · Ctrl+Enter works · no double submits.

**Commit:** `feat(client): comments with explicit submission flow states`

**Review questions:**
1. List the four submission states and what the user sees in each.
2. Why use the server's response instead of building the comment object in the client?
3. What happens to the "back to idle" timer if you leave within 2 seconds?

---

## Step 20 — Customers & async validation ✅ Module 5 milestone

**Days:** 16 (custom hooks) · 17 (cleanup, dependency arrays) · **27 (basic async validation)**

**Do:**
1. `CustomersPage`: a list with `ticketCount` and all the async states.
2. `CustomerPage` (`/customers/:customerId`): customer details and their tickets (`ticketsApi.list({ customerId })`), reusing `TicketCard`.
3. `AddCustomerForm`: name, email and company (optional), with client validation.
4. **Async validation:** `useEmailAvailability(email)`:
   - does nothing for an empty or invalid email
   - waits 400 ms (debounce), then calls `customersApi.checkEmail` with an `AbortController`
   - aborts the previous check when the email changes (cleanup)
   - returns `'idle' | 'checking' | 'available' | 'taken' | 'error'`
   - the UI shows "Checking…", "✓ Available" or "This email is already used"; submit is blocked while checking or taken
5. A **409** from `POST /customers` (someone took the email in the meantime) shows under the email field.
6. After creating, add the customer to the list and reset the form. Update the Status table and tick the Module 5 milestone.

**Manual checks:** a seeded customer's email → "already used" · type quickly → earlier checks are cancelled in the Network tab · create a customer → they appear in the list · a customer's page shows their tickets.

**Commit:** `feat(client): customers with async email availability check`

**Review questions:**
1. Why debounce **and** abort? What does each prevent on its own?
2. The check said "Available", yet POST returned 409. How is that possible, and why is the 409 the real protection?
3. Which bug appears if the check's effect leaves out `email` from its dependencies?

---

## Phase F — Client state

## Step 21 — State ownership refactor

**Days:** **28 (local, derived, lifted, shared state, ownership, avoiding duplicated state)**

**Do:**
1. Write `docs/STATE-MAP.md`: a table of **every** piece of client state so far, with its **kind** (local UI / form / URL / auth / server data / derived), its **owner**, **who reads it** and **why it lives there**, based on the current code.
2. Remove duplicated or derived state you find, and record each fix under "Duplicates removed" (or state that there were none and where you checked).
3. **Lifting state:** bulk selection on the ticket list:
   - `TicketCard` gets a checkbox (`selected`, `onToggle`)
   - a sibling `BulkActionsBar` shows "3 selected", a status select and Apply
   - the selection (`Set<number>` of ids, not ticket objects) is **lifted** to `TicketsPage`
   - Apply PATCHes each selected ticket with `Promise.allSettled` and reports "3 updated, 1 failed"; then it clears the selection and reloads
   - the selection clears when the filters or page change
4. A "Where should this state live?" checklist in `STATE-MAP.md` (local → lift → URL → context → server cache).

**Manual checks:** select 3 → the bar shows 3 · Apply → they update · change the filter → the selection clears · with simulated errors, you see the failed count.

**Commit:** `refactor(client): map state ownership and lift bulk selection`

**Review questions:**
1. Why store selected ids instead of ticket objects?
2. Why does the selection live in `TicketsPage`?
3. Pick one entry from `STATE-MAP.md` and explain why it is **not** in state.

---

## Step 22 — Context: auth review, theme, toasts

**Days:** **29 (Context API, provider/consumer, shared state patterns, when Context is appropriate)**

**Do:**
1. **Review and harden `AuthContext`** from Step 12: memoise the context value (`useMemo`) and the functions (`useCallback`), with a comment explaining which components re-render and why; make sure `useAuth` throws outside the provider.
2. Use auth across the app: an **"Assigned to me"** filter on the list (`?agentId=<me>` in the URL) · "My open tickets" on the Dashboard · the user's profile on Settings.
3. `features/ui/ThemeContext.tsx`: light/dark, toggled in Settings, saved in `localStorage`, applied as `data-theme` on `<html>`.
4. `features/ui/ToastContext.tsx`: `showToast(message, tone)` with toasts that disappear on their own; replace the one-off success messages from Steps 16–20 with toasts.
5. `app/providers.tsx` combines the providers in a sensible order (with a comment on why the order matters).
6. Add a "Why not Context?" section to `STATE-MAP.md`: what was **deliberately kept out** (filters → URL; form values → local; tickets → server state) and why.

**Manual checks:** "Assigned to me" shows only your tickets and survives a reload (it's in the URL) · sign in as another agent → the dashboard numbers change · the theme survives a reload · toasts show for create, edit and delete.

**Commit:** `feat(client): harden auth context and add theme and toast contexts`

**Review questions:**
1. What re-renders when the auth context value changes, and why memoise it?
2. Why are ticket filters not in Context?
3. Why must `ToastProvider` wrap any component that calls `showToast`?

---

## Phase G — Server state

## Step 23 — Hand-made cache, stale data & optimistic update

**Days:** 17 (event listener cleanup) · **30 (server vs client state, fetching, caching, stale data, refetching, mutations, optimistic updates)**

**Goal:** build a tiny version of what TanStack Query does, so you understand it before Step 24.

**Do:**
1. `api/queryCache.ts`: a module-level `Map<string, { data: unknown; fetchedAt: number }>` with `getEntry`, `setEntry`, `invalidate(prefix)`, `clear()` and subscribers.
2. `useCachedQuery<T>(key, fetcher, { staleTime })`: return cached data **immediately**; refetch in the background when it's stale (`isFetching`, showing "Updating…" instead of a spinner); refetch on window **focus** (a listener with cleanup); returns `{ data, error, isLoading, isFetching, refetch }`.
3. Use it for **customers and agents only** (tickets move to TanStack Query in Step 24, for comparison). Agents: `staleTime` 5 minutes. Customers: 30 seconds.
4. **Mutations:** after creating a customer, call `invalidate('customers')`. On **logout**, call `queryCache.clear()` (with a comment on why one user's cached data must not be shown to the next).
5. **Optimistic update** on the quick status change: update the UI at once, send the PATCH, and **roll back** with an error toast on failure. Add a comment block on when optimistic updates are and aren't appropriate.
6. A "Server state vs client state" section in `STATE-MAP.md` that classifies every entry.

**Manual checks:** go back to Customers → it appears instantly, with no spinner · wait 30 s, then refocus the tab → "Updating…" and one refetch · a status change is instant; with simulated errors it snaps back and shows a toast · sign out and in as another user → no stale data from the previous user.

**Commit:** `feat(client): hand-rolled query cache with stale refetch and optimistic status`

**Review questions:**
1. What's the difference between `isLoading` and `isFetching`?
2. Is "stale" data wrong? Explain.
3. Walk through the optimistic status change when the server returns 500.

---

## Step 24 — TanStack Query refactor ✅ Module 6 milestone

**Days:** **30 (caching, refetching, mutations, optimistic updates)** · **31 (TanStack Query fundamentals)**

**Do:**
1. In `client/`: `npm install @tanstack/react-query` and `npm install -D @tanstack/react-query-devtools`. `app/queryClient.ts` (`staleTime` 30 s; `retry` doesn't retry 4xx errors, and retries others once). Add the provider and the Devtools (dev only) to `providers.tsx`.
2. `features/tickets/api/ticketKeys.ts`: a query-key factory (`all`, `lists()`, `list(filters)`, `details()`, `detail(id)`, `comments(id)`, `stats()`).
3. Move the **tickets feature** (list, stats, detail, comments) to TanStack Query:
   - `useTicketsQuery(filters)` with `placeholderData: keepPreviousData`; `useTicketStats()`; `useTicketQuery(id)`; `useTicketComments(id)`
   - mutations: `useCreateTicket`, `useReplaceTicket`, `usePatchTicket`, `useDeleteTicket`, `useAddComment`, each invalidating the right keys
   - move the optimistic status change into `usePatchTicket` (`onMutate` / `onError` / `onSettled`); bulk change uses it too
   - on logout, call `queryClient.clear()`
4. **Delete** the replaced code (`useTickets`, the manual reload and outlet `setTicket` plumbing). Customers and agents **stay** on the Step 23 cache, for comparison.
5. `docs/STATE-DECISIONS.md`: "Hand-made cache vs TanStack Query", covering what each handles, with examples. Update the Status table and tick the Module 6 milestone.

**Manual checks:** the Devtools show the keys and their fresh/stale state · edit a ticket → the list, the detail and the dashboard all update · page 1 → 2 → 1 comes from the cache · the optimistic rollback still works · sign out and in as another user → nothing from the previous user is shown.

**Commit:** `refactor(client): move tickets feature to TanStack Query`

**Review questions:**
1. Why use a key factory instead of writing `['tickets', …]` by hand?
2. After `useReplaceTicket` succeeds, which keys are invalidated and why?
3. Why shouldn't the query client retry a 401 or a 404?

---

## Step 25 — Zustand awareness, state decisions & README

**Days:** **31 (basic Redux/Zustand awareness, choosing between local state, Context and a library)**

**Do:**
1. In `client/`: `npm install zustand`. `stores/uiStore.ts` with `persist`:
   - `compactView` and its toggle (used by `TicketCard`, toggled in Settings)
   - `recentlyViewed: number[]` (at most 5, newest first, no duplicates), shown on the Dashboard
   - the dev flags (simulate errors, skip client validation), read by `client.ts` with `useUiStore.getState()`
   - components use **selectors**, with a comment on why
2. Complete `docs/STATE-DECISIONS.md`:
   - every state category in the app → the tool chosen (`useState` / lifted / URL / Context / Zustand / TanStack Query / hand-made cache) → the reason
   - **Context vs Zustand**: why auth and theme stayed in Context while `compactView` went to Zustand
   - **Redux awareness**: a Redux Toolkit `createSlice` version of `uiStore` **as a code block only (not installed)**, what Redux adds, and when a team would choose it
   - a plain-text "Choosing" flowchart
3. **Coverage check:** go through the coverage map in `docs/PROJECT.md` §9 and confirm the file and function for every day in the **current** code; fix the map where it differs, and add "Coverage verified" with the date.
4. Root `README.md`: what the app is, the prerequisites, setup (`npm run setup`, copy the `.env.example` files, `npm run db:reset`, `npm run dev`), the seed accounts, the URLs (app, API, Swagger), features, structure, and links to the docs.

**Manual checks:** compact view survives a reload · open 3 tickets → they appear under "Recently viewed" · the dev flags still work · follow the README on a fresh clone and it works.

**Commit:** `feat(client): zustand UI store, state decision record and README`

**Review questions:**
1. Why can `client.ts` call `useUiStore.getState()` but not `useContext`?
2. Give one reason to put `compactView` in Zustand and one to keep it in Context.
3. In this app, what would Redux add that you don't need yet?
