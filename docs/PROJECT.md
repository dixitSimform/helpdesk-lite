# HelpDesk Lite — project definition

**Practice project for Days 1–31 of the React Foundational tracker**
Main focus: **Module 5, API & Data Integration (Days 22–27)** and **Module 6, State & Server State (Days 28–31)**
Stack: **React + TypeScript** (client) · **NestJS + Prisma + SQLite** (server) · **JWT authentication with roles**

---

## 1. The idea

HelpDesk Lite is an internal **support-ticket tracker**. Support agents **sign in**, log customer problems as tickets, assign them, change their status, discuss them in comments, and see a dashboard of what's open. **Admins** can also delete tickets.

A ticket tracker suits Modules 5 and 6 because a real support tool needs everything those modules teach:

| Real need | Module 5 / 6 topic it forces |
|---|---|
| Tickets are created, edited, re-assigned and deleted | Every HTTP method (GET, POST, PUT, PATCH, DELETE) and full CRUD |
| Lists are filtered by status, priority, search and page | Query parameters on the URL **and** on the API request |
| `/tickets/7`, `/tickets/7/comments` | Route parameters, nested API routes, 404s |
| Only signed-in agents can use it; only admins can delete | The `Authorization` header, 401 vs 403, protected routes |
| Forms with required fields and a unique customer email | Client-side, server-side (400) and async validation (409) |
| The server is slow or down | Loading, error, empty and retry states; disabled buttons |
| "Who am I?" is needed in the header, the comments and the filters | Context (auth), shared state |
| The same ticket shows on the list, the detail page and the dashboard | Server state, caching, stale data, invalidation, optimistic updates, TanStack Query |

## 2. Architecture

```
Browser ── React app (client, :5173)
              │  fetch + Authorization: Bearer <token>
              ▼
           NestJS API (server, :3000/api)
              │  controller → service → Prisma
              ▼
           SQLite database (server/prisma/dev.db)
```

- `npm run dev` in the root starts both apps (with `concurrently`).
- The client reads the API address from `client/.env` (`VITE_API_URL=http://localhost:3000/api`).
- The server reads `server/.env`: `DATABASE_URL`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `CLIENT_ORIGIN` (for CORS), `PORT`, `DEV_DELAY_MS`.
- **Swagger UI** at `http://localhost:3000/api/docs` lists every endpoint, its parameters, body and responses, and lets you send requests with your token (via **Authorize**).

### Development helpers (on only outside production)

| Helper | What it does | Why |
|---|---|---|
| `DEV_DELAY_MS=600` | Every response waits 600 ms | Makes loading states visible |
| Header `X-Simulate-Error: true` | The API responds with **500** | Lets you test error states on demand |

## 3. Authentication & roles

- Agents are the users. Each has an `email`, a hashed password (`bcryptjs`) and a `role`: `'agent' | 'admin'`.
- `POST /api/auth/login` returns `{ accessToken, user }`. The token is a **JWT** that expires after `JWT_EXPIRES_IN` (8 h).
- Every endpoint is protected by a **global guard** except those marked `@Public()` (login, register, health).
- The client sends `Authorization: Bearer <token>` on every request. A **401** (missing, invalid or expired token) signs the user out and sends them to `/login`. A **403** means "signed in but not allowed" (for example, an agent trying to delete).
- The client keeps the token in `localStorage`, so a reload keeps you signed in. On startup it calls `GET /api/auth/me` to check the token is still valid. Step 12 writes down the trade-offs of this choice compared with memory and httpOnly cookies (`docs/AUTH-NOTES.md`).
- **Admin-only:** `DELETE /api/tickets/:id`. Everything else is open to any signed-in agent.

### Seed accounts (local development only)

| Name | Email | Password | Role |
|---|---|---|---|
| Asha Admin | `admin@helpdesk.test` | `Password123!` | admin |
| Ravi Agent | `ravi@helpdesk.test` | `Password123!` | agent |
| Meera Agent | `meera@helpdesk.test` | `Password123!` | agent |

## 4. Data model (Prisma)

```prisma
model Agent {
  id           Int       @id @default(autoincrement())
  name         String
  email        String    @unique
  passwordHash String
  role         Role      @default(agent)      // 'agent' | 'admin'
  tickets      Ticket[]
  comments     Comment[]
  createdAt    DateTime  @default(now())
}

model Customer {
  id        Int      @id @default(autoincrement())
  name      String
  email     String   @unique
  company   String?
  tickets   Ticket[]
  createdAt DateTime @default(now())
}

model Ticket {
  id          Int       @id @default(autoincrement())
  subject     String
  description String
  status      TicketStatus   @default(open)    // open | in_progress | resolved | closed
  priority    TicketPriority @default(medium)  // low | medium | high | urgent
  category    TicketCategory                   // billing | technical | account | other
  customer    Customer  @relation(fields: [customerId], references: [id])
  customerId  Int
  agent       Agent?    @relation(fields: [agentId], references: [id])
  agentId     Int?                              // null = unassigned
  dueDate     DateTime?
  comments    Comment[]
  createdAt   DateTime  @default(now())
  updatedAt   DateTime  @updatedAt
}

model Comment {
  id        Int      @id @default(autoincrement())
  ticket    Ticket   @relation(fields: [ticketId], references: [id], onDelete: Cascade)
  ticketId  Int
  author    Agent    @relation(fields: [authorId], references: [id])
  authorId  Int
  body      String
  internal  Boolean  @default(false)
  createdAt DateTime @default(now())
}
```

The client keeps its own TypeScript types for these shapes in `client/src/features/*/types.ts`. It never imports from the server, just as with a real third-party API.

## 5. API (all under `/api`)

| Method & path | Auth | Purpose | Success | Errors to handle |
|---|---|---|---|---|
| `GET /health` | public | Is the server up? | 200 | — |
| `POST /auth/register` | public | Create an agent account | 201 | 400, 409 (email taken) |
| `POST /auth/login` | public | Get a token | 200 `{ accessToken, user }` | 400, 401 |
| `GET /auth/me` | ✔ | Who am I? | 200 | 401 |
| `GET /tickets?status=&priority=&category=&agentId=&customerId=&q=&sort=&page=&pageSize=` | ✔ | Filtered, sorted, paginated list | 200 `{ items, total, page, pageSize }` | 400 (bad query), 401 |
| `GET /tickets/stats` | ✔ | Counts for the dashboard | 200 | 401 |
| `GET /tickets/:id` | ✔ | One ticket with its customer and agent | 200 | 400 (non-numeric id), 404 |
| `POST /tickets` | ✔ | Create | 201 | 400 `fieldErrors` |
| `PUT /tickets/:id` | ✔ | Replace every editable field | 200 | 400, 404 |
| `PATCH /tickets/:id` | ✔ | Change some fields (status, agent…) | 200 | 400, 404 |
| `DELETE /tickets/:id` | ✔ **admin** | Delete | 204 | 403, 404 |
| `GET /tickets/:id/comments` | ✔ | Nested: the ticket's comments | 200 | 404 |
| `POST /tickets/:id/comments` | ✔ | Add a comment (author = the signed-in agent) | 201 | 400, 404 |
| `GET /customers` | ✔ | List with a ticket count each | 200 | 401 |
| `GET /customers/:id` | ✔ | One customer | 200 | 404 |
| `GET /customers/email-availability?email=` | ✔ | Async validation | 200 `{ available }` | 400 |
| `POST /customers` | ✔ | Create | 201 | 400, 409 (email taken) |
| `GET /agents` | ✔ | For the assignee dropdown | 200 | 401 |

**Every error has the same shape:**

```json
{ "statusCode": 400, "message": "Validation failed", "fieldErrors": { "subject": "Subject must be at least 5 characters" } }
```

`fieldErrors` appears only on validation errors. The client's `ApiError` reads exactly this shape.

## 6. Screens and routes (client)

| Route | Access | Screen |
|---|---|---|
| `/login`, `/register` | public | Sign in / create an account; redirects back to where you were going |
| `/` | signed in | Dashboard: counts by status, overdue, "assigned to me", recently viewed |
| `/tickets` | signed in | List with search, filters, sort and pagination in the URL; bulk status change |
| `/tickets/new` | signed in | Validated create form |
| `/tickets/:ticketId` | signed in | Detail layout: header with quick status/agent change, Delete (admins only), tabs |
| `/tickets/:ticketId` (index) | | → Overview and comments |
| `/tickets/:ticketId/edit` | | → Edit form (PUT) |
| `/customers` | signed in | List, plus an add-customer form with an async email check |
| `/customers/:customerId` | signed in | Customer and their tickets |
| `/settings` | signed in | Profile, theme, compact ticket cards |
| `*` | | 404 |

## 7. Folder structure

```
helpdesk-lite/
├─ CLAUDE.md · README.md · package.json (root scripts) · requests.http
├─ docs/   PROJECT.md · ROADMAP.md · API-NOTES.md · AUTH-NOTES.md · STATE-MAP.md · STATE-DECISIONS.md
├─ server/
│  ├─ .env · .env.example
│  ├─ prisma/  schema.prisma · migrations/ · seed.ts
│  └─ src/
│     ├─ main.ts            # prefix, CORS, ValidationPipe, filters, Swagger
│     ├─ app.module.ts
│     ├─ prisma/            prisma.module.ts · prisma.service.ts
│     ├─ common/            filters/ · middleware/ (dev delay, simulate error) · dto/ · types/
│     ├─ health/
│     ├─ auth/              auth.module/controller/service · guards/ (jwt-auth, roles) · decorators/ (public, roles, current-user) · dto/
│     ├─ agents/ · customers/ · tickets/ · comments/   (module · controller · service · dto/)
└─ client/
   ├─ .env · .env.example
   └─ src/
      ├─ main.tsx
      ├─ app/          App.tsx · routes.tsx · providers.tsx · queryClient.ts
      ├─ api/          client.ts (request<T>, token, 401 handling) · errors.ts (ApiError) · types.ts
      ├─ config/       env.ts · constants.ts
      ├─ features/
      │  ├─ auth/      AuthContext.tsx · RequireAuth.tsx · RequireRole.tsx · api/ · pages/ (Login, Register)
      │  ├─ tickets/   api/ · components/ · hooks/ · pages/ · utils/ · types.ts · index.ts
      │  ├─ comments/  api/ · components/ · types.ts
      │  ├─ customers/ api/ · components/ · hooks/ · pages/ · types.ts
      │  ├─ agents/    api/ · types.ts
      │  ├─ dashboard/ pages/ · components/
      │  └─ ui/        ThemeContext.tsx · ToastContext.tsx
      ├─ shared/       components/ · hooks/ · utils/
      ├─ stores/       uiStore.ts (Zustand, Step 25)
      └─ pages/        NotFoundPage.tsx · SettingsPage.tsx
```

## 8. Build plan at a glance

25 steps in 7 phases. Full specs are in `docs/ROADMAP.md`.

| Phase | Steps | Focus |
|---|---|---|
| A. Backend with NestJS | 1–6 | Monorepo, Prisma + SQLite, API foundations, **auth**, resource modules |
| B. Explore the API | 7 | **Day 22** (Swagger + REST Client) |
| C. Client foundation, HTTP layer & auth | 8–12 | Days 1–10, 19–21, **22–24**, 29 (intro) |
| D. Reading data | 13–15 | Days 11–20, **25** |
| E. CRUD & forms | 16–20 | Days 13–14, **24–27** |
| F. Client state | 21–22 | **Days 28–29** |
| G. Server state | 23–25 | **Days 30–31** |

**Milestones from the tracker:**
- After Step 20: *"Connected to a real API with full CRUD and validation"* (Module 5)
- After Step 24: *"Refactor one feature to use TanStack Query"* (Module 6)

## 9. Coverage map: every tracker item from Day 1 to Day 31

✦ marks Module 5 and 6 items, which are the main focus.

| Day | Topic · sub-points | Step(s) | Where in the code |
|---|---|---|---|
| 1 | Core JS: variables & scope, primitive vs reference, arrays, objects, destructuring, spread/rest, operators, conditionals | 8, 18 | `ticketUtils.ts` (`switch` on status, `isOverdue` compares Dates by milliseconds), `withStatus()` copies a ticket with spread (used by the optimistic update in `usePatchTicket`), `ToastContext.tsx` (new array, never `push`), destructured props and API data |
| 2 | Functions, arrow functions, callbacks, higher-order functions, `map`/`filter`/`find`/`reduce`, `?.`, `??` | 8, 13 | `countByStatus` (reduce), `makeTicketFilter` (HOF), `ticket.agent?.name ?? 'Unassigned'` |
| 3 | Promises, async/await, try/catch, async flow, success/failure | 9, 12, 15 | `request<T>()` in `api/client.ts`, restoring the session with `authApi.me()` in `AuthContext.tsx`, `Promise.all` in `usePatchTicket` (`ticketMutations.ts`), `Promise.allSettled` for the bulk change in `TicketListPage.tsx`, `try/catch` around `localStorage` in `tokenStorage.ts` and `ThemeContext.tsx` |
| 4 | import/export, named vs default, module boundaries, npm | 1, 8, 10 | Workspace scripts, `features/tickets/index.ts`, dependencies vs devDependencies |
| 5 | Type annotations, primitives, arrays, objects, interfaces, type aliases, optional properties | 8 | `client/src/features/*/types.ts` |
| 6 | Union, intersection, function types, narrowing, any vs unknown | 8, 9, 12, 17, 19 | `TicketWithRelations`, the `AuthState` union, `Validator<T>`, `isApiError`, `SubmitState`, `getErrorMessage(err: unknown)` |
| 7 | Generic functions, generic types, reading generic APIs, generic components | 8, 9, 14, 17 | `request<T>`, `groupBy<T, K>`, `Paginated<T>`, `FieldErrors<T>`, `<Select<T extends string>>` |
| 8 | Typing props, state, event handlers, children, API response types, reusable component types | 11, 12, 16 | `ButtonProps extends ComponentPropsWithoutRef<'button'>`, `LoginResponse`, `FormEvent` |
| 9 | React app model, components, JSX, rendering, expressions, markup & styles | 11 | `main.tsx`, `AppLayout`, CSS Modules |
| 10 | Props, passing data, composition, children, reusable interfaces | 11, 13 | `Card`, `PageHeader` `actions` slot, `TicketCard` |
| 11 | State, `useState`, event handlers, state updates | 12, 13, 14, 16 | Login form, functional updaters, filter controls |
| 12 | Derived values, conditional rendering | 13, 18 | `isOverdue`, counts, early returns, admin-only Delete |
| 13 | `map` rendering, keys, controlled inputs | 12, 13, 14, 16 | `ticket.id` as the key, login fields, search box |
| 14 | Form submission, form state, input events | 12, 16 | `LoginPage` and `TicketForm` `onSubmit`, `onChange`, `onBlur` |
| 15 | Complex `useState`, `useEffect`, `useRef`, `useMemo` | 13, 14, 15, 17 | `useEffect` in `useCachedQuery.ts`, `useEmailAvailability.ts` and `TicketLayoutPage.tsx` (records the ticket as recently viewed); `useRef` field refs that focus the first invalid field in `TicketForm.tsx`; `useMemo` for `statusCards` in `DashboardPage.tsx` and `filters` in `TicketListPage.tsx`; lazy initial state in `AuthContext.tsx` |
| 16 | `useCallback`, custom hooks, Rules of Hooks | 12, 14, 20 | `useAuth` (`AuthContext.tsx`, with `useCallback` on `logout`), `useTicketsQuery` (`ticketQueries.ts`), `useCachedQuery`, `useDebounce`, `useEmailAvailability` |
| 17 | Side effects, dependency arrays, cleanup | 13, 14, 20, 23 | `AbortController` in `useEmailAvailability.ts`, `useCustomer.ts` and `useCachedQuery.ts`; `clearTimeout` in `useDebounce.ts` and `ToastItem.tsx`; the window `focus` listener in `useCachedQuery.ts` |
| 18 | Loading/error behaviour, common `useEffect` mistakes | 13, 14 | An answer tagged with the request it belongs to (`settled` in `useEmailAvailability.ts` and `useCustomer.ts`), the effect dependencies in `TicketListPage.tsx`, the object-in-a-key note in `useTicketsQuery` (`ticketQueries.ts`) |
| 19 | Client-side routing, route params, nested routes | 11, 12, 15 | `RequireAuth` layout route, `/tickets/:ticketId` with `<Outlet>` |
| 20 | Navigation, query params, 404 | 11, 12, 14, 15, 16 | Redirect back after login, `useSearchParams`, `NotFoundPage`, `TicketNotFound` |
| 21 | Component organization, feature folders, shared, utils, constants/config, separating UI and logic | 1, 11, all | Client feature folders, mirrored by Nest modules on the server |
| ✦ 22 | HTTP request/response, methods, headers, request body, query params, route params, status codes | 3–6, **7**, 9, 12, 18 | Swagger, `requests.http`, `docs/API-NOTES.md`, `Authorization` header, 200/201/204/400/401/403/404/409/500 |
| ✦ 23 | fetch/HTTP client, API service layer, response handling | **9, 10** | `client/src/api/client.ts`, `authApi`, `ticketsApi`, `customersApi`, `commentsApi`, `agentsApi` |
| ✦ 24 | Data transformation, CRUD integration, environment configuration | 1, **10**, 16, **18** | `toTicketView()` mapper, `.env` on both sides, create/read/update/delete |
| ✦ 25 | Loading, success, API errors, empty states, retry/refetch, disabled actions | **13**, 16, 18 | `Spinner`, `ErrorState onRetry`, `EmptyState`, toasts, `disabled={isSubmitting}` |
| ✦ 26 | Form state, client-side validation, field errors, form errors | **17** | `validateTicket()`, `touched`, server `fieldErrors` merged into the form |
| ✦ 27 | Submission flow, basic async validation | **19, 20** | `SubmitState` union, `useEmailAvailability` (debounced and abortable) + 409 |
| ✦ 28 | Local, derived, lifted, shared state, ownership, no duplicated state | **21** | `docs/STATE-MAP.md`, bulk selection (`selectedIds`) lifted to `TicketListPage.tsx` |
| ✦ 29 | Context API, provider/consumer, shared state patterns, when Context is appropriate | 12, **22** | `AuthContext` (introduced in Step 12, reviewed in Step 22), `ThemeContext`, `ToastContext` |
| ✦ 30 | Server vs client state, fetching, caching, stale data, refetching, mutations, optimistic updates | **23**, 24 | A hand-made `api/queryCache.ts` + `shared/hooks/useCachedQuery.ts` (agents, customers), then TanStack Query for tickets; optimistic status change in `usePatchTicket` (`ticketMutations.ts`) |
| ✦ 31 | Redux/Zustand awareness, TanStack Query fundamentals, choosing an approach | **24, 25** | TanStack Query: `app/queryClient.ts`, `ticketKeys.ts`, `ticketQueries.ts`, `ticketMutations.ts`. Zustand: `stores/uiStore.ts` (`useUiStore`, `selectSkipClientValidation`), read with selectors in `TicketCard`, `SettingsPage`, `DevPanel`, `RecentlyViewed`, and with `getState()` in `api/client.ts` `request()`. Redux awareness and the decisions: `docs/STATE-DECISIONS.md` |

**Coverage verified:** 2026-12-18 (Step 25). Every file and function in the table above was checked against the current code. Corrections made in this pass: Day 3 (`Promise.all` now lives in `usePatchTicket`, bulk change uses `allSettled`), Day 15 and 16 (the hand-written `useTickets` was replaced by `useTicketsQuery`), Day 18, Day 28 (`TicketsPage` is `TicketListPage`), Days 30 and 31. The Settings screen now has the compact-view toggle, and the dev flags moved from `config/devFlags.ts` into `stores/uiStore.ts`.

**Backend concepts (not on the tracker, learnt along the way):** Nest modules, controllers, services and dependency injection · DTOs and validation pipes · exception filters · guards and custom decorators · Prisma schema, migrations and seeding · JWT and password hashing · CORS · Swagger/OpenAPI.

## 10. Getting started

1. Have **Node.js 20 or newer** installed (`node -v`).
2. Create an empty `helpdesk-lite` folder and unzip this kit into it. You should see `CLAUDE.md`, `docs/` and `.claude/` (`.claude` is hidden in Finder and Explorer, but VS Code shows it).
3. Open the folder in VS Code and install the **REST Client** extension (by Huachao Mao) for Step 7. The **Prisma** extension is optional but helps you read the schema.
4. Start Claude Code in the VS Code terminal (`claude`) and run `/step 1`.
5. After each step: run the manual checks, run `/review`, then tick the matching items in your tracker.
