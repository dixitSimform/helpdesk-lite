import { getErrorMessage } from '../../../api/errors'
import { useAgents } from '../../agents/hooks/useAgents'
import type { Agent } from '../../agents/types'
import { CommentForm } from '../../comments/components/CommentForm'
import type { Comment, CreateCommentRequest } from '../../comments/types'
import { Badge, Card, EmptyState, ErrorState, Spinner } from '../../../shared/components'
import { findById } from '../../../shared/utils/array'
import { formatRelative } from '../../../shared/utils/format'
import { useAddComment } from '../hooks/ticketMutations'
import { useTicketComments } from '../hooks/ticketQueries'
import { useTicketOutlet } from '../hooks/useTicketOutlet'
import styles from './TicketOverviewPage.module.css'

// Day 19 – index route: shown at /tickets/:ticketId itself, inside TicketLayoutPage's <Outlet />
export default function TicketOverviewPage() {
  // Day 19 – the ticket comes from the layout's outlet context: no second request for it
  const { ticket } = useTicketOutlet()

  // Day 31 – the comments are a query of their own, keyed by ticket id: leaving the tab and coming back shows them from the cache
  // at once (and refetches them, since they are stale after 30 s). Posting a comment invalidates this key (see useAddComment)
  const comments = useTicketComments(ticket.id)
  // Day 31 – the mutation sends the comment and invalidates this key, so the list redraws itself. The form no longer hands the
  // new comment up to this page (Step 19's `onCreated` callback is gone)
  const addComment = useAddComment(ticket.id)

  // The form only needs to know "did it work" (it resolves or rejects), not what the server answered
  async function handleAddComment(values: CreateCommentRequest): Promise<void> {
    await addComment.mutateAsync(values)
  }
  // Day 30 – the agents (only needed to show each author's role) stay on the hand-made cache of Step 23, for comparison
  const agents = useAgents()

  // Day 18 – "loading" is derived. The first-ever visit also waits for the agents, so the role badges don't pop in afterwards.
  // If the agents fail, the comments show without roles
  const isLoading = comments.isPending || (comments.isSuccess && agents.isLoading)

  return (
    <>
      <Card title="Description">
        <p className={styles.description}>{ticket.description}</p>
      </Card>

      <section className={styles.comments} aria-labelledby="comments-heading">
        <h2 id="comments-heading" className={styles.heading}>
          Comments
        </h2>
        {isLoading && <Spinner label="Loading comments…" />}
        {comments.isError && (
          <ErrorState message={getErrorMessage(comments.error)} onRetry={() => void comments.refetch()} />
        )}
        {comments.isSuccess && !isLoading && <CommentList comments={comments.data} agents={agents.data ?? []} />}
        {/* Day 19 – key: a different ticket gets a fresh form, so a half-written comment never ends up on another ticket */}
        {comments.isSuccess && !isLoading && <CommentForm key={ticket.id} onSubmit={handleAddComment} />}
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
