import { Badge, Card, PageHeader } from '../shared/components'
import { formatDate } from '../shared/utils/format'
import { useAuth } from '../features/auth'
import { useTheme } from '../features/ui'
import { useUiStore } from '../stores/uiStore'
import styles from './SettingsPage.module.css'

// Day 9 – components: a page is just a component that a route renders
export default function SettingsPage() {
  // Day 29 – Context consumers: the profile comes from AuthContext, the theme from ThemeContext. No props, no fetching
  const { state: auth } = useAuth()
  const { theme, setTheme } = useTheme()
  // Day 31 – Zustand selectors: this page subscribes to compactView and its toggle only. The theme stayed in Context and
  // compactView went to Zustand on purpose: see docs/STATE-DECISIONS.md
  const compactView = useUiStore((state) => state.compactView)
  const toggleCompactView = useUiStore((state) => state.toggleCompactView)

  return (
    <>
      <PageHeader title="Settings" description="Your profile and how the app looks." />

      <div className={styles.sections}>
        <Card title="Profile">
          {/* Day 12 – conditional rendering: `user` exists only once the auth state is narrowed to 'signedIn' */}
          {auth.status === 'signedIn' && (
            <dl className={styles.profile}>
              <div>
                <dt>Name</dt>
                <dd>{auth.user.name}</dd>
              </div>
              <div>
                <dt>Email</dt>
                <dd>{auth.user.email}</dd>
              </div>
              <div>
                <dt>Role</dt>
                <dd>
                  <Badge tone={auth.user.role === 'admin' ? 'info' : 'neutral'}>{auth.user.role}</Badge>
                </dd>
              </div>
              <div>
                <dt>Member since</dt>
                <dd>{formatDate(auth.user.createdAt)}</dd>
              </div>
            </dl>
          )}
        </Card>

        <Card title="Appearance">
          {/* Day 13 – controlled input: the checkbox shows the context's value and asks the context to change it.
              Day 9 – accessibility: wrapping the input in its <label> connects them */}
          <div className={styles.options}>
            <label className={styles.option}>
              <input
                type="checkbox"
                checked={theme === 'dark'}
                onChange={(event) => setTheme(event.target.checked ? 'dark' : 'light')}
              />
              Dark theme
            </label>
            <label className={styles.option}>
              <input type="checkbox" checked={compactView} onChange={toggleCompactView} />
              Compact ticket cards
            </label>
          </div>
        </Card>
      </div>
    </>
  )
}
