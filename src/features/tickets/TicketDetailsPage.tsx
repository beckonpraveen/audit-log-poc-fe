import { FormEvent, Fragment, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useParams } from 'react-router-dom';
import { addTicketComment, deleteTicketComment, getTicketAuditLogs, getTicketById } from './ticketsApi';
import type { AuditLogItem } from '../../types/api';
import { useAuth } from '../../auth/AuthContext';
import { StatusBadge } from '../../components/StatusBadge';
import { useToast } from '../../components/ToastProvider';
import { formatDateTime, getErrorMessage } from '../../lib/utils';

const TICKET_DETAIL_QUERY_KEY = 'ticket';
const TICKET_AUDIT_QUERY_KEY = 'ticket-audit-logs';

const renderAuditData = (value: unknown): ReactNode => {
  if (value === null || value === undefined) {
    return <span className="muted">No data snapshot</span>;
  }

  if (typeof value !== 'object') {
    return <span>{String(value)}</span>;
  }

  if (Array.isArray(value)) {
    if (value.length === 0) {
      return <span className="muted">[]</span>;
    }

    return (
      <ul className="audit-tree">
        {value.map((item, index) => (
          <li key={`arr-${index}`}>{renderAuditData(item)}</li>
        ))}
      </ul>
    );
  }

  const entries = Object.entries(value as Record<string, unknown>);
  if (entries.length === 0) {
    return <span className="muted">{`{}`}</span>;
  }

  return (
    <ul className="audit-tree">
      {entries.map(([key, nested]) => (
        <li key={key}>
          <strong>{key}:</strong> {renderAuditData(nested)}
        </li>
      ))}
    </ul>
  );
};

const sortNewestFirst = (logs: AuditLogItem[]) => {
  return [...logs].sort((a, b) => new Date(b.changedAt).getTime() - new Date(a.changedAt).getTime());
};

export const TicketDetailsPage = () => {
  const params = useParams();
  const ticketId = Number(params.ticketId);
  const queryClient = useQueryClient();
  const { username } = useAuth();
  const { showToast } = useToast();
  const [commentText, setCommentText] = useState('');
  const [createdBy, setCreatedBy] = useState(username ?? '');
  const [commentError, setCommentError] = useState<string | null>(null);
  const [commentActionError, setCommentActionError] = useState<string | null>(null);

  const isValidTicketId = Number.isFinite(ticketId) && ticketId > 0;

  const ticketQuery = useQuery({
    queryKey: [TICKET_DETAIL_QUERY_KEY, ticketId],
    queryFn: () => getTicketById(ticketId),
    enabled: isValidTicketId,
  });

  const auditQuery = useQuery({
    queryKey: [TICKET_AUDIT_QUERY_KEY, ticketId],
    queryFn: () => getTicketAuditLogs(ticketId),
    enabled: isValidTicketId,
    select: sortNewestFirst,
  });

  const addCommentMutation = useMutation({
    mutationFn: () =>
      addTicketComment(ticketId, {
        commentText: commentText.trim(),
        createdBy: createdBy.trim() || username || undefined,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [TICKET_DETAIL_QUERY_KEY, ticketId] });
      queryClient.invalidateQueries({ queryKey: [TICKET_AUDIT_QUERY_KEY, ticketId] });
      setCommentText('');
      setCommentActionError(null);
      showToast({ message: 'Comment added', type: 'success' });
    },
    onError: (error) => {
      const message = getErrorMessage(error);
      setCommentActionError(message);
      showToast({ message, type: 'error' });
    },
  });

  const deleteCommentMutation = useMutation({
    mutationFn: (commentId: number) => deleteTicketComment(ticketId, commentId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [TICKET_DETAIL_QUERY_KEY, ticketId] });
      queryClient.invalidateQueries({ queryKey: [TICKET_AUDIT_QUERY_KEY, ticketId] });
      setCommentActionError(null);
      showToast({ message: 'Comment deleted', type: 'success' });
    },
    onError: (error) => {
      const message = getErrorMessage(error);
      setCommentActionError(message);
      showToast({ message, type: 'error' });
    },
  });

  const onCommentSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!commentText.trim()) {
      setCommentError('Comment text is required');
      return;
    }

    setCommentError(null);
    setCommentActionError(null);
    addCommentMutation.mutate();
  };

  const onDeleteComment = (commentId: number) => {
    if (!window.confirm('Delete this comment?')) return;
    setCommentActionError(null);
    deleteCommentMutation.mutate(commentId);
  };

  const isCommentBusy = addCommentMutation.isPending || deleteCommentMutation.isPending;

  const auditLogs = useMemo(() => auditQuery.data ?? [], [auditQuery.data]);

  if (!isValidTicketId) {
    return (
      <section className="card error">
        Invalid ticket ID. <Link to="/tickets">Back to tickets</Link>
      </section>
    );
  }

  if (ticketQuery.isLoading) {
    return (
      <section className="ticket-details-grid">
        <article className="card stack" aria-label="Ticket details loading">
          <div className="skeleton skeleton-title" />
          <div className="skeleton skeleton-line" />
          <div className="skeleton skeleton-line" />
          <div className="skeleton skeleton-line" />
        </article>
        <aside className="card stack" aria-label="Ticket activity loading">
          <div className="skeleton skeleton-title" />
          <div className="skeleton skeleton-line" />
          <div className="skeleton skeleton-line" />
          <div className="skeleton skeleton-line" />
        </aside>
      </section>
    );
  }

  if (ticketQuery.isError) {
    return (
      <section className="card error">
        {getErrorMessage(ticketQuery.error)} <Link to="/tickets">Back to tickets</Link>
      </section>
    );
  }

  const ticket = ticketQuery.data;
  if (!ticket) {
    return <section className="card">Loading ticket details...</section>;
  }

  return (
    <section className="stack">
      <div className="page-head">
        <h1>Ticket #{ticket.id}</h1>
        <div className="actions-row">
          <Link className="btn" to={`/tickets/${ticket.id}/edit`}>
            Edit
          </Link>
          <Link className="btn btn-secondary" to="/tickets">
            Back
          </Link>
        </div>
      </div>

      <div className="ticket-details-grid">
        <div className="stack">
          <article className="card stack">
            <h2>{ticket.title}</h2>
            <p>{ticket.description}</p>
            <div className="detail-grid">
              <p>
                <strong>Status:</strong> <StatusBadge status={ticket.status} />
              </p>
              <p>
                <strong>User:</strong> {ticket.userName || `#${ticket.userId}`}
              </p>
              <p>
                <strong>Priority:</strong> {ticket.priorityName || 'None'}
              </p>
              <p>
                <strong>Impact:</strong> {ticket.impactName || 'None'}
              </p>
              <p>
                <strong>SLA:</strong> {ticket.slaRuleName || 'No SLA'}
              </p>
            </div>
          </article>

          <article className="card stack">
            <h2>Comments</h2>

            <form className="stack" onSubmit={onCommentSubmit} noValidate>
              <label htmlFor="comment">Comment Text</label>
              <textarea
                id="comment"
                rows={3}
                value={commentText}
                onChange={(event) => setCommentText(event.target.value)}
                aria-invalid={Boolean(commentError)}
              />
              {commentError && <span className="field-error">{commentError}</span>}

              <label htmlFor="createdBy">Created By (optional)</label>
              <input
                id="createdBy"
                value={createdBy}
                onChange={(event) => setCreatedBy(event.target.value)}
                placeholder={username || 'agent username'}
              />

              {commentActionError && <p className="error">{commentActionError}</p>}

              <button type="submit" className="btn" disabled={isCommentBusy}>
                {addCommentMutation.isPending ? 'Adding...' : 'Add Comment'}
              </button>
            </form>

            {ticket.comments.length === 0 ? (
              <p className="muted">No comments yet.</p>
            ) : (
              <ul className="list">
                {ticket.comments.map((comment) => (
                  <li key={comment.id} className="list-item">
                    <div>
                      <p>{comment.commentText}</p>
                      <small className="muted">
                        {comment.createdBy} at {formatDateTime(comment.createdAt)}
                      </small>
                    </div>
                    <button
                      type="button"
                      className="btn btn-small btn-danger"
                      onClick={() => onDeleteComment(comment.id)}
                      disabled={deleteCommentMutation.isPending}
                    >
                      Delete
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </article>
        </div>

        <aside className="card stack" aria-label="Ticket activity feed">
          <h2>Activity Feed</h2>

          {auditQuery.isLoading && (
            <Fragment>
              <div className="skeleton skeleton-line" />
              <div className="skeleton skeleton-line" />
              <div className="skeleton skeleton-line" />
            </Fragment>
          )}

          {auditQuery.isError && <p className="error">{getErrorMessage(auditQuery.error)}</p>}

          {!auditQuery.isLoading && !auditQuery.isError && auditLogs.length === 0 && (
            <p className="muted">No activity yet for this ticket.</p>
          )}

          {!auditQuery.isLoading && !auditQuery.isError && auditLogs.length > 0 && (
            <ul className="timeline">
              {auditLogs.map((log) => (
                <li key={log.id} className="timeline-item timeline-card">
                  <p>
                    <strong>{log.operation}</strong> · {log.entityName} · by <strong>{log.actor}</strong>
                  </p>
                  <small className="muted">{formatDateTime(log.changedAt)}</small>
                  <div className="audit-data">{renderAuditData(log.data)}</div>
                </li>
              ))}
            </ul>
          )}
        </aside>
      </div>
    </section>
  );
};
