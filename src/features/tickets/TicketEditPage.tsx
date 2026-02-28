import { FormEvent, useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useNavigate, useParams } from 'react-router-dom';
import type { TicketPayload, TicketStatus } from '../../types/api';
import { getUsers } from '../users/usersApi';
import { getPriorities } from '../admin/prioritiesApi';
import { getImpacts } from '../admin/impactsApi';
import { getTicketById, updateTicket } from './ticketsApi';
import { useToast } from '../../components/ToastProvider';
import { getErrorMessage } from '../../lib/utils';

const statusOptions: TicketStatus[] = ['OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'];

type TicketFormErrors = Partial<Record<'title' | 'description' | 'userId', string>>;

export const TicketEditPage = () => {
  const params = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const ticketId = Number(params.ticketId);
  const [form, setForm] = useState<TicketPayload | null>(null);
  const [errors, setErrors] = useState<TicketFormErrors>({});

  const isValidTicketId = Number.isFinite(ticketId) && ticketId > 0;

  const ticketQuery = useQuery({
    queryKey: ['ticket', ticketId],
    queryFn: () => getTicketById(ticketId),
    enabled: isValidTicketId,
  });

  const usersQuery = useQuery({ queryKey: ['users'], queryFn: getUsers });
  const prioritiesQuery = useQuery({ queryKey: ['priorities'], queryFn: getPriorities });
  const impactsQuery = useQuery({ queryKey: ['impacts'], queryFn: getImpacts });

  useEffect(() => {
    if (!ticketQuery.data) return;

    setForm({
      title: ticketQuery.data.title,
      description: ticketQuery.data.description,
      userId: ticketQuery.data.userId,
      status: ticketQuery.data.status,
      priorityId: ticketQuery.data.priorityId ?? null,
      impactId: ticketQuery.data.impactId ?? null,
    });
  }, [ticketQuery.data]);

  const updateMutation = useMutation({
    mutationFn: (payload: TicketPayload) => updateTicket(ticketId, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tickets'] });
      queryClient.invalidateQueries({ queryKey: ['ticket', ticketId] });
      queryClient.invalidateQueries({ queryKey: ['ticket-audit-logs', ticketId] });
      showToast({ message: 'Ticket updated', type: 'success' });
      navigate(`/tickets/${ticketId}`);
    },
    onError: (error) => {
      showToast({ message: getErrorMessage(error), type: 'error' });
    },
  });

  const validate = (): boolean => {
    if (!form) return false;

    const next: TicketFormErrors = {};
    if (!form.title.trim()) next.title = 'Title is required';
    if (!form.description.trim()) next.description = 'Description is required';
    if (!form.userId) next.userId = 'User is required';
    setErrors(next);

    return Object.keys(next).length === 0;
  };

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!form || !validate()) return;

    updateMutation.mutate({
      title: form.title.trim(),
      description: form.description.trim(),
      userId: form.userId,
      status: form.status,
      priorityId: form.priorityId ?? null,
      impactId: form.impactId ?? null,
    });
  };

  if (!isValidTicketId) {
    return (
      <section className="card error">
        Invalid ticket ID. <Link to="/tickets">Back to tickets</Link>
      </section>
    );
  }

  if (ticketQuery.isLoading || usersQuery.isLoading || prioritiesQuery.isLoading || impactsQuery.isLoading || !form) {
    return <section className="card">Loading ticket form...</section>;
  }

  if (ticketQuery.isError) {
    return (
      <section className="card error">
        {getErrorMessage(ticketQuery.error)} <Link to="/tickets">Back to tickets</Link>
      </section>
    );
  }

  if (usersQuery.isError || prioritiesQuery.isError || impactsQuery.isError) {
    return (
      <section className="card error">
        Failed to load ticket edit options.{' '}
        <button
          type="button"
          className="btn btn-small"
          onClick={() => {
            usersQuery.refetch();
            prioritiesQuery.refetch();
            impactsQuery.refetch();
          }}
        >
          Retry
        </button>
      </section>
    );
  }

  const ticket = ticketQuery.data;
  if (!ticket) {
    return <section className="card">Loading ticket data...</section>;
  }

  return (
    <section className="stack">
      <div className="page-head">
        <h1>Edit Ticket #{ticketId}</h1>
        <div className="actions-row">
          <Link className="btn btn-secondary" to={`/tickets/${ticketId}`}>
            Cancel
          </Link>
        </div>
      </div>

      <article className="card">
        <div className="detail-grid">
          <p>
            <strong>Current Priority:</strong> {ticket.priorityName || 'None'}
          </p>
          <p>
            <strong>Current Impact:</strong> {ticket.impactName || 'None'}
          </p>
          <p>
            <strong>Current SLA:</strong> {ticket.slaRuleName || 'No SLA'}
          </p>
        </div>
      </article>

      <form className="card stack" onSubmit={onSubmit} noValidate>
        <label htmlFor="title">Title</label>
        <input
          id="title"
          value={form.title}
          onChange={(event) => setForm((prev) => (prev ? { ...prev, title: event.target.value } : prev))}
          aria-invalid={Boolean(errors.title)}
        />
        {errors.title && <span className="field-error">{errors.title}</span>}

        <label htmlFor="description">Description</label>
        <textarea
          id="description"
          rows={4}
          value={form.description}
          onChange={(event) => setForm((prev) => (prev ? { ...prev, description: event.target.value } : prev))}
          aria-invalid={Boolean(errors.description)}
        />
        {errors.description && <span className="field-error">{errors.description}</span>}

        <label htmlFor="userId">User</label>
        <select
          id="userId"
          value={form.userId}
          onChange={(event) =>
            setForm((prev) => (prev ? { ...prev, userId: Number(event.target.value) } : prev))
          }
          aria-invalid={Boolean(errors.userId)}
        >
          <option value="">Select user</option>
          {(usersQuery.data ?? []).map((user) => (
            <option key={user.id} value={user.id}>
              {user.name}
            </option>
          ))}
        </select>
        {errors.userId && <span className="field-error">{errors.userId}</span>}

        <label htmlFor="priorityId">Priority</label>
        <select
          id="priorityId"
          value={form.priorityId ?? ''}
          onChange={(event) =>
            setForm((prev) =>
              prev
                ? {
                    ...prev,
                    priorityId: event.target.value ? Number(event.target.value) : null,
                  }
                : prev,
            )
          }
        >
          <option value="">None</option>
          {(prioritiesQuery.data ?? []).map((priority) => (
            <option key={priority.id} value={priority.id}>
              {priority.name}
            </option>
          ))}
        </select>

        <label htmlFor="impactId">Impact</label>
        <select
          id="impactId"
          value={form.impactId ?? ''}
          onChange={(event) =>
            setForm((prev) =>
              prev
                ? {
                    ...prev,
                    impactId: event.target.value ? Number(event.target.value) : null,
                  }
                : prev,
            )
          }
        >
          <option value="">None</option>
          {(impactsQuery.data ?? []).map((impact) => (
            <option key={impact.id} value={impact.id}>
              {impact.name}
            </option>
          ))}
        </select>

        <label htmlFor="status">Status</label>
        <select
          id="status"
          value={form.status}
          onChange={(event) =>
            setForm((prev) => (prev ? { ...prev, status: event.target.value as TicketStatus } : prev))
          }
        >
          {statusOptions.map((status) => (
            <option key={status} value={status}>
              {status}
            </option>
          ))}
        </select>

        <button type="submit" className="btn" disabled={updateMutation.isPending}>
          {updateMutation.isPending ? 'Saving...' : 'Save Changes'}
        </button>
      </form>
    </section>
  );
};
