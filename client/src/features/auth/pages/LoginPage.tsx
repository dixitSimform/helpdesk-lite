import { Card, PageHeader } from '../../../shared/components'
import styles from './AuthPage.module.css'

// Day 19 – routing: public route, rendered outside AppLayout so there's no navigation. Placeholder until Step 12
export default function LoginPage() {
  return (
    <main className={styles.page}>
      <Card>
        <PageHeader title="Sign in" description="Placeholder page." />
      </Card>
    </main>
  )
}
