# HelpDesk Lite — state decisions

**Started in Step 24, completed in Step 25 (Day 31).** One question, answered in five parts: *where should each piece of state live, and why?*

1. [Hand-made cache vs TanStack Query](#hand-made-cache-vs-tanstack-query): how to keep **server state** (Step 24)
2. [Every state category → the tool chosen](#every-state-category--the-tool-chosen) (Step 25)
3. [Context vs Zustand](#context-vs-zustand)
4. [Redux awareness](#redux-awareness)
5. [Choosing: a flowchart](#choosing-a-flowchart)

The line-by-line inventory of individual `useState` calls is in `docs/STATE-MAP.md` (written in Step 21 and updated through Step 23, so its ticket rows describe the code *before* TanStack Query). This file records the *decisions*.
---

## Hand-made cache vs TanStack Query

The same problem was solved twice on purpose. **Customers and agents** use the hand-made cache of Step 23 (`api/queryCache.ts` + `shared/hooks/useCachedQuery.ts`). **Tickets** (list, stats, detail, comments) use TanStack Query (Step 24). Both are in the code today, so the two can be compared line by line.

### What each one handles

| Concern | Hand-made cache (Step 23) | TanStack Query (Step 24) |
|---|---|---|
| **Where the cache lives** | A module-level `Map<string, { data, fetchedAt }>` in `queryCache.ts` | A `QueryCache` inside the `QueryClient` made in `app/queryClient.ts`, put in Context by `QueryClientProvider` |
| **Keys** | Plain strings: `'agents'`, `'customers'` | Arrays built by a factory: `ticketKeys.list(filters)` → `['tickets', 'list', { page: 2 }]`. Objects in a key are compared by content |
| **Telling React it changed** | We wrote `subscribe` and read it with `useSyncExternalStore` | Built in: a component that calls `useQuery` re-renders when its entry changes |
| **Stale data** | `fetchedAt` + `staleTime` per call: `Date.now() - fetchedAt > staleTime` | `staleTime` (30 s default in `queryClient.ts`) and a *fresh / stale* state per entry, shown in the Devtools |
| **Refetch on window focus** | A `focus` listener we add and remove (Day 17) | On by default |
| **Loading flags** | `isLoading` (nothing to show) and `isFetching` (a request is running) | `isPending` (nothing to show) and `isFetching`: the same two ideas |
| **Cancelling** | An `AbortController` in each hook | The `signal` is passed to the query function, and the library aborts a request nobody is waiting for any more |
| **Two components, one key** | Share the cached value. Two requests can still start at once (we count them in `fetchCounts`) | One request is shared; both get the answer |
| **Retries** | None | `retry` in `queryClient.ts`: not for a 4xx, once for anything else |
| **Invalidation** | `invalidate(prefix)` matches keys that *start with* a string | `invalidateQueries({ queryKey })` matches by *array prefix*: `lists()` marks every filter combination stale |
| **Mutations** | We call the API and then `invalidate('customers')` ourselves | `useMutation`: tracks `isPending` / `variables` / `error`, with `onMutate` / `onError` / `onSuccess` / `onSettled` |
| **Optimistic update** | Written by hand in a component (Step 23) | Same idea, in `usePatchTicket`; the snapshot travels from `onMutate` to `onError` as `context` |
| **Keeping the previous page** | Not handled | `placeholderData: keepPreviousData` |
| **Removing unused data** | Never: an entry stays until logout | Garbage collection: an entry with no component using it is dropped after 5 minutes (`gcTime`) |
| **Logout** | `queryCache.clear()` | `queryClient.clear()`. Both are called in `AuthContext.tsx` |
| **Debugging** | `console.log` | The Devtools panel (dev only) |
| **Size** | About 200 lines (`queryCache.ts` + `useCachedQuery.ts`) we must read and maintain | A dependency we don't maintain (and add to the bundle) |

### Examples from this app

**A list under many keys.** `TicketListPage` calls `useTicketsQuery(filters)`. Each filter and page has its own entry. Page 1 → 2 → 1 shows page 1 from the cache. The hand-made cache could do this too, but we would have to build the key string ourselves and write the `keepPreviousData` behaviour.

**One write, three screens.** Editing a ticket (`useReplaceTicket`) writes the PUT answer into `detail(id)` and invalidates `lists()` and `stats()`. The header, the list and the dashboard all update, and none of them knows an edit happened. With the hand-made cache, every writer must remember every key that depends on it (`AddCustomerForm` calls `invalidate('customers')` by hand).

**Optimistic status.** `usePatchTicket` writes the new status into the detail entry *and* into every cached list that shows the ticket, sends the PATCH, and on failure puts back the old status of that one ticket. The quick change and the bulk change share it. Which writes may be optimistic is explained in the comment block above `usePatchTicket`.

**Cancelled requests are free.** `useTickets` needed an `AbortController`, a `requestKey` and a `settled` state to stop an old answer from overwriting a new one. `useTicketsQuery` is one `useQuery` call.

### Why customers and agents were not moved

Two reasons. First, the comparison is the point of Steps 23–24: both are visible side by side. Second, they work. In a real app the hand-made cache would be deleted: keeping two caches means two invalidation habits, and `useTicketFormOptions` has to combine data that comes from the hand-made cache with tickets that live in the other one.

### What the hand-made version teaches

A cache is a `Map` plus a timestamp. "Stale" means "old enough to refetch", not "wrong". A write must tell the cache which entries it made out of date. The cache must be cleared when the user changes. Reading TanStack Query's options (`staleTime`, `invalidateQueries`, `onMutate`, `clear`) is easier after having written the small version.

### Decision

| Server data | Tool | Why |
|---|---|---|
| Tickets, stats, comments | **TanStack Query** | Many keys (filters × pages), several screens depend on one write, optimistic update with rollback, retry rules |
| Agents, customers | Hand-made cache (kept for the comparison) | One key each, one writer (`AddCustomerForm`), no optimistic update. This is the size at which a hand-made cache is still manageable |
| The current user (`/auth/me`) | `AuthContext` (`useState`) | It is *who is signed in*, not a list to refresh. It changes on sign-in, sign-out and a 401 only |

### Checks that rely on this

- On logout and on a 401, **both** caches are cleared (`AuthContext.tsx`), so the next user never sees the previous user's data.
- A 401 or a 404 is not retried (`queryClient.ts`): asking again returns the same answer, and a 401 has already signed the user out.
- After a delete, the ticket's detail and comments are *removed*, not invalidated: a refetch would answer 404.

---

## Every state category → the tool chosen

Written from the code as of Step 25. The first column is the *category*, not one variable: the examples show where to look.

| State category | Examples in this app | Tool | Why this tool |
|---|---|---|---|
| **Derived** (worked out from other state) | `filters`, `hasActiveFilters`, `clientErrors`, `statusCards`, `isOverdue`, the "Assigned to me" checkbox | **Nothing: computed during render** (`useMemo` only for `filters` and `statusCards`) | Anything stored must be kept in sync by hand. Anything computed is always right |
| **Local UI, one component** | `isArmed` in `ConfirmButton`, the status picked in `BulkActionsBar`, `isDeleting`, a form's `touched` | **`useState`** (`useRef` for DOM handles such as `fieldRefs`) | Only one component reads it, so nothing else should know it exists |
| **Form drafts** | `values`, `touched`, `serverErrors` in `TicketForm`, `CommentForm`, `AddCustomerForm`, `RegisterPage`, `LoginPage` | **`useState` in the form** | Changes on every keystroke and nobody outside the form needs a half-typed draft. In Context or a store, every subscriber would be affected by every keystroke |
| **Shared by siblings** | `selectedIds` (bulk selection) in `TicketListPage`, read by every `TicketCard` and `BulkActionsBar` | **Lifted** `useState` in the lowest common parent | The users all live inside one page, so props are enough and the dependency stays visible |
| **Address-worthy state** | Ticket filters, sort, search `q`, `page`, `ticketId`, `customerId` | **URL** (`useSearchParams`, `useParams`) | It must be linkable, survive a reload and work with Back/Forward. The other tools lose all three |
| **Who is signed in** | `AuthState`, the redirect target `from` | **Context** (`AuthContext`); the token itself in `localStorage` (`tokenStorage.ts`); `from` in router state | Needed almost everywhere, changes rarely (sign in, sign out, 401), and it is tied to the React tree: the provider owns the "checking" state and clears the caches on logout. See [Context vs Zustand](#context-vs-zustand) |
| **Theme, toasts** | `theme` (`ThemeContext`), `toasts` (`ToastContext`) | **Context** | Set in one place, shown everywhere, rarely changes. Context was the topic of Day 29 and fits a few values with a few writers |
| **Client preference that many components read** | `compactView` | **Zustand** (`uiStore`, `persist`) | Read by *every* `TicketCard` and changed from another page. A selector makes each card re-render only for this value, and `persist` saves it to `localStorage` with no code of ours |
| **"Recently viewed"** | `recentlyViewed: number[]` (at most 5 ids, newest first) | **Zustand** (`uiStore`, `persist`) | Written by the ticket page, read by the dashboard: two far-apart screens. Only *ids* are kept; the subjects come from the TanStack Query cache, so no copy of a ticket can go stale here |
| **Dev flags** | `simulateErrors`, `skipClientValidation` | **Zustand** (`uiStore`, `persist`) | `request()` is not a component, so it cannot use Context. `useUiStore.getState().simulateErrors` works anywhere, and the same store drives the `DevPanel` checkboxes |
| **Server data with many keys, shared by screens** | Ticket list (filters × pages), stats, one ticket, comments | **TanStack Query** (`ticketQueries.ts`, `ticketMutations.ts`) | Many keys, several screens depend on one write, optimistic update with rollback, retry rules |
| **Server data, one key** | Agents, customers | **Hand-made cache** (`queryCache.ts` + `useCachedQuery.ts`) | Kept for the comparison. See the first part of this file |
| **Server data for one moment** | Email availability (`useEmailAvailability`), one customer (`useCustomer`) | **`useState` + `useEffect` + `AbortController`** | A check for one pause in typing is not worth caching |
| **Optimistic state** | The ticket's status during a quick or bulk change | **TanStack Query cache** (`usePatchTicket`: `onMutate` / `onError` / `onSettled`) | The cache is the one copy, so writing the guess there updates the list, the detail and the badge together, and the rollback restores it |

### What is *not* stored anywhere on purpose

- The loading / error / success flags of a request: they belong to the query (`isPending`, `isError`), not to a `useState` we keep in sync.
- A copy of the ticket in a form or a card: components receive the ticket, or read it from the cache by id.
- The signed-in user in Zustand: it would be a second copy of what `AuthContext` already owns.

---

## Context vs Zustand

Both put state outside a component so that distant components can read it. After Step 25 the app uses both, and each choice has a reason.

| | **Context** (`AuthContext`, `ThemeContext`, `ToastContext`) | **Zustand** (`uiStore`) |
|---|---|---|
| Needs a provider in the tree | Yes (`AppProviders`) | No: `useUiStore` is a hook that talks to a store object outside React |
| What re-renders when the value changes | **Every** component that calls `useContext` for it, even if it uses one field | Only components whose **selector** result changed (compared with `Object.is`) |
| Readable outside a component | No: `useContext` is a hook | Yes: `useUiStore.getState()` (used by `request()` in `api/client.ts` and by `AuthContext`'s `logout`) |
| Writing | A `useState` setter or `useReducer` inside the provider | `set()` inside the store |
| Saving to `localStorage` | We write it ourselves (`ThemeContext`, `tokenStorage.ts`) | `persist` middleware, one option |
| Dependencies | None: part of React | One more package |

**Why auth and theme stayed in Context**

- **Auth** is bound to the lifecycle of the React tree. `AuthProvider` starts in `checking`, calls `authApi.me()` in an effect, registers the 401 handler, and clears both caches using `useQueryClient()`, which itself comes from Context. A store would do none of that more simply.
- **Theme** has one value and one writer. The *colours* do not even go through React: `data-theme` on `<html>` switches CSS variables, so nothing re-renders to restyle itself. Context's weakness (everyone re-renders) hardly matters when only `SettingsPage` reads the value.
- Both were the subject of Day 29, and the app shows Context where Context is enough.

**Why `compactView` went to Zustand**

- Read by **every `TicketCard`**: up to 8 consumers per page (`PAGE_SIZE`), and a card is rendered on two pages (the ticket list and the customer page). With selectors, a change to `recentlyViewed` or a dev flag re-renders none of them. With one Context holding all the UI settings, all of them would re-render.
- It is a *preference that should survive a reload*. `persist` does it with no extra code.
- It is written on one page (Settings) and read on another, with no natural parent to hold it.

**One reason to put `compactView` in Zustand:** a selector re-renders only the components that read that value.
**One reason to keep it in Context:** no new dependency, and the data flow is visible in the tree (`<Provider>` → consumers), which is easier for a beginner to follow and to replace with a different value in a test.

**Rule used here:** a few values, few writers, tied to React → Context. Many readers, read outside React, persisted, or several unrelated values together → Zustand. A single `AppContext` holding "all shared state" is the smell this rule avoids.

---

## Redux awareness

Redux is the older, larger relative of Zustand. It was **not installed** in this app. This is what the same `uiStore` looks like with Redux Toolkit, as a code block only:

```ts
// NOT INSTALLED: for comparison only
import { configureStore, createSlice } from '@reduxjs/toolkit'
import type { PayloadAction } from '@reduxjs/toolkit'
import { useDispatch, useSelector } from 'react-redux'
import type { TypedUseSelectorHook } from 'react-redux'

interface UiState {
  compactView: boolean
  recentlyViewed: number[]
  simulateErrors: boolean
  skipClientValidation: boolean
}

const initialState: UiState = {
  compactView: false,
  recentlyViewed: [],
  simulateErrors: false,
  skipClientValidation: false,
}

// createSlice writes the action creators and the reducer together.
// Immer lets the reducers "mutate" the draft; the result is still immutable.
const uiSlice = createSlice({
  name: 'ui',
  initialState,
  reducers: {
    compactViewToggled(state) {
      state.compactView = !state.compactView
    },
    ticketViewed(state, action: PayloadAction<number>) {
      state.recentlyViewed = [action.payload, ...state.recentlyViewed.filter((id) => id !== action.payload)].slice(0, 5)
    },
    recentlyViewedCleared(state) {
      state.recentlyViewed = []
    },
    simulateErrorsChanged(state, action: PayloadAction<boolean>) {
      state.simulateErrors = action.payload
    },
    skipClientValidationChanged(state, action: PayloadAction<boolean>) {
      state.skipClientValidation = action.payload
    },
  },
})

export const { compactViewToggled, ticketViewed, recentlyViewedCleared } = uiSlice.actions

// The store, plus the <Provider store={store}> that must wrap <App /> in main.tsx
// (persisting to localStorage needs extra code or redux-persist, which Zustand's `persist` replaces)
export const store = configureStore({ reducer: { ui: uiSlice.reducer } })
type RootState = ReturnType<typeof store.getState>
type AppDispatch = typeof store.dispatch

// Typed hooks, so components do not repeat the types
export const useAppDispatch: () => AppDispatch = useDispatch
export const useAppSelector: TypedUseSelectorHook<RootState> = useSelector

// In a component:
//   const compactView = useAppSelector((state) => state.ui.compactView)
//   const dispatch = useAppDispatch()
//   <input type="checkbox" checked={compactView} onChange={() => dispatch(compactViewToggled())} />
//
// Outside React (what request() does today with getState()):
//   store.getState().ui.simulateErrors
```

**Same job, more ceremony.** Side by side, the Zustand `uiStore.ts` is one `create()` call with no provider; the Redux version has a slice, actions, a store, a `<Provider>` and typed hooks.

**What Redux adds**

| Redux feature | What it gives | Needed in HelpDesk Lite? |
|---|---|---|
| One store, one way to change it (actions → reducers) | Every change is a named event, in one place | No: one small store with five setters |
| **Redux DevTools** with time-travel | Replay every action and see the state before and after | No: the TanStack Devtools cover server state, and there is little client state |
| **Middleware** (thunks, listeners, sagas) | A home for side effects and async flows triggered by actions | No: side effects live in TanStack Query mutations and a few `useEffect`s |
| **RTK Query** | Data fetching and caching inside Redux | No: TanStack Query does this |
| Strict structure for big teams | Everyone writes state changes the same way | No: one developer, one store |

**When a team would choose it:** a large app with many developers and a lot of *client* state that changes in complex, linked ways (a design editor, a trading screen, a multi-step workflow with undo), where an audit trail of actions, time-travel debugging and strict conventions are worth the extra code. Also when the codebase already uses it. For an app like this one, where most state is server data, TanStack Query plus a small store covers it.

**What is the same:** selectors, an immutable update model, and a store that lives outside the component tree. Having used `useUiStore((state) => state.compactView)`, `useAppSelector((state) => state.ui.compactView)` reads the same.

---

## Choosing: a flowchart

Ask in this order and stop at the first "yes".

```
START: I have a piece of state. Who is the source of truth?
 │
 ├─ The SERVER (it can change without me, and it can go stale)
 │    ├─ Many keys, several screens, writes, optimistic updates ──► TanStack Query
 │    ├─ One key, one writer, teaching/comparison ───────────────► hand-made cache
 │    └─ One-off check, not worth caching ───────────────────────► useState + useEffect + AbortController
 │
 └─ The BROWSER (it is mine)
      │
      ├─ Can it be worked out from other state or props? ─────────► Do not store it. Derive it in render
      │
      ├─ Does it belong in the address (linkable, Back/Forward)? ─► URL (useSearchParams / useParams)
      │
      ├─ Does only ONE component read it? ────────────────────────► useState (useRef if it must not re-render)
      │
      ├─ Do a few SIBLINGS share it, all inside one parent? ──────► Lift it to the parent (props + callbacks)
      │
      └─ Do far-apart components read it?
           ├─ Few values, few writers, tied to the React tree
           │  (auth, theme, toasts) ──────────────────────────────► Context
           ├─ Many readers, must be read outside React,
           │  must persist, or must not re-render everyone ───────► Zustand (with selectors)
           └─ Huge app, many people, linked changes, audit trail ─► Redux Toolkit (not needed here)

Before you finish: if two places hold the same fact, delete one and derive it from the other, unless they are really
two facts (a draft and a saved value). Store the smallest thing that is true: an id instead of an object.
```
