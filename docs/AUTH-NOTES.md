# Auth notes

> Sections 1–4 are the server half (Step 4). Section 5 is the client half (Step 12).

## 1. The login flow

1. The client sends `POST /api/auth/login` with `{ email, password }`.
2. The global `ValidationPipe` checks the body against `LoginDto`. A bad body gets **400** with `fieldErrors`.
3. `AuthService.login` looks up the agent by email.
4. It compares the password with the stored `passwordHash` using `bcrypt.compare`. The password itself is never stored.
5. If the email is unknown **or** the password is wrong, it throws `UnauthorizedException('Invalid email or password')`: **401**, with the same message both times.
6. If both match, it signs a JWT with the payload `{ sub, email, role }`, using `JWT_SECRET`, and an expiry of `JWT_EXPIRES_IN` (8 h).
7. The response is `{ accessToken, user }`. `user` comes from `toPublicAgent()`, so `passwordHash` never leaves the server.
8. On every later request the client sends `Authorization: Bearer <accessToken>`.
9. The global `JwtAuthGuard` verifies the signature and expiry, and puts the payload on `request.user`. Routes marked `@Public()` skip this step.
10. The global `RolesGuard` then checks `@Roles(...)` (if the route has it) against `request.user.role`.

## 2. What is inside a JWT

A JWT is three base64url parts separated by dots: `header.payload.signature`. The payload can be read with no key at all. This decodes the admin's token (log in first and put the token in `$TOKEN`):

```sh
echo "$TOKEN" | cut -d. -f2 | node -e 'console.log(Buffer.from(require("fs").readFileSync(0, "utf8").trim(), "base64url").toString())'
```

Result for `admin@helpdesk.test`:

```json
{"sub":4,"email":"admin@helpdesk.test","role":"admin","iat":1796730578,"exp":1796759378}
```

| Claim | Meaning |
|---|---|
| `sub` | "subject": the agent's id |
| `email`, `role` | our own claims, so the server knows who and what you are without a database call |
| `iat` | issued at (Unix seconds) |
| `exp` | expires at (Unix seconds); 8 hours after `iat` |

**A JWT is signed, not encrypted.** The signature (made with `JWT_SECRET`) proves nobody changed the payload. If someone edits the role to `admin`, the signature no longer matches and the server answers 401. But the signature does **not** hide the payload: anyone who holds the token can read it. That is fine as long as the payload contains nothing secret, so **never put a password, a password hash or any private data in it**. Treat the token itself like a password: whoever has it can act as that agent until it expires.

## 3. 401 vs 403

| | 401 Unauthorized | 403 Forbidden |
|---|---|---|
| Meaning | "I don't know who you are" (no valid token) | "I know who you are, but you may not do this" |
| Raised by | `JwtAuthGuard` (and login) | `RolesGuard` |
| Example | `GET /api/auth/me` with no `Authorization` header, with a garbage token, or with an expired one | An `agent` calling an `@Roles('admin')` route. `DELETE /api/tickets/:id` arrives in Step 5 |
| Also | `POST /api/auth/login` with a wrong email or password | |
| What the client does | Sign out and go to `/login` | Stay signed in and show "not allowed" |

Real responses from this API:

```
GET /api/auth/me                                   → 401 {"statusCode":401,"message":"Missing or invalid token"}
POST /api/auth/login (wrong password)             → 401 {"statusCode":401,"message":"Invalid email or password"}
route with @Roles('admin'), signed in as an agent → 403 {"statusCode":403,"message":"You do not have permission to do this"}
```

## 4. Endpoints & status codes

Every route needs a valid token (`JwtAuthGuard` is global), except the ones marked `@Public()`. Only one route is admin-only.

| Route | Access | Success | Errors |
|---|---|---|---|
| `GET /api/health` | **public** | 200 | 500 (simulated) |
| `POST /api/auth/register` | **public** | 201 | 400, 409 (email taken) |
| `POST /api/auth/login` | **public** | 200 | 400, 401 |
| `GET /api/auth/me` | signed in | 200 | 401 |
| `GET /api/agents` | signed in | 200 | 401 |
| `GET /api/customers` | signed in | 200 | 401 |
| `GET /api/customers/email-availability?email=` | signed in | 200 `{ available }` | 400, 401 |
| `GET /api/customers/:id` | signed in | 200 | 400, 401, 404 |
| `POST /api/customers` | signed in | 201 | 400, 401, 409 (email taken) |
| `GET /api/tickets`, `GET /api/tickets/stats`, `GET /api/tickets/:id` | signed in | 200 | 400, 401, 404 |
| `POST /api/tickets` | signed in | 201 | 400, 401 |
| `PUT /api/tickets/:id`, `PATCH /api/tickets/:id` | signed in | 200 | 400, 401, 404 |
| `DELETE /api/tickets/:id` | **admin only** | 204 | 401, **403** (agent), 404 |
| `GET /api/tickets/:ticketId/comments` | signed in | 200 | 400, 401, 404 (no such ticket) |
| `POST /api/tickets/:ticketId/comments` | signed in | 201 | 400, 401, 404 (no such ticket) |

Two things to remember about the new routes:

- **The comment author comes from the token.** `CommentsController.create` passes `@CurrentUser()`'s `sub` to the service. `CreateCommentDto` has no `authorId`, so a body that includes one is rejected with **400** (`property authorId should not exist`).
- **409 vs 400.** A malformed email is a **400** (the request itself is wrong). A well-formed email that already exists is a **409** (the request is fine, but it clashes with existing data). The customer 409 carries `fieldErrors.email`, like the register 409.

## 5. Client side

### Where the token lives

After login the client keeps `accessToken` in **`localStorage`** (`client/src/api/tokenStorage.ts`, key `helpdesk.token`). `request()` reads it and adds `Authorization: Bearer <token>` to every call that isn't login or register. The signed-in *user* is not stored: it lives in `AuthContext` state and is rebuilt from the token on every page load.

| Where to keep the token | Survives a reload | XSS (injected script) | CSRF (a forged request from another site) |
|---|---|---|---|
| `localStorage` (what we use) | Yes | **Exposed**: any script on the page can read it | Safe: the browser never attaches it by itself, our code does |
| In memory (a JS variable) | **No**: reload = sign in again | Harder to steal (but a script can still make requests while the page is open) | Safe |
| httpOnly cookie | Yes | **Protected**: scripts can't read it | **Exposed**: the browser sends it automatically, so it needs SameSite and/or CSRF tokens |

We use `localStorage` because it's simple and keeps the session across reloads, and the cost is that an XSS bug would leak the token. React escapes what it renders, we never use `dangerouslySetInnerHTML`, and the token expires after 8 hours, which limits the damage. A production app that handles sensitive data would usually choose an httpOnly cookie (set by the server) and add CSRF protection, or keep a short-lived access token in memory with a refresh cookie.

### Why the session is restored with `/auth/me`

On start-up `AuthProvider` finds a token but doesn't know if it is still valid (it may be expired or edited), and it has no user object. It calls `GET /auth/me`: a 200 gives the user and the state becomes `signedIn`, a 401 means the token is bad and the state becomes `signedOut`. Until the answer arrives the state is `checking`, and `RequireAuth` shows a spinner. Without `checking`, a reload would either flash the login page or show protected pages to someone who isn't signed in.

### What happens on a 401

1. `request()` gets a 401 for a call that sent a token. It clears the stored token and calls the handler that `AuthProvider` registered with `setUnauthorizedHandler`.
2. The handler sets the state to `signedOut` with `reason: 'expired'`.
3. `RequireAuth` sees `signedOut` and redirects to `/login`, passing the page the user was on as `from`.
4. `LoginPage` shows "Your session expired, please sign in again". After signing in, the user lands back on `from`.

A 401 from `POST /auth/login` itself does **not** do this (`auth: false`): it just means "wrong password", and the form shows it. A **403** is different: the user stays signed in and the UI shows "not allowed".

### Hiding UI is not security

`RequireAuth` and `RequireRole` only decide what React draws. Anyone can open DevTools, edit the client code or call the API with `curl`. The real checks are on the server (`JwtAuthGuard`, `RolesGuard`), which is why every protected endpoint answers 401 or 403 on its own.
