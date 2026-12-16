import { useEffect, useRef } from 'react'

// Day 16 – custom hook: sets the browser tab title while the calling component is on screen. `undefined` = leave it alone
export function useDocumentTitle(title: string | undefined): void {
  // Day 15 – useRef: remembers the title from before this page touched it. A ref keeps its value between renders,
  // and changing it does NOT trigger a re-render (we only read it later, in the cleanup)
  const originalTitle = useRef(document.title)

  useEffect(() => {
    if (title !== undefined) document.title = title
  }, [title])

  // Day 17 – cleanup: runs when the component unmounts, so leaving the ticket puts the old title back
  useEffect(() => {
    const original = originalTitle.current
    return () => {
      document.title = original
    }
  }, [])
}
