import { FormEvent, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { Ticket, TicketPayload, TicketStatus } from '../../types/api';
import { createTicket, deleteTicket, getTickets } from './ticketsApi';
import { getUsers } from '../users/usersApi';
import { getPriorities } from '../admin/prioritiesApi';
import { getImpacts } from '../admin/impactsApi';
import { DataTable } from '../../components/DataTable';
import { Modal } from '../../components/Modal';
import { StatusBadge } from '../../components/StatusBadge';
import { useToast } from '../../components/ToastProvider';
import { getErrorMessage } from '../../lib/utils';

const statusOptions: TicketStatus[] = ['OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'];

const initialForm: TicketPayload = {
  title: '',
  description: '',
  userId: 0,
  priorityId: null,
  impactId: null,
  status: 'OPEN',
};

export const TicketsPage = () => {
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const [selectedUserId, setSelectedUserId] = useState<number | undefined>(undefined);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [form, setForm] = useState<TicketPayload>(initialForm);
  const [errors, setErrors] = useState<Partial<Record<keyof TicketPayload, string>>>({});

  const usersQuery = useQuery({ queryKey: ['users'], queryFn: getUsers });
  const prioritiesQuery = useQuery({ queryKey: ['priorities'], queryFn: getPriorities });
  const impactsQuery = useQuery({ queryKey: ['impacts'], queryFn: getImpacts });
  const ticketsQuery = useQuery({
    queryKey: ['tickets', selectedUserId],
    queryFn: () => getTickets(selectedUserId),
  });

  const createMutation = useMutation({
    mutationFn: createTicket,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tickets'] });
      queryClient.invalidateQueries({ queryKey: ['ticket'] });
      showToast({ message: 'Ticket created', type: 'success' });
      closeModal();
    },
    onError: (error) => showToast({ message: getErrorMessage(error), type: 'error' }),
  });

  const deleteMutation = useMutation({
    mutationFn: deleteTicket,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tickets'] });
      showToast({ message: 'Ticket deleted', type: 'success' });
    },
    onError: (error) => showToast({ message: getErrorMessage(error), type: 'error' }),
  });

  const closeModal = () => {
    setIsModalOpen(false);
    setForm(initialForm);
    setErrors({});
  };

  const openCreate = () => {
    setForm({ ...initialForm, userId: usersQuery.data?.[0]?.id ?? 0 });
    setErrors({});
    setIsModalOpen(true);
  };

  const validate = () => {
    const next: Partial<Record<keyof TicketPayload, string>> = {};
    if (!form.title.trim()) next.title = 'Title is required';
    if (!form.description.trim()) next.description = 'Description is required';
    if (!form.userId) next.userId = 'User is required';
    if (!form.status) next.status = 'Status is required';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!validate()) return;
    createMutation.mutate(form);
  };

  const onDelete = (ticket: Ticket) => {
    if (!window.confirm(`Delete ticket #${ticket.id}?`)) return;
    deleteMutation.mutate(ticket.id);
  };

  const columns = useMemo(
    () => [
      {
        key: 'id',
        header: 'ID',
        cell: (ticket: Ticket) => <Link to={`/tickets/${ticket.id}`}>#{ticket.id}</Link>,
      },
      { key: 'title', header: 'Title', cell: (ticket: Ticket) => ticket.title },
      { key: 'user', header: 'User', cell: (ticket: Ticket) => ticket.userName || `#${ticket.userId}` },
      { key: 'priority', header: 'Priority', cell: (ticket: Ticket) => ticket.priorityName || 'None' },
      { key: 'impact', header: 'Impact', cell: (ticket: Ticket) => ticket.impactName || 'None' },
      { key: 'sla', header: 'SLA', cell: (ticket: Ticket) => ticket.slaRuleName || 'No SLA' },
      { key: 'status', header: 'Status', cell: (ticket: Ticket) => <StatusBadge status={ticket.status} /> },
      {
        key: 'actions',
        header: 'Actions',
        cell: (ticket: Ticket) => (
          <div className="actions-row">
            <Link className="btn btn-small" to={`/tickets/${ticket.id}/edit`}>
              Edit
            </Link>
            <button type="button" className="btn btn-small btn-danger" onClick={() => onDelete(ticket)}>
              Delete
            </button>
          </div>
        ),
      },
    ],
    [],
  );

  return (
    <section className="stack">
      <div className="page-head wrap">
        <h1>Tickets</h1>
        <div className="actions-row">
          <label htmlFor="user-filter" className="inline-label">
            Filter by user
          </label>
          <select
            id="user-filter"
            value={selectedUserId ?? ''}
            onChange={(event) => setSelectedUserId(event.target.value ? Number(event.target.value) : undefined)}
          >
            <option value="">All users</option>
            {usersQuery.data?.map((user) => (
              <option key={user.id} value={user.id}>
                {user.name}
              </option>
            ))}
          </select>
          <button type="button" className="btn" onClick={openCreate} disabled={!usersQuery.data?.length}>
            Add Ticket
          </button>
        </div>
      </div>

      {ticketsQuery.isLoading && <p className="card">Loading tickets...</p>}
      {ticketsQuery.isError && <p className="card error">{getErrorMessage(ticketsQuery.error)}</p>}
      {ticketsQuery.data && (
        <DataTable
          columns={columns}
          rows={ticketsQuery.data}
          rowKey={(ticket) => ticket.id}
          emptyText="No tickets found for this filter."
        />
      )}

      <Modal title="Create Ticket" isOpen={isModalOpen} onClose={closeModal}>
        <form className="stack" onSubmit={onSubmit} noValidate>
          <label htmlFor="title">Title</label>
          <input
            id="title"
            value={form.title}
            onChange={(event) => setForm((prev) => ({ ...prev, title: event.target.value }))}
            aria-invalid={Boolean(errors.title)}
          />
          {errors.title && <span className="field-error">{errors.title}</span>}

          <label htmlFor="description">Description</label>
          <textarea
            id="description"
            value={form.description}
            onChange={(event) => setForm((prev) => ({ ...prev, description: event.target.value }))}
            aria-invalid={Boolean(errors.description)}
            rows={4}
          />
          {errors.description && <span className="field-error">{errors.description}</span>}

          <label htmlFor="ticket-user">User</label>
          <select
            id="ticket-user"
            value={form.userId || ''}
            onChange={(event) => setForm((prev) => ({ ...prev, userId: Number(event.target.value) }))}
            aria-invalid={Boolean(errors.userId)}
          >
            <option value="">Select user</option>
            {usersQuery.data?.map((user) => (
              <option key={user.id} value={user.id}>
                {user.name}
              </option>
            ))}
          </select>
          {errors.userId && <span className="field-error">{errors.userId}</span>}

          <label htmlFor="ticket-priority">Priority</label>
          <select
            id="ticket-priority"
            value={form.priorityId ?? ''}
            onChange={(event) =>
              setForm((prev) => ({
                ...prev,
                priorityId: event.target.value ? Number(event.target.value) : null,
              }))
            }
          >
            <option value="">None</option>
            {prioritiesQuery.data?.map((priority) => (
              <option key={priority.id} value={priority.id}>
                {priority.name}
              </option>
            ))}
          </select>

          <label htmlFor="ticket-impact">Impact</label>
          <select
            id="ticket-impact"
            value={form.impactId ?? ''}
            onChange={(event) =>
              setForm((prev) => ({
                ...prev,
                impactId: event.target.value ? Number(event.target.value) : null,
              }))
            }
          >
            <option value="">None</option>
            {impactsQuery.data?.map((impact) => (
              <option key={impact.id} value={impact.id}>
                {impact.name}
              </option>
            ))}
          </select>

          <label htmlFor="status">Status</label>
          <select
            id="status"
            value={form.status}
            onChange={(event) => setForm((prev) => ({ ...prev, status: event.target.value as TicketStatus }))}
            aria-invalid={Boolean(errors.status)}
          >
            {statusOptions.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
          {errors.status && <span className="field-error">{errors.status}</span>}

          <button type="submit" className="btn" disabled={createMutation.isPending}>
            {createMutation.isPending ? 'Saving...' : 'Save'}
          </button>
        </form>
      </Modal>
    </section>
  );
};
