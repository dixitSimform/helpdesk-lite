import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'

export type Theme = 'light' | 'dark'

interface ThemeContextValue {
  theme: Theme
  setTheme: (theme: Theme) => void
}

const THEME_KEY = 'helpdesk.theme'

// Day 3 – try/catch: localStorage can throw (private mode, storage disabled), and a theme must never crash the app.
// Day 6 – narrowing: stored text is untrusted, so anything that is not exactly 'dark' falls back to 'light'
function readStoredTheme(): Theme {
  try {
    return localStorage.getItem(THEME_KEY) === 'dark' ? 'dark' : 'light'
  } catch {
    return 'light'
  }
}

function storeTheme(theme: Theme): void {
  try {
    localStorage.setItem(THEME_KEY, theme)
  } catch {
    // Ignore: the theme still works, it just won't survive a reload
  }
}

// Day 29 – Context: `undefined` is the "no provider above me" value, which useTheme() turns into a clear error
const ThemeContext = createContext<ThemeContextValue | undefined>(undefined)

// Day 29 – why theme suits Context: it is read far apart (Settings toggles it, <html> shows it), changes rarely,
// and is not server data. The colours themselves are CSS variables, so no component re-renders to "restyle" itself
export function ThemeProvider({ children }: { children: ReactNode }) {
  // Day 15 – lazy initial state: read localStorage once, on the first render
  const [theme, setThemeState] = useState<Theme>(readStoredTheme)

  // Day 17 – effect: keeping <html data-theme="…"> in step with the state is a side effect outside React.
  // global.css switches its colour variables on this attribute
  useEffect(() => {
    document.documentElement.dataset.theme = theme
  }, [theme])

  // Day 16 – useCallback: saving is part of "set", so every caller stores the choice without remembering to
  const setTheme = useCallback((next: Theme) => {
    setThemeState(next)
    storeTheme(next)
  }, [])

  // Day 15 – useMemo: the value only changes when `theme` does, so consumers don't re-render for unrelated reasons
  const value = useMemo(() => ({ theme, setTheme }), [theme, setTheme])

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}

// Day 16 – custom hook: components call useTheme() and never see `undefined`
// eslint-disable-next-line react/only-export-components -- the hook and its provider belong together
export function useTheme(): ThemeContextValue {
  const value = useContext(ThemeContext)
  if (!value) {
    throw new Error('useTheme must be used inside <ThemeProvider>')
  }
  return value
}
