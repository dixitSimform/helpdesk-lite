import { useEffect, useState } from 'react'
import { getErrorMessage, isAbortError } from '../../../api/errors'
import { useAgents } from '../../agents/hooks/useAgents'
import type { Agent } from '../../agents/types'
import { commentsApi } from '../../comments/api/commentsApi'
import { CommentForm } from '../../comments/components/CommentForm'
import type { Comment } from '../../comments/types'
import { Badge, Card, EmptyState, ErrorState, Spinner } from '../../../shared/components'
import type { AsyncState } from '../../../shared/types'
import { findById } from '../../../shared/utils/array'
import { formatRelative } from '../../../shared/utils/format'
import { useTicketOutlet } from '../hooks/useTicketOutlet'
import styles from './TicketOverviewPage.module.css'

interface Settled {
  requestKey: string
  outcome: Exclude<AsyncState<Comment[]>, { status: 'loading' }>
}

// Day 19 – index route: shown at /tickets/:ticketId itself, inside TicketLayoutPage's <Outlet />
export default function TicketOverviewPage() {
  // Day 19 – the ticket comes from the layout's outlet context: no second request for it
  const { ticket } = useTicketOutlet()

  const [settled, setSettled] = useState<Settled | undefined>(undefined)
  const [reloadKey, setReloadKey] = useState(0)
  const requestKey = `${ticket.id}:${reloadKey}`

  useEffect(() => {
    // Day 17 – cleanup: cancel the request if the user leaves the tab or the ticket changes
    const controller = new AbortController()

    commentsApi
      .list(ticket.id, controller.signal)
      .then((comments) => setSettled({ requestKey, outcome: { status: 'success', data: comments } }))
      .catch((err: unknown) => {
        if (isAbortError(err)) return
        setSettled({ requestKey, outcome: { status: 'error', message: getErrorMessage(err) } })
      })

    return () => controller.abort()
  }, [ticket.id, requestKey])

  // Day 30 – the agents (only needed to show each author's role) are cached server state. Comments are NOT cached: they change
  // all the time and belong to one ticket, so this page keeps fetching them itself
  const agents = useAgents()

  // Day 18 – "loading" is derived: a stored result for an older request means we are still waiting. The first-ever visit also
  // waits for the agents, so the role badges don't pop in afterwards. If the agents fail, the comments show without roles
  const commentsState: AsyncState<Comment[]> =
    settled?.requestKey === requestKey ? settled.outcome : { status: 'loading' }
  const state: AsyncState<Comment[]> =
    commentsState.status === 'success' && agents.isLoading ? { status: 'loading' } : commentsState

  // Day 11 – updating state from a child: the form hands over the comment the SERVER created (it includes the author,
  // taken from the token), and it is appended to the list we already have, with no second GET.
  // Day 27 – the updater checks the stored result still answers THIS request, so a comment that arrives after
  // the user moved to another ticket (or reloaded the list) is not added to the wrong one
  function handleCommentCreated(comment: Comment) {
    setSettled((current) => {
      if (current?.requestKey !== requestKey || current.outcome.status !== 'success') return current
      // Day 1 – spread: a new array with the new comment last (the list is oldest first). The old one is never mutated
      return { requestKey, outcome: { status: 'success', data: [...current.outcome.data, comment] } }
    })
  }

  return (
    <>
      <Card title="Description">
        <p className={styles.description}>{ticket.description}</p>
      </Card>

      <section className={styles.comments} aria-labelledby="comments-heading">
        <h2 id="comments-heading" className={styles.heading}>
          Comments
        </h2>
        {state.status === 'loading' && <Spinner label="Loading comments…" />}
        {state.status === 'error' && (
          <ErrorState message={state.message} onRetry={() => setReloadKey((key) => key + 1)} />
        )}
        {state.status === 'success' && <CommentList comments={state.data} agents={agents.data ?? []} />}
        {/* Day 19 – key: a different ticket gets a fresh form, so a half-written comment never ends up on another ticket */}
        {state.status === 'success' && <CommentForm key={ticket.id} ticketId={ticket.id} onCreated={handleCommentCreated} />}
      </section>
    </>
  )
}

interface CommentListProps {
  comments: Comment[]
  agents: Agent[]
}

function CommentList({ comments, agents }: CommentListProps) {
  if (comments.length === 0) {
    return <EmptyState title="No comments yet" description="Comments added to this ticket will show up here." />
  }

  return (
    <ul className={styles.list}>
      {/* Day 13 – map + key: the comment id is stable and unique */}
      {comments.map((comment) => {
        // Day 7 – generic findById: the comment only has the author's id and name; the agents list adds the role
        const role = findById(agents, comment.authorId)?.role
        return (
          <li key={comment.id} className={styles.comment}>
            <header className={styles.commentHeader}>
              <strong>{comment.author.name}</strong>
              {role && <span className={styles.role}>{role}</span>}
              <time dateTime={comment.createdAt} className={styles.time}>
                {formatRelative(comment.createdAt)}
              </time>
              {/* Day 12 – conditional rendering with &&: only internal notes get the badge */}
              {comment.internal && <Badge tone="warning">Internal</Badge>}
            </header>
            <p className={styles.body}>{comment.body}</p>
          </li>
        )
      })}
    </ul>
  )
}
