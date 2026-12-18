import { create } from 'zustand'
import { persist } from 'zustand/middleware'

// How many tickets "Recently viewed" remembers
export const RECENTLY_VIEWED_LIMIT = 5

interface UiState {
  compactView: boolean
  toggleCompactView: () => void

  // Ticket ids, newest first, no duplicates, at most RECENTLY_VIEWED_LIMIT. Ids, not tickets: the subjects come from the
  // TanStack Query cache, so this list can never hold an out-of-date copy of a ticket
  recentlyViewed: number[]
  addRecentlyViewed: (ticketId: number) => void
  clearRecentlyViewed: () => void

  // Dev flags (the DevPanel switches them). They are plain data here; see selectSkipClientValidation for the production guard
  simulateErrors: boolean
  setSimulateErrors: (value: boolean) => void
  skipClientValidation: boolean
  setSkipClientValidation: (value: boolean) => void
}

// Day 31 – Zustand: a store is a hook made by create(). The state and the functions that change it sit in ONE object, and
// set() merges the new values in, so there is no provider, no reducer and no action types
// Day 31 – persist middleware: saves the state to localStorage on every change and restores it when the app starts
export const useUiStore = create<UiState>()(
  persist(
    (set) => ({
      compactView: false,
      // Day 11 – functional updater, Zustand style: set() may receive a function of the current state
      toggleCompactView: () => set((state) => ({ compactView: !state.compactView })),

      recentlyViewed: [],
      // Newest first: put the id in front, drop its older position (no duplicates), keep the first five
      addRecentlyViewed: (ticketId) =>
        set((state) => ({
          recentlyViewed: [ticketId, ...state.recentlyViewed.filter((id) => id !== ticketId)].slice(0, RECENTLY_VIEWED_LIMIT),
        })),
      clearRecentlyViewed: () => set({ recentlyViewed: [] }),

      simulateErrors: false,
      setSimulateErrors: (value) => set({ simulateErrors: value }),
      skipClientValidation: false,
      setSkipClientValidation: (value) => set({ skipClientValidation: value }),
    }),
    {
      name: 'helpdesk.ui',
      // Only data is saved. The functions are recreated by the code above on every start
      partialize: (state) => ({
        compactView: state.compactView,
        recentlyViewed: state.recentlyViewed,
        simulateErrors: state.simulateErrors,
        skipClientValidation: state.skipClientValidation,
      }),
    },
  ),
)

// Day 31 – selector: a function that picks ONE value from the store. A component that selects `compactView` re-renders only when
// compactView changes, not when a ticket is added to recentlyViewed. (Without a selector it would re-render on every change.)
// `import.meta.env.DEV` is false in a production build, so a leftover saved value can never switch validation off there
export const selectSkipClientValidation = (state: UiState): boolean => import.meta.env.DEV && state.skipClientValidation
