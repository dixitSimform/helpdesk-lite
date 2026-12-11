# Auth notes

> Server half, written in Step 4. Step 12 adds the client half (where the token is stored, and the trade-offs).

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
