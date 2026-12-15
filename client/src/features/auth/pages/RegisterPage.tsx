import { Card, PageHeader } from '../../../shared/components'
import styles from './AuthPage.module.css'

// Day 19 – routing: public route, rendered outside AppLayout so there's no navigation. Placeholder until Step 12
export default function RegisterPage() {
  return (
    <main className={styles.page}>
      <Card>
        <PageHeader title="Create an account" description="Placeholder page." />
      </Card>
    </main>
  )
}
