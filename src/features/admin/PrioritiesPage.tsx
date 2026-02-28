import { FormEvent, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { Priority, PriorityPayload } from '../../types/api';
import { createPriority, deletePriority, getPriorities, updatePriority } from './prioritiesApi';
import { DataTable } from '../../components/DataTable';
import { Modal } from '../../components/Modal';
import { useToast } from '../../components/ToastProvider';
import { getErrorMessage } from '../../lib/utils';

const initialForm: PriorityPayload = {
  name: '',
  description: '',
  active: true,
};

export const PrioritiesPage = () => {
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<Priority | null>(null);
  const [form, setForm] = useState<PriorityPayload>(initialForm);
  const [error, setError] = useState<string | null>(null);

  const prioritiesQuery = useQuery({ queryKey: ['priorities'], queryFn: getPriorities });

  const createMutation = useMutation({
    mutationFn: createPriority,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['priorities'] });
      queryClient.invalidateQueries({ queryKey: ['admin-audit-logs'] });
      showToast({ message: 'Priority created', type: 'success' });
      closeModal();
    },
    onError: (err) => showToast({ message: getErrorMessage(err), type: 'error' }),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: PriorityPayload }) => updatePriority(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['priorities'] });
      queryClient.invalidateQueries({ queryKey: ['tickets'] });
      queryClient.invalidateQueries({ queryKey: ['ticket'] });
      queryClient.invalidateQueries({ queryKey: ['admin-audit-logs'] });
      showToast({ message: 'Priority updated', type: 'success' });
      closeModal();
    },
    onError: (err) => showToast({ message: getErrorMessage(err), type: 'error' }),
  });

  const deleteMutation = useMutation({
    mutationFn: deletePriority,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['priorities'] });
      queryClient.invalidateQueries({ queryKey: ['admin-audit-logs'] });
      showToast({ message: 'Priority deleted', type: 'success' });
    },
    onError: (err) => showToast({ message: getErrorMessage(err), type: 'error' }),
  });

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingItem(null);
    setForm(initialForm);
    setError(null);
  };

  const openCreate = () => {
    setEditingItem(null);
    setForm(initialForm);
    setError(null);
    setIsModalOpen(true);
  };

  const openEdit = (item: Priority) => {
    setEditingItem(item);
    setForm({
      name: item.name,
      description: item.description ?? '',
      active: item.active,
    });
    setError(null);
    setIsModalOpen(true);
  };

  const onDelete = (item: Priority) => {
    if (!window.confirm(`Delete priority "${item.name}"?`)) return;
    deleteMutation.mutate(item.id);
  };

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!form.name.trim()) {
      setError('Name is required');
      return;
    }

    setError(null);
    const payload: PriorityPayload = {
      name: form.name.trim(),
      description: form.description?.trim() ? form.description.trim() : null,
      active: form.active,
    };

    if (editingItem) {
      updateMutation.mutate({ id: editingItem.id, payload });
      return;
    }

    createMutation.mutate(payload);
  };

  const columns = useMemo(
    () => [
      { key: 'name', header: 'Name', cell: (item: Priority) => item.name },
      {
        key: 'description',
        header: 'Description',
        cell: (item: Priority) => item.description || '-',
      },
      {
        key: 'active',
        header: 'Active',
        cell: (item: Priority) => (item.active ? 'Yes' : 'No'),
      },
      {
        key: 'actions',
        header: 'Actions',
        cell: (item: Priority) => (
          <div className="actions-row">
            <button type="button" className="btn btn-small" onClick={() => openEdit(item)}>
              Edit
            </button>
            <button type="button" className="btn btn-small btn-danger" onClick={() => onDelete(item)}>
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
      <div className="page-head">
        <h1>Priorities</h1>
        <button type="button" className="btn" onClick={openCreate}>
          Add Priority
        </button>
      </div>

      {prioritiesQuery.isLoading && <p className="card">Loading priorities...</p>}
      {prioritiesQuery.isError && <p className="card error">{getErrorMessage(prioritiesQuery.error)}</p>}
      {prioritiesQuery.data && (
        <DataTable
          columns={columns}
          rows={prioritiesQuery.data}
          rowKey={(item) => item.id}
          emptyText="No priorities configured."
        />
      )}

      <Modal title={editingItem ? 'Edit Priority' : 'Create Priority'} isOpen={isModalOpen} onClose={closeModal}>
        <form className="stack" onSubmit={onSubmit} noValidate>
          <label htmlFor="priority-name">Name</label>
          <input
            id="priority-name"
            value={form.name}
            onChange={(event) => setForm((prev) => ({ ...prev, name: event.target.value }))}
            aria-invalid={Boolean(error)}
          />

          <label htmlFor="priority-description">Description</label>
          <textarea
            id="priority-description"
            rows={3}
            value={form.description ?? ''}
            onChange={(event) => setForm((prev) => ({ ...prev, description: event.target.value }))}
          />

          <label className="check-row" htmlFor="priority-active">
            <input
              id="priority-active"
              type="checkbox"
              checked={form.active}
              onChange={(event) => setForm((prev) => ({ ...prev, active: event.target.checked }))}
            />
            Active
          </label>

          {error && <span className="field-error">{error}</span>}

          <button type="submit" className="btn" disabled={createMutation.isPending || updateMutation.isPending}>
            {createMutation.isPending || updateMutation.isPending ? 'Saving...' : 'Save'}
          </button>
        </form>
      </Modal>
    </section>
  );
};
