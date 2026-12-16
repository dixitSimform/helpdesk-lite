# API notes

> Written in Step 7. Every row below comes from a request I actually ran with `curl -i` against the running server (a fresh build of Step 6), not from what I expected. The same requests are in `requests.http`; Step 8 builds the client types from this file.
>
> Ticket and customer **ids differ between databases** (SQLite keeps counting after a re-seed), so the ids below are the ones from my run. After `npm run db:reset` the seeded tickets start at id 1.

## 1. What every request is made of

An HTTP request has four places to put information. Each one has a job:

| Part | What it carries | Example from this API |
|---|---|---|
| **Path** (route params) | *Which* resource | `/tickets/24` · `/tickets/24/comments` (the `24` is the `:id` route param) |
| **Query string** | *How to list it*: filters, sort, page. Optional, and it doesn't change which resource it is | `/tickets?status=open&priority=high&q=login&sort=oldest&page=1&pageSize=5` |
| **Headers** | *Metadata about the request* | `Authorization: Bearer <token>` (who I am) · `Content-Type: application/json` (the body is JSON) · `X-Simulate-Error: true` (dev helper: fail on purpose) |
| **Body** | *The data to save*: only on POST, PUT and PATCH | `{ "subject": "…", "priority": "high", … }` |

Two things I noticed while running them:

- **Everything in the path and query string arrives as text.** The server turns `"24"` into the number 24 (`ParseIntPipe` for the path, `@Type(() => Number)` for the query). So `/tickets/abc` fails with 400, and `?pageSize=100` fails with 400 because the maximum is 50.
- **A response has headers too.** `GET /api/health` came back with `Content-Type: application/json; charset=utf-8`, `Access-Control-Allow-Origin: http://localhost:5173` (CORS: the browser lets the React app read the response), `Vary: Origin`, `ETag`, `X-Powered-By: Express`, `Content-Length`, `Date` and `Connection: keep-alive`.

## 2. Every request and what really came back

Errors always have this shape: `{ "statusCode": number, "message": string, "fieldErrors"?: { [field]: string } }`. `fieldErrors` only appears on validation errors (400) and the duplicate-email conflict (409).

| # | Request | Method | Status | What the body looked like | Notes |
|---|---|---|---|---|---|
| 1 | `/health` | GET | **200** | `{ "status": "ok", "time": "2026-12-14T06:07:24.778Z" }` | Public: no token needed |
| 2 | `/auth/login` with a wrong password | POST | **401** | `{ "statusCode": 401, "message": "Invalid email or password" }` | Same message for an unknown email, so nobody can probe which emails exist |
| 3 | `/auth/login` as admin | POST | **200** | `{ "accessToken": "eyJ…", "user": { id, name, email, role, createdAt } }` | **200, not 201**: logging in doesn't create anything. No `passwordHash` in `user` |
| 4 | `/auth/me` with no token | GET | **401** | `{ "statusCode": 401, "message": "Missing or invalid token" }` | |
| 5 | `/auth/me` with the token | GET | **200** | `{ "id": 4, "name": "Asha Admin", "email": "admin@helpdesk.test", "role": "admin", "createdAt": "…" }` | The agent, not wrapped in `user` |
| 6 | `/tickets?status=open&priority=high&q=login&sort=oldest&page=1&pageSize=5` | GET | **200** | `{ "items": [ticket], "total": 1, "page": 1, "pageSize": 5 }` | Each ticket has `customerId`, `agentId`, **and** nested `customer: { id, name }` and `agent: { id, name } \| null` |
| 7 | `/tickets?pageSize=2` (no filters) | GET | **200** | `{ "items": [2 tickets], "total": 24, "page": 1, "pageSize": 2 }` | `total` is the count of *all* matching tickets, not of this page |
| 8 | `/tickets?page=99` | GET | **200** | `{ "items": [], "total": 24, "page": 99, "pageSize": 10 }` | A page past the end is **not** an error: just an empty list. The UI has to handle that itself |
| 9 | `/tickets?pageSize=100&status=wrong` | GET | **400** | `{ "statusCode": 400, "message": "Validation failed", "fieldErrors": { "status": "status must be one of: open, in_progress, resolved, closed", "pageSize": "pageSize must be at most 50" } }` | Bad query params are rejected, not ignored. All broken fields are listed at once |
| 10 | `/tickets/stats` | GET | **200** | `{ "total": 24, "byStatus": { open, in_progress, resolved, closed }, "byPriority": { low, medium, high, urgent }, "overdue": 13, "unassigned": 7 }` | Counts only: no ticket list |
| 11 | `/tickets/24` (route param) | GET | **200** | One ticket, same shape as a list item | |
| 12 | `/tickets/9999` | GET | **404** | `{ "statusCode": 404, "message": "Ticket 9999 not found" }` | Valid number, no such ticket |
| 13 | `/tickets/abc` | GET | **400** | `{ "statusCode": 400, "message": "Validation failed (numeric string is expected)" }` | Not a number at all: a different error from 404, and **no** `fieldErrors` (it's the URL that's wrong, not a form field) |
| 14 | `/tickets/24/comments` (nested) | GET | **200** | A **plain array** (no `items`/`total`): `[{ id, ticketId, authorId, body, internal, createdAt, author: { id, name } }]`, oldest first | Includes `internal: true` notes. An unknown ticket gives 404 |
| 15 | `/tickets` with a valid JSON body | POST | **201** | The created ticket (id 49 in my run) with `status: "open"`, `agentId: null`, `customer`, `agent: null`, and `dueDate: "2027-01-15T00:00:00.000Z"` | The server sets `id`, `status`, `createdAt`, `updatedAt`. I sent the date as `2027-01-15` and got a full ISO timestamp back |
| 16 | `/tickets` with an invalid body (`subject: "Hi"`, short description, `priority: "critical"`, no category/customer) | POST | **400** | `{ "statusCode": 400, "message": "Validation failed", "fieldErrors": { "subject": "Subject must be at least 5 characters", "description": "Description must be at least 20 characters", "priority": "priority must be one of: low, medium, high, urgent", "customerId": "Customer is required" } }` | One message per field. `category` is not listed because I sent a valid one (`technical`) |
| 17 | `/tickets/49` PUT with only `{ "status": "closed" }` | PUT | **400** | `fieldErrors` for **seven** fields: `subject`, `description`, `priority`, `category`, `customerId`, `agentId`, `dueDate` | See section 3. `status` itself is the only field that was *not* complained about |
| 18 | `/tickets/49` PUT with the full body | PUT | **200** | The whole updated ticket (`status: "in_progress"`, `priority: "urgent"`, `agentId: 5`, new `dueDate`, new `updatedAt`) | |
| 19 | `/tickets/49` PATCH `{ "status": "resolved" }` | PATCH | **200** | The whole ticket again, with only `status` and `updatedAt` changed | |
| 20 | `/tickets/49` PATCH `{ "status": "done" }` | PATCH | **400** | `fieldErrors: { "status": "status must be one of: open, in_progress, resolved, closed" }` | PATCH still validates what it is given |
| 21 | `/tickets/49` DELETE as Ravi (agent) | DELETE | **403** | `{ "statusCode": 403, "message": "You do not have permission to do this" }` | Signed in and valid, but not allowed |
| 22 | `/tickets/49` DELETE as admin | DELETE | **204** | **No body at all** | Calling `response.json()` on this would throw |
| 23 | `/tickets/49` again after the delete | GET | **404** | `{ "statusCode": 404, "message": "Ticket 49 not found" }` | Proves the delete worked |
| 24 | `/tickets` with `X-Simulate-Error: true` | GET | **500** | `{ "statusCode": 500, "message": "Simulated server error" }` | Dev helper from Step 3. The message is generic: a real 500 never reveals internals |
| 25 | `/customers` POST with an email that exists | POST | **409** | `{ "statusCode": 409, "message": "email is already in use", "fieldErrors": { "email": "This email is already in use" } }` | The body is valid; it clashes with data that exists. `fieldErrors` lets the form mark the email field |
| 26 | `/tickets/24/comments` POST including `"authorId": 1` | POST | **400** | `fieldErrors: { "authorId": "property authorId should not exist" }` | The author always comes from the token, so a client cannot post as someone else |

## 3. PUT vs PATCH, with a real result

I created ticket 49, then tried to close it two ways.

**PUT with only the status** (request 17):

```http
PUT /api/tickets/49
Content-Type: application/json

{ "status": "closed" }
```

Result: **400**, and `fieldErrors` complained about `subject`, `description`, `priority`, `category`, `customerId`, `agentId` and `dueDate`. PUT means "replace the whole resource with this", so a missing field is a mistake, not "leave it alone". If the server had accepted it, it would have wiped everything I didn't send. `agentId` and `dueDate` may be `null`, but the key must be there.

**PATCH with only the status** (request 19):

```http
PATCH /api/tickets/49
Content-Type: application/json

{ "status": "resolved" }
```

Result: **200**, and the response was the whole ticket with `status: "resolved"`. Subject, description, priority, agent and due date were all unchanged, and only `updatedAt` moved. PATCH means "change just these fields".

**For the UI:** use PATCH for a quick change (a status dropdown on a row) and PUT for the full edit form, which has every field anyway. Both return the full updated ticket, so the client can replace its copy with the response.

## 4. What each status code means to the UI

| Status | Meaning here | What the React app should do |
|---|---|---|
| **200 OK** | It worked, and the body has the data | Read the JSON and show it. For a list, an empty `items` array is still a success: show an "empty" state, not an error |
| **201 Created** | The record was created; the body is the new record (with its new `id`) | Show a success message, then go to the new ticket's page or refresh the list |
| **204 No Content** | It worked, and there is **no body** | Do not call `.json()`. Treat it as success (e.g. remove the deleted ticket from the screen and go back to the list) |
| **400 Bad Request** | The request itself is wrong: validation failed, or a bad id/query value | If `fieldErrors` is there, show each message beside its field and keep what the user typed. If it isn't (like `/tickets/abc`), show the `message`: it's a bug in the app or a bad URL |
| **401 Unauthorized** | **Not signed in**, or the token is missing, wrong or expired | Clear the stored token and the signed-in user, and send the user to the login page (remember where they were going). On the *login* request itself it just means "wrong email or password": show that message on the form instead |
| **403 Forbidden** | Signed in, but **not allowed** to do this | Do **not** log out: the token is fine. Show "You don't have permission". Better still, don't show the button (e.g. Delete) to non-admins, and treat the 403 as the safety net |
| **404 Not Found** | No such ticket (or customer) | Show a "not found" page or message with a link back to the list. It is not a crash |
| **409 Conflict** | A valid request that clashes with existing data (a duplicate email) | Show the message on the field named in `fieldErrors` (`email`) so the user can fix it |
| **500 Internal Server Error** | The server failed; nothing the user did wrong | Show a generic "Something went wrong, try again" with a retry button. Never show raw server text. The old data on screen is still valid |

The 401/403 difference in one line: **401 = "I don't know who you are" (sign in again); 403 = "I know who you are, and the answer is no" (stay signed in, explain).**

## 5. Where the paging numbers come from

The list response is `{ items, total, page, pageSize }`. There is **no `pageCount`** field: the client works it out with `Math.ceil(total / pageSize)`. With `total: 24` and `pageSize: 10` that is 3 pages (10 + 10 + 4). Asking for page 99 gives an empty `items` and still `total: 24`, so the client should keep the page number inside `1…pageCount` itself.

## 6. Which method does each UI action use, and why

> Written in Step 18. The status codes are from `curl -i` runs against the running server.

| UI action | Method | Body | Why this method | Result |
|---|---|---|---|---|
| Open a ticket | `GET /tickets/:id` | none | Only reads, changes nothing | 200 |
| Create ticket (New ticket form) | `POST /tickets` | the form's fields | The server makes the new record and picks its `id` | 201 |
| **Save on the Edit tab** | `PUT /tickets/:id` | **every** field, plus `status` | The form shows the whole ticket, so it sends the whole ticket: "replace it with this". A missing field is a mistake (400), never "leave it alone" | 200 |
| **Quick status change** (header select) | `PATCH /tickets/:id` | `{ "status": "resolved" }` only | One field changed, so only one field is sent. Everything else stays untouched, and nobody can overwrite a field they never looked at | 200 |
| **Quick agent change** (header select) | `PATCH /tickets/:id` | `{ "agentId": 5 }` or `{ "agentId": null }` | Same reason. `null` means "unassign", which is different from leaving `agentId` out | 200 |
| Delete (admin only) | `DELETE /tickets/:id` | none | Removes the record. The answer has **no body** | 204 |

Things I saw while testing:

- **PATCH still validates.** Making a ticket `urgent` while it has no agent gave **400** with `fieldErrors: { agentId: "Urgent tickets must be assigned to an agent" }`. The quick-change select puts the old value back and shows that message.
- **Delete as an agent (Ravi) gave 403**, and as the admin gave **204**; the ticket then gave 404. The button is hidden from agents with `RequireRole`, but that is only tidiness: the 403 from the server is what actually stops an agent.
- **PUT needs `status`.** The edit form has no status field, so the page adds the ticket's current status to the body.
- **PUT also re-checks the due date** (not in the past), so saving a ticket whose due date has already passed needs a new date.
