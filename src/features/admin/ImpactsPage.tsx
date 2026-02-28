import { FormEvent, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { Impact, ImpactPayload } from '../../types/api';
import { createImpact, deleteImpact, getImpacts, updateImpact } from './impactsApi';
import { DataTable } from '../../components/DataTable';
import { Modal } from '../../components/Modal';
import { useToast } from '../../components/ToastProvider';
import { getErrorMessage } from '../../lib/utils';

const initialForm: ImpactPayload = {
  name: '',
  description: '',
  active: true,
};

export const ImpactsPage = () => {
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<Impact | null>(null);
  const [form, setForm] = useState<ImpactPayload>(initialForm);
  const [error, setError] = useState<string | null>(null);

  const impactsQuery = useQuery({ queryKey: ['impacts'], queryFn: getImpacts });

  const createMutation = useMutation({
    mutationFn: createImpact,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['impacts'] });
      queryClient.invalidateQueries({ queryKey: ['admin-audit-logs'] });
      showToast({ message: 'Impact created', type: 'success' });
      closeModal();
    },
    onError: (err) => showToast({ message: getErrorMessage(err), type: 'error' }),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: ImpactPayload }) => updateImpact(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['impacts'] });
      queryClient.invalidateQueries({ queryKey: ['tickets'] });
      queryClient.invalidateQueries({ queryKey: ['ticket'] });
      queryClient.invalidateQueries({ queryKey: ['admin-audit-logs'] });
      showToast({ message: 'Impact updated', type: 'success' });
      closeModal();
    },
    onError: (err) => showToast({ message: getErrorMessage(err), type: 'error' }),
  });

  const deleteMutation = useMutation({
    mutationFn: deleteImpact,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['impacts'] });
      queryClient.invalidateQueries({ queryKey: ['admin-audit-logs'] });
      showToast({ message: 'Impact deleted', type: 'success' });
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

  const openEdit = (item: Impact) => {
    setEditingItem(item);
    setForm({
      name: item.name,
      description: item.description ?? '',
      active: item.active,
    });
    setError(null);
    setIsModalOpen(true);
  };

  const onDelete = (item: Impact) => {
    if (!window.confirm(`Delete impact "${item.name}"?`)) return;
    deleteMutation.mutate(item.id);
  };

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!form.name.trim()) {
      setError('Name is required');
      return;
    }

    setError(null);
    const payload: ImpactPayload = {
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
      { key: 'name', header: 'Name', cell: (item: Impact) => item.name },
      {
        key: 'description',
        header: 'Description',
        cell: (item: Impact) => item.description || '-',
      },
      {
        key: 'active',
        header: 'Active',
        cell: (item: Impact) => (item.active ? 'Yes' : 'No'),
      },
      {
        key: 'actions',
        header: 'Actions',
        cell: (item: Impact) => (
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
        <h1>Impacts</h1>
        <button type="button" className="btn" onClick={openCreate}>
          Add Impact
        </button>
      </div>

      {impactsQuery.isLoading && <p className="card">Loading impacts...</p>}
      {impactsQuery.isError && <p className="card error">{getErrorMessage(impactsQuery.error)}</p>}
      {impactsQuery.data && (
        <DataTable columns={columns} rows={impactsQuery.data} rowKey={(item) => item.id} emptyText="No impacts configured." />
      )}

      <Modal title={editingItem ? 'Edit Impact' : 'Create Impact'} isOpen={isModalOpen} onClose={closeModal}>
        <form className="stack" onSubmit={onSubmit} noValidate>
          <label htmlFor="impact-name">Name</label>
          <input
            id="impact-name"
            value={form.name}
            onChange={(event) => setForm((prev) => ({ ...prev, name: event.target.value }))}
            aria-invalid={Boolean(error)}
          />

          <label htmlFor="impact-description">Description</label>
          <textarea
            id="impact-description"
            rows={3}
            value={form.description ?? ''}
            onChange={(event) => setForm((prev) => ({ ...prev, description: event.target.value }))}
          />

          <label className="check-row" htmlFor="impact-active">
            <input
              id="impact-active"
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
