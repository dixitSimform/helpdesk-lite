# HelpDesk Lite — state map

**Day 28.** Every piece of client state as of Step 21, with who owns it and why. Written from the code, not from memory.

**The kinds**

| Kind | Meaning |
|---|---|
| **local UI** | Only one component cares (a toggle, a draft, a pending value) |
| **form** | What the user is typing, plus which fields were visited and which errors the server sent |
| **URL** | Part of the address, so links, reloads and Back/Forward all work |
| **auth** | Who is signed in |
| **server data** | A copy of something the API owns. It can go stale |
| **derived** | Worked out from other state during render. **Not stored** |

A row marked *(derived)* is listed on purpose: it is a value that looks like state but is **not** in `useState`. That is the point of the map.

---

## 1. The map

### App-wide

| State | Kind | Owner | Read by | Why it lives there |
|---|---|---|---|---|
| `AuthState` (`checking` / `signedOut` / `signedIn` + user) | auth | `AuthProvider` (`useState`) | `RequireAuth`, `RequireRole` (used by `TicketLayoutPage`), `AppLayout`, `LoginPage`, `RegisterPage`, `DashboardPage`, `TicketNewPage` | Almost every screen needs "who is signed in", and passing it as props through every layer would be noise. It changes rarely (sign in, sign out, 401) |
| Access token | auth | `localStorage` (via `tokenStorage.ts`) | `request()` on every call, `AuthProvider` on start-up | Not React state: nothing needs to *re-render* when it is read. It must survive a reload, so React memory is not enough |
| Redirect target `from` | URL (router state) | `RequireAuth` → `<Navigate state>` | `LoginPage` | It exists only for one hop, "sign in, then go back". The router carries it; no variable of ours does |
| Dev flags (`simulate`, `skipValidation`) | local UI | `DevPanel` (`useState`) **and** `localStorage` | `DevPanel` (state); `request()` and the forms (storage) | Storage is the source other code reads; the state only makes the checkbox redraw. See "Checked and kept" below |

### Ticket list (`TicketListPage`)

| State | Kind | Owner | Read by | Why it lives there |
|---|---|---|---|---|
| `status`, `priority`, `category`, `sort`, `q`, `page` | **URL** | The address (`useSearchParams`) | `TicketListPage`, `useTickets` | A filtered list must be linkable, survive a reload and work with Back. State would lose all three |
| `filters` *(derived)* | derived | `useMemo(parseTicketFilters(searchParams))` | `TicketListPage`, `useTickets` | A typed view of the URL. Never stored, so it cannot disagree with the address |
| `searchText` | form (draft) | `TicketListPage` (`useState`) | The search `<input>`, `useDebounce` | Changes on every keystroke. The URL (and the request) must change only when typing stops, so the draft and the committed value are *meant* to differ |
| `debouncedSearch` | local UI | `useDebounce` (`useState`) | `TicketListPage` effect | The delayed copy of `searchText` that decides *when* to write the URL |
| `lastWrittenQ` | local UI | `useRef` | Two effects in `TicketListPage` | A ref, not state: it only tells "my own URL write" from "Back/Forward", and no screen depends on it, so changing it must not re-render |
| `notice` | local UI | `TicketListPage` (`useState`) | The notice `<p>` | Read once from router state, then wiped from the history entry, so a reload does not show it again |
| **`selectedIds`** (`Set<number>`) | local UI, **lifted** | `TicketListPage` (`useState`) | Every `TicketCard` (ticked?), `BulkActionsBar` (count), `applyBulkStatus` (which ids) | Three siblings need it, so it lives in their lowest common parent. Ids, not tickets, so it never goes stale |
| **`bulkState`** (`idle` / `applying` / `done`) | local UI | `TicketListPage` (`useState`) | `BulkActionsBar` (disabled while applying), the result message | One union instead of `isApplying` + `updated` + `failed` flags that could disagree |
| `lastFiltersKey` | local UI | `TicketListPage` (`useState`) | The "clear selection when the URL changes" check | The previous URL, kept only to notice that it changed |
| Chosen status in the bar | local UI | `BulkActionsBar` (`useState`) | `BulkActionsBar` only | Nobody else reads it, so it is **not** lifted |
| `hasActiveFilters`, `openCount`, `overdueCount` *(derived)* | derived | Computed during render | The "Clear filters" button, the summary line | They follow from `filters` / `items`. Storing them would mean keeping them in sync by hand |
| Page of tickets (`settled`, `reloadKey`) | server data | `useTickets` (`useState`) | `TicketListPage` (and `CustomerDetailPage`) | A copy of `GET /tickets`, tagged with the request it answered. `state` (loading / error / success) is derived from it |

### Ticket detail (`TicketLayoutPage` and its tabs)

| State | Kind | Owner | Read by | Why it lives there |
|---|---|---|---|---|
| `ticketId` | URL (route param) | The address (`useParams`) | `TicketLayoutPage` | The route decides which ticket is open |
| The ticket (`settled`, `reloadKey`) | server data | `TicketLayoutPage` (`useState`) | Header, `TicketQuickChange`, `TicketOverviewPage`, `TicketEditPage` (through `<Outlet context>`) | The header and both tabs need the same ticket, so the layout fetches it once and hands it down |
| `notice`, `lastPathname` | local UI | `TicketLayoutPage` (`useState`) | The notice `<p>` | A one-time message from a redirect. `lastPathname` is how the layout notices that the tab changed |
| `pending` (the pick not yet confirmed) | local UI | `TicketQuickChange` (`useState`) | The two selects | Only exists during a PATCH. See "Duplicates removed" |
| `selection`, `isSaving` *(derived)* | derived | `TicketQuickChange` | The two selects, the fieldset | `pending ?? the ticket's own values`, and `pending !== undefined` |
| `error` | local UI | `TicketQuickChange` (`useState`) | The error `<p>` | Only this component's PATCH can fail this way |
| `agents` | server data | `TicketQuickChange` (`useState`) | The agent `<select>` | Loaded here for the select. Also loaded in two other places (see "Noticed, not fixed") |
| Comments and agents (`settled`, `reloadKey`) | server data | `TicketOverviewPage` (`useState`) | `CommentList`, `CommentForm` (through the callback) | The tab owns its own data; a new comment is appended with an updater function |
| `isDeleting`, `error` | local UI | `DeleteTicketButton` (`useState`) | The button, its error `<p>` | One component's request |
| `isArmed` | local UI | `ConfirmButton` (`useState`) | The button label | "Click again to confirm" is nobody else's business |

### Forms

| State | Kind | Owner | Read by | Why it lives there |
|---|---|---|---|---|
| `values` | form | `TicketForm`, `CommentForm`, `AddCustomerForm`, `RegisterPage` (`useState`) | The controlled inputs, the submit handler | A draft that belongs to the form until it is submitted |
| `email`, `password` | form | `LoginPage` (`useState`) | The two inputs | Same, as separate values |
| `touched` | form | Each form (`useState`) | `getError` | "Has the user visited this field?" is UI memory, not data |
| `serverErrors`, `formError` | form | `TicketForm`, `AddCustomerForm`, `RegisterPage` (`useState`) | `getError`, the banner | They arrive *after* a request, so they cannot be worked out from `values` |
| `submitState` / `isSaving` / `isSubmitting` | local UI | Each form (`useState`) | The submit button, the status text | Where the submission is. See "Noticed, not fixed" about the two styles |
| `clientErrors`, `isOverLimit`, `length`, `isEmailBlocking` *(derived)* | derived | Computed during render from `values` | The fields, the counter, the submit button | Always correct, because they are recalculated, never stored |
| `fieldRefs`, `inputRefs`, `bodyRef` | local UI | `useRef` | The submit handler (to call `.focus()`) | DOM handles; changing one must not re-render |
| Customers and agents for the selects (`settled`, `requestKey`) | server data | `useTicketFormOptions` (`useState`) | `TicketForm` | The form needs both lists before it can render |
| Email check (`settled`) and its `status` *(derived)* | server data / derived | `useEmailAvailability` (`useState`) | `AddCustomerForm` | The answer is tagged with the email it was about, so an old answer is never shown for a new email |

### Other pages

| State | Kind | Owner | Read by | Why it lives there |
|---|---|---|---|---|
| Customer list (`settled`, `reloadKey`) | server data | `useCustomers` (`useState`) | `CustomersPage` | Copy of `GET /customers`; a created customer is added without a second GET |
| One customer (`settled`, `reloadKey`) | server data | `useCustomer` (`useState`) | `CustomerDetailPage` | Same pattern |
| `customerId` | URL (route param) | The address (`useParams`) | `CustomerDetailPage` | The route decides which customer is open |
| `page` (their tickets) | local UI | `CustomerTickets` (`useState`) | Its own `Pagination` | A small embedded list. It is **not** in the URL, because that URL already means "this customer" and a second page number would be easy to lose. A deliberate trade-off |
| Ticket stats (`state`, `reloadKey`) | server data | `DashboardPage` (`useState`) | The stat cards | A copy of `GET /tickets/stats` |
| `statusCards`, `priorityCards` *(derived)* | derived | `useMemo` over `stats` | The `StatCard` lists | Rebuilt only when `stats` changes |
| `page`, `current`, `totalPages` *(derived)* | derived | `Pagination` (props + arithmetic) | `Pagination` | The component keeps no state. The page comes from its parent |

---

## 2. Duplicates removed

**1. `TicketQuickChange`: three pieces of state that copied what the component already had.**

| Before | Problem |
|---|---|
| `selection` — a copy of `ticket.status` and `ticket.agentId`, made with `useState(() => toSelection(ticket))` | Two sources of truth for "what is the ticket's status". It could (and, after a save on the Edit tab, would) fall out of date |
| `syncedUpdatedAt` + an `if` during render that called `setSelection` | Code whose only job was to keep the copy in sync. A fix for a problem the copy created |
| `isSaving` — a boolean that was `true` exactly while a pick was being saved | A second flag for a fact that `pending` already tells |
| `previous` and a `setSelection(previous)` in `catch` | Hand-written "undo" of the copy |

**After:** the only state is `pending` (what the user just picked, until the request ends). The selects show `pending ?? toSelection(ticket)`, and `isSaving` is `pending !== undefined`. When the ticket changes from outside the selects follow by themselves, and a failed save needs no undo: clearing `pending` shows the ticket again.

**Checked and kept on purpose** (they look like duplicates but are not):

- **`searchText` vs `filters.q` (URL).** The first is what the user is typing; the second is what was committed after the pause. They are *supposed* to differ for 400 ms. The `lastWrittenQ` ref and the sync effect are the price of that.
- **Form `values` vs the saved ticket.** A draft is meant to diverge from the saved copy until the user presses Save.
- **`DevPanel` flags vs `localStorage`.** The request layer and the forms read `localStorage` directly (no React there); the state exists so the checkboxes redraw. Dev-only code.
- **`TicketLayoutPage.notice` vs `location.state`.** The router state is wiped from the history on purpose, so the message needs a place to live while it is shown.
- **`AuthState` vs the stored token.** One says "who", the other is the credential. `AuthProvider` starts in `checking` precisely because they can disagree (an expired token).
- **`filters`, `openCount`, `overdueCount`, `statusCards`, the client form errors.** Already derived, not stored.

## 3. Noticed, not fixed

These are outside Step 21's brief, or are solved by a later step:

- **The same server data is fetched and stored in several places.** The agents list is loaded by `TicketQuickChange`, `TicketOverviewPage` and `useTicketFormOptions`; customers by `useTicketFormOptions` and `useCustomers`. Each keeps its own copy, loaded separately. → the cache in **Step 23**.
- **A ticket exists in three copies** (the list's page, the detail layout, and the dashboard's counts). Changing a ticket on its page does not update the list or the stats until they reload. → TanStack Query invalidation in **Step 24**.
- **`isOverdue` is stored on each `TicketView`**, worked out once when the ticket arrives. A page left open past a due date will not notice. It is derived data, kept in an object.
- **Two styles for "where is the submission".** `CommentForm` and `AddCustomerForm` use one `SubmitState` union; `TicketForm`, `LoginPage` and `RegisterPage` use `isSaving`/`isSubmitting` plus an error value. Consistency only; nothing is wrong.

---

## 4. Where should this state live?

Ask the questions **in this order** and stop at the first "yes". Moving down means more reach and more cost.

1. **Can I work it out from state or props I already have?** → Do not store it. Compute it during render (`useMemo` only if it is expensive).
   *Here: `hasActiveFilters`, the client form errors, `selection` in `TicketQuickChange`.*
2. **Does only one component read it?** → **Local** `useState` (or `useRef` if changing it must not re-render).
   *Here: `isArmed`, the status picked in `BulkActionsBar`, a form's `touched`.*
3. **Do two or more *siblings* need it?** → **Lift** it to their lowest common parent and pass it down as props, with a callback for changes.
   *Here: `selectedIds` in `TicketListPage`, read by the cards and the bar.*
4. **Should it survive a reload, be linkable, or work with Back/Forward?** → Put it in the **URL** (path param or query string).
   *Here: the ticket filters and page, `ticketId`.*
5. **Does it need to reach many components far apart, change rarely, and would props through every layer be noise?** → **Context**.
   *Here: who is signed in. (Step 22 adds the theme and toasts.)*
6. **Does it describe data the server owns, which others can change and which can go stale?** → **Server-state cache** (Step 23 builds one by hand, Step 24 uses TanStack Query). Not a plain `useState` in each component.
   *Here: tickets, customers, agents, comments, stats.*

**Two checks before you finish:**

- If two places hold the same fact, delete one and derive it from the other, **unless** they are really two facts (a draft and a saved value).
- Store the smallest thing that is true: an **id** instead of an object, `pending` instead of a copy of the whole record.
