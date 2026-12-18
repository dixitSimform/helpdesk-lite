import { useState } from 'react'
import { useNavigate } from 'react-router'
import { getErrorMessage, isApiError } from '../../../api/errors'
import { ConfirmButton } from '../../../shared/components'
import { useToast } from '../../ui'
import { useDeleteTicket } from '../hooks/ticketMutations'
import styles from './TicketControls.module.css'

interface DeleteTicketButtonProps {
  ticketId: number
}

export function DeleteTicketButton({ ticketId }: DeleteTicketButtonProps) {
  const navigate = useNavigate()
  const { showToast } = useToast()
  // Day 31 – the mutation tracks the request, so there is no isDeleting state to keep in sync. It also removes the ticket's cache
  // entries and invalidates the lists and the dashboard
  const deleteTicket = useDeleteTicket()
  const [error, setError] = useState<string | undefined>(undefined)

  // Day 24 – CRUD "delete": DELETE answers 204 with no body, so success just means "it didn't throw"
  async function handleDelete() {
    setError(undefined)
    try {
      await deleteTicket.mutateAsync(ticketId)
      // Day 20 – the ticket page no longer exists, so go to the list. Day 25 – the toast outlives this page, so it is still
      // on screen after the redirect (this component is unmounted by then)
      showToast('Ticket deleted')
      navigate('/tickets')
    } catch (err) {
      // Day 22 – 403 = signed in but not allowed. The user stays signed in; only this action is refused
      setError(isApiError(err) && err.status === 403 ? 'Only admins can delete tickets' : getErrorMessage(err))
    }
  }

  // Day 25 – disabled action: locked while the request runs, and after success too (we are leaving the page anyway)
  const isDeleting = deleteTicket.isPending || deleteTicket.isSuccess

  return (
    <div className={styles.delete}>
      <ConfirmButton confirmLabel="Click again to delete" onConfirm={handleDelete} disabled={isDeleting}>
        {isDeleting ? 'Deleting…' : 'Delete ticket'}
      </ConfirmButton>
      {error && (
        <p role="alert" className={styles.error}>
          {error}
        </p>
      )}
    </div>
  )
}
