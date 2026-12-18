# HelpDesk Lite — state map

**Day 28, updated in Step 22 (Day 29) and Step 23 (Day 30).** Every piece of client state as of Step 23, with who owns it and why. Written from the code, not from memory.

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
| `AuthState` (`checking` / `signedOut` / `signedIn` + user) | auth | `AuthProvider` (`useState`), shared through **Context** | `RequireAuth`, `RequireRole` (used by `TicketLayoutPage`), `AppLayout`, `LoginPage`, `RegisterPage`, `DashboardPage`, `TicketListPage` ("Assigned to me"), `TicketNewPage`, `SettingsPage` | Almost every screen needs "who is signed in", and passing it as props through every layer would be noise. It changes rarely (sign in, sign out, 401). The context value is memoised (`useMemo`, with `useCallback` functions), so a consumer re-renders only when `state` changes |
| `theme` (`'light'` / `'dark'`) | local UI, shared through **Context** | `ThemeProvider` (`useState`), saved in `localStorage` | `SettingsPage` (the toggle). Everything else reads it through the CSS variables that `data-theme` on `<html>` switches | Set in one place, shown everywhere, so props would not do. Not React state for the *colours*: no component re-renders to restyle itself |
| `toasts` (`{ id, message, tone }[]`) | local UI, shared through **Context** | `ToastProvider` (`useState`) | `ToastItem` (one per toast, each with its own timer). Components only *call* `showToast` | Any page may need to say "saved", and the message must outlive the page that asked (a toast shown just before a redirect). `showToast` is stable, so callers do not re-render when a toast appears |
| **Query cache** (`Map<key, { data, fetchedAt }>`, plus a count of running requests per key) | server data | `api/queryCache.ts` (module-level, **outside React**) | `useCachedQuery`, through `useSyncExternalStore`. Used for **agents** and **customers** | One copy of each list for the whole app, instead of one `useState` per component. It is not React state, so it must tell React when it changes: that is what `subscribe` is for. Cleared on logout and on a 401 |
| Access token | auth | `localStorage` (via `tokenStorage.ts`) | `request()` on every call, `AuthProvider` on start-up | Not React state: nothing needs to *re-render* when it is read. It must survive a reload, so React memory is not enough |
| Redirect target `from` | URL (router state) | `RequireAuth` → `<Navigate state>` | `LoginPage` | It exists only for one hop, "sign in, then go back". The router carries it; no variable of ours does |
| Dev flags (`simulate`, `skipValidation`) | local UI | `DevPanel` (`useState`) **and** `localStorage` | `DevPanel` (state); `request()` and the forms (storage) | Storage is the source other code reads; the state only makes the checkbox redraw. See "Checked and kept" below |

### Ticket list (`TicketListPage`)

| State | Kind | Owner | Read by | Why it lives there |
|---|---|---|---|---|
| `status`, `priority`, `category`, `agentId`, `sort`, `q`, `page` | **URL** | The address (`useSearchParams`) | `TicketListPage`, `useTickets` | A filtered list must be linkable, survive a reload and work with Back. State would lose all three |
| `filters` *(derived)* | derived | `useMemo(parseTicketFilters(searchParams))` | `TicketListPage`, `useTickets` | A typed view of the URL. Never stored, so it cannot disagree with the address |
| `searchText` | form (draft) | `TicketListPage` (`useState`) | The search `<input>`, `useDebounce` | Changes on every keystroke. The URL (and the request) must change only when typing stops, so the draft and the committed value are *meant* to differ |
| `debouncedSearch` | local UI | `useDebounce` (`useState`) | `TicketListPage` effect | The delayed copy of `searchText` that decides *when* to write the URL |
| `lastWrittenQ` | local UI | `useRef` | Two effects in `TicketListPage` | A ref, not state: it only tells "my own URL write" from "Back/Forward", and no screen depends on it, so changing it must not re-render |
| **`selectedIds`** (`Set<number>`) | local UI, **lifted** | `TicketListPage` (`useState`) | Every `TicketCard` (ticked?), `BulkActionsBar` (count), `applyBulkStatus` (which ids) | Three siblings need it, so it lives in their lowest common parent. Ids, not tickets, so it never goes stale |
| **`bulkState`** (`idle` / `applying` / `done`) | local UI | `TicketListPage` (`useState`) | `BulkActionsBar` (disabled while applying), the result message | One union instead of `isApplying` + `updated` + `failed` flags that could disagree |
| `lastFiltersKey` | local UI | `TicketListPage` (`useState`) | The "clear selection when the URL changes" check | The previous URL, kept only to notice that it changed |
| Chosen status in the bar | local UI | `BulkActionsBar` (`useState`) | `BulkActionsBar` only | Nobody else reads it, so it is **not** lifted |
| "Assigned to me" checked? *(derived)* | derived | `filters.agentId === myId`, computed during render | The checkbox | It is a *view* of the URL, not a copy of it. Ticking it writes `?agentId=<my id>` |
| `hasActiveFilters`, `openCount`, `overdueCount` *(derived)* | derived | Computed during render | The "Clear filters" button, the summary line | They follow from `filters` / `items`. Storing them would mean keeping them in sync by hand |
| Page of tickets (`settled`, `reloadKey`) | server data | `useTickets` (`useState`) | `TicketListPage` (and `CustomerDetailPage`) | A copy of `GET /tickets`, tagged with the request it answered. `state` (loading / error / success) is derived from it |

### Ticket detail (`TicketLayoutPage` and its tabs)

| State | Kind | Owner | Read by | Why it lives there |
|---|---|---|---|---|
| `ticketId` | URL (route param) | The address (`useParams`) | `TicketLayoutPage` | The route decides which ticket is open |
| The ticket (`settled`, `reloadKey`) | server data | `TicketLayoutPage` (`useState`) | Header, `TicketQuickChange`, `TicketOverviewPage`, `TicketEditPage` (through `<Outlet context>`) | The header and both tabs need the same ticket, so the layout fetches it once and hands it down |
| `pending` (the pick not yet confirmed) | local UI | `TicketQuickChange` (`useState`) | The two selects | Only exists during a PATCH. See "Duplicates removed" |
| `selection`, `isSaving` *(derived)* | derived | `TicketQuickChange` | The two selects, the fieldset | `pending ?? the ticket's own values`, and `pending !== undefined` |
| `error` | local UI | `TicketQuickChange` (`useState`) | The error `<p>` | Only this component's **agent** PATCH can fail this way. A failed *status* change is a toast, after the rollback |
| Agents | server data | **Query cache** (key `agents`), read with `useAgents()` | `TicketQuickChange` (the agent `<select>`), `TicketOverviewPage` (author roles), `TicketForm` | One cached list, fresh for 5 minutes. No component keeps its own copy any more |
| The ticket during a status change | server data, **optimistic** | `TicketLayoutPage` (`onTicketChange`) | Header badge, selects | `TicketQuickChange` puts the new status on screen *before* the PATCH answers, and puts the old ticket back if it fails |
| Comments (`settled`, `reloadKey`) | server data | `TicketOverviewPage` (`useState`) | `CommentList`, `CommentForm` (through the callback) | The tab owns its own data; a new comment is appended with an updater function. Not cached: it belongs to one ticket and changes often |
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
| Customers and agents for the selects *(derived)* | derived from server data | `useTicketFormOptions`, over the **query cache** (`customers`, `agents`) | `TicketForm` | The form needs both lists before it can render. The hook only combines the two cached queries into one loading / error / success value |
| Email check (`settled`) and its `status` *(derived)* | server data / derived | `useEmailAvailability` (`useState`) | `AddCustomerForm` | The answer is tagged with the email it was about, so an old answer is never shown for a new email |

### Other pages

| State | Kind | Owner | Read by | Why it lives there |
|---|---|---|---|---|
| Customer list | server data | **Query cache** (key `customers`), read with `useCustomers()` | `CustomersPage`, `TicketForm` | Fresh for 30 seconds. Creating a customer calls `invalidate('customers')`, so the list refetches |
| One customer (`settled`, `reloadKey`) | server data | `useCustomer` (`useState`) | `CustomerDetailPage` | Same pattern |
| `customerId` | URL (route param) | The address (`useParams`) | `CustomerDetailPage` | The route decides which customer is open |
| `page` (their tickets) | local UI | `CustomerTickets` (`useState`) | Its own `Pagination` | A small embedded list. It is **not** in the URL, because that URL already means "this customer" and a second page number would be easy to lose. A deliberate trade-off |
| Ticket stats (`state`, `reloadKey`) | server data | `DashboardPage` (`useState`) | The stat cards | A copy of `GET /tickets/stats` |
| My open tickets (`settled`, `reloadKey`) | server data | `useTickets` inside `MyOpenTickets` | `MyOpenTickets` | A copy of `GET /tickets?agentId=<me>&status=open`. The id comes from the auth context, the data stays with the component that shows it |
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
- **`AuthState` vs the stored token.** One says "who", the other is the credential. `AuthProvider` starts in `checking` precisely because they can disagree (an expired token).
- **`filters`, `openCount`, `overdueCount`, `statusCards`, the client form errors.** Already derived, not stored.

## 3. Noticed, not fixed

These are outside Step 21's brief, or are solved by a later step:

- ~~**The same server data is fetched and stored in several places.**~~ **Fixed in Step 23.** Agents and customers now come from one query cache. (Two hooks that mount in the same moment still send one request each; TanStack Query removes that in Step 24.)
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
   *Here: who is signed in, the theme, the toasts. See section 5 for what was kept out.*
6. **Does it describe data the server owns, which others can change and which can go stale?** → **Server-state cache** (Step 23 builds one by hand, Step 24 uses TanStack Query). Not a plain `useState` in each component.
   *Here: customers and agents (cached by hand since Step 23); tickets, comments and stats (still a `useState` per hook until Step 24).*

**Two checks before you finish:**

- If two places hold the same fact, delete one and derive it from the other, **unless** they are really two facts (a draft and a saved value).
- Store the smallest thing that is true: an **id** instead of an object, `pending` instead of a copy of the whole record.

---

## 5. Why not Context? (what Step 22 kept out on purpose)

Context is for state that is read **far apart**, changes **rarely**, and is **not** data the server owns. After Step 22 it holds exactly three things: auth, theme, toasts. Everything below was considered and left out.

| Candidate | Lives in | Why *not* Context |
|---|---|---|
| **Ticket filters** (`status`, `priority`, `agentId`, `q`, `page`…) | The **URL** | They must survive a reload, be linkable and work with Back/Forward. Context would lose all three, and would need syncing with the address bar. Only `TicketListPage` and `useTickets` read them. The "Assigned to me" checkbox and the dashboard's "View all" link prove it: both just write a URL |
| **Form values** (`TicketForm`, `CommentForm`, `LoginPage`…) | **Local** `useState` in each form | They change on every keystroke. In a context, every consumer would re-render on every keystroke, and nobody outside the form needs a half-typed draft |
| **Tickets, customers, agents, comments, stats** | **Server state** (the hand-made cache for customers and agents, Step 23; a copy per hook for the rest until Step 24) | The server owns them, they go stale, and they need loading and error states, refetching and invalidation. A context would hold a copy with none of that, and every change would re-render every consumer |
| **Bulk selection** (`selectedIds`) | `TicketListPage`, **lifted** | Three siblings share it, all inside one page. A lift is enough; a context would make the dependency invisible |
| **Search text, `pending`, `isArmed`, `touched`** | **Local** | One component reads each |
| **"My open tickets"** | `useTickets` in the card | Only the dashboard card reads it. It uses the user's *id* from the auth context, but the tickets are server data |

**A smell to watch for:** one big `AppContext` holding "everything shared". Every consumer re-renders when *any* part of it changes. Separate small contexts (auth, theme, toasts) each change for their own reason, and each memoises its value.

---

## 6. Server state vs client state (Step 23, Day 30)

**The test:** *who is the source of truth?* If the **server** is, what we hold is a **copy**. Copies can go stale, can be changed by other people, need loading and error states, and need a rule for when to fetch again. If **the browser** is the source of truth (a draft, which tab is open, a toggle), it is **client state**, and nothing can make it stale.

### Server state: a copy of something the API owns

| Entry | Where it lives | How it is kept fresh | Step 24 |
|---|---|---|---|
| **Agents** | **Query cache**, key `agents` | `staleTime` 5 min, refetch on window focus | Becomes a `useQuery` |
| **Customers** (list) | **Query cache**, key `customers` | `staleTime` 30 s, focus refetch, `invalidate('customers')` after creating one | Becomes a `useQuery` and a `useMutation` |
| Tickets (list page) | `useTickets` (`useState`) | Refetched whenever the URL filters change | Moves to TanStack Query (this is what Step 24 is for) |
| One ticket | `TicketLayoutPage` (`useState`) | Fetched on open; replaced by what a PATCH or PUT returns | Moves to TanStack Query |
| **The ticket during a quick status change** | `TicketLayoutPage` | **Optimistic:** shown at once, restored if the PATCH fails | `useMutation` with `onMutate` / `onError` |
| Comments | `TicketOverviewPage` (`useState`) | Fetched on open; the created comment is appended | Moves to TanStack Query |
| One customer | `useCustomer` (`useState`) | Fetched on open | Moves to TanStack Query |
| Ticket stats | `DashboardPage` (`useState`) | Fetched on open | Moves to TanStack Query |
| My open tickets | `useTickets` in `MyOpenTickets` | Fetched on open | Moves to TanStack Query |
| Email availability | `useEmailAvailability` (`useState`) | One request per (debounced) email | Stays: a check for one keystroke pause is not worth caching |
| `customers` + `agents` for the ticket form *(derived)* | `useTicketFormOptions` | Whatever the two queries above do | Two `useQuery` calls |

### Client state: the browser is the source of truth

| Entry | Kind | Where it lives |
|---|---|---|
| `AuthState` | auth (the *token* is the credential; the user object is a copy the server verified, kept for the session) | `AuthProvider`, Context |
| Access token | auth | `localStorage` |
| `theme` | local UI | `ThemeProvider`, Context, `localStorage` |
| `toasts` | local UI | `ToastProvider`, Context |
| Redirect target `from` | URL (router state) | `RequireAuth` → `LoginPage` |
| Dev flags | local UI | `DevPanel` and `localStorage` |
| Ticket filters, `page`, `ticketId`, `customerId` | URL | The address |
| `filters`, `hasActiveFilters`, `openCount`, `overdueCount`, `statusCards`, `priorityCards`, "assigned to me" checked? | derived | Computed during render |
| `searchText`, `debouncedSearch`, `lastWrittenQ`, `lastFiltersKey` | local UI | `TicketListPage`, `useDebounce` |
| `selectedIds`, `bulkState`, chosen status in the bar | local UI (lifted or local) | `TicketListPage`, `BulkActionsBar` |
| `pending`, `selection`, `isSaving`, `error` | local UI / derived | `TicketQuickChange` |
| `isDeleting`, `isArmed` | local UI | `DeleteTicketButton`, `ConfirmButton` |
| Form `values`, `touched`, `serverErrors`, `formError`, `submitState`, `clientErrors`, refs | form / derived | Each form |
| `page` (a customer's tickets), `page` / `totalPages` in `Pagination` | local UI / derived | `CustomerTickets`, `Pagination` |

**Two entries sit on the line, on purpose:**

- **`serverErrors`** arrive from the server, but they are not a copy of anything the server owns. They are the answer to one submission, valid only until the user edits the field. Client state.
- **The signed-in user** came from the server, but it only changes when the session does (sign in, sign out, 401), so it is held as auth state and not refetched.

### The rules the cache follows

| Question | Answer in `useCachedQuery` |
|---|---|
| `isLoading` vs `isFetching`? | `isLoading`: nothing to show yet (first visit), so a **spinner**. `isFetching`: a request is running, with or without data. With data it is **"Updating…"**, and the old list stays on screen |
| Is stale data wrong? | No. It was true when it arrived, and it is usually still true. "Stale" means *old enough to check again*, not *incorrect*. Showing it at once and refreshing behind it beats a spinner |
| When does it refetch? | On mount when stale, on window focus when stale, after `invalidate(prefix)`, and on `refetch()` |
| After a mutation? | `invalidate('customers')` marks the entries stale and mounted lists refetch. The data is kept, not deleted |
| On logout? | `clear()`. The cache is module-level, so it would otherwise outlive the session and show one user's data to the next |
| Optimistic update? | Only for the quick **status** change: success is almost certain, the result is predictable, and undoing it is cheap. Not for creating a customer (the server decides the email is free and assigns the id) |
