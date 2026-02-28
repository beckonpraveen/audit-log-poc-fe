import { FormEvent, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { SlaRule, SlaRulePayload } from '../../types/api';
import { getPriorities } from './prioritiesApi';
import { createSlaRule, deleteSlaRule, getSlaRules, updateSlaRule } from './slaRulesApi';
import { DataTable } from '../../components/DataTable';
import { Modal } from '../../components/Modal';
import { useToast } from '../../components/ToastProvider';
import { getErrorMessage } from '../../lib/utils';

type SlaRuleFormState = {
  name: string;
  description: string;
  priorityId: number | null;
  responseTimeMinutes: string;
  resolutionTimeMinutes: string;
  sortOrder: string;
  active: boolean;
};

const initialForm: SlaRuleFormState = {
  name: '',
  description: '',
  priorityId: null,
  responseTimeMinutes: '',
  resolutionTimeMinutes: '',
  sortOrder: '100',
  active: true,
};

const parsePositiveInt = (value: string): number | null => {
  if (!/^\d+$/.test(value.trim())) return null;
  const parsed = Number(value);
  if (!Number.isSafeInteger(parsed) || parsed <= 0) return null;
  return parsed;
};

const parseNonNegativeInt = (value: string): number | null => {
  if (!/^\d+$/.test(value.trim())) return null;
  const parsed = Number(value);
  if (!Number.isSafeInteger(parsed) || parsed < 0) return null;
  return parsed;
};

export const SlaRulesPage = () => {
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<SlaRule | null>(null);
  const [form, setForm] = useState<SlaRuleFormState>(initialForm);
  const [error, setError] = useState<string | null>(null);

  const prioritiesQuery = useQuery({ queryKey: ['priorities'], queryFn: getPriorities });
  const slaRulesQuery = useQuery({
    queryKey: ['sla-rules', 'ALL'],
    queryFn: () => getSlaRules(),
  });

  const invalidateAfterMutation = () => {
    queryClient.invalidateQueries({ queryKey: ['sla-rules'] });
    queryClient.invalidateQueries({ queryKey: ['tickets'] });
    queryClient.invalidateQueries({ queryKey: ['ticket'] });
    queryClient.invalidateQueries({ queryKey: ['admin-audit-logs'] });
  };

  const createMutation = useMutation({
    mutationFn: createSlaRule,
    onSuccess: () => {
      invalidateAfterMutation();
      showToast({ message: 'SLA rule created', type: 'success' });
      closeModal();
    },
    onError: (err) => showToast({ message: getErrorMessage(err), type: 'error' }),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: SlaRulePayload }) => updateSlaRule(id, payload),
    onSuccess: () => {
      invalidateAfterMutation();
      showToast({ message: 'SLA rule updated', type: 'success' });
      closeModal();
    },
    onError: (err) => showToast({ message: getErrorMessage(err), type: 'error' }),
  });

  const deleteMutation = useMutation({
    mutationFn: deleteSlaRule,
    onSuccess: () => {
      invalidateAfterMutation();
      showToast({ message: 'SLA rule deleted', type: 'success' });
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
    setForm({
      ...initialForm,
      priorityId: prioritiesQuery.data?.[0]?.id ?? null,
    });
    setError(null);
    setIsModalOpen(true);
  };

  const openEdit = (item: SlaRule) => {
    setEditingItem(item);
    setForm({
      name: item.name,
      description: item.description ?? '',
      priorityId: item.priorityId,
      responseTimeMinutes: String(item.responseTimeMinutes),
      resolutionTimeMinutes: String(item.resolutionTimeMinutes),
      sortOrder: String(item.sortOrder),
      active: item.active,
    });
    setError(null);
    setIsModalOpen(true);
  };

  const onDelete = (item: SlaRule) => {
    if (!window.confirm(`Delete SLA rule "${item.name}"?`)) return;
    deleteMutation.mutate(item.id);
  };

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!form.name.trim()) {
      setError('Name is required');
      return;
    }

    if (!form.priorityId) {
      setError('Priority is required');
      return;
    }

    const responseTimeMinutes = parsePositiveInt(form.responseTimeMinutes);
    if (!responseTimeMinutes) {
      setError('Response time must be a positive integer');
      return;
    }

    const resolutionTimeMinutes = parsePositiveInt(form.resolutionTimeMinutes);
    if (!resolutionTimeMinutes) {
      setError('Resolution time must be a positive integer');
      return;
    }

    const sortOrderText = form.sortOrder.trim() || '100';
    const sortOrder = parseNonNegativeInt(sortOrderText);
    if (sortOrder === null) {
      setError('Sort order must be a non-negative integer');
      return;
    }

    setError(null);
    const payload: SlaRulePayload = {
      name: form.name.trim(),
      description: form.description?.trim() ? form.description.trim() : null,
      priorityId: form.priorityId,
      responseTimeMinutes,
      resolutionTimeMinutes,
      sortOrder,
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
      { key: 'name', header: 'Name', cell: (item: SlaRule) => item.name },
      { key: 'priorityName', header: 'Priority', cell: (item: SlaRule) => item.priorityName },
      {
        key: 'responseTimeMinutes',
        header: 'Response (min)',
        cell: (item: SlaRule) => item.responseTimeMinutes,
      },
      {
        key: 'resolutionTimeMinutes',
        header: 'Resolution (min)',
        cell: (item: SlaRule) => item.resolutionTimeMinutes,
      },
      { key: 'sortOrder', header: 'Sort Order', cell: (item: SlaRule) => item.sortOrder },
      { key: 'active', header: 'Active', cell: (item: SlaRule) => (item.active ? 'Yes' : 'No') },
      {
        key: 'actions',
        header: 'Actions',
        cell: (item: SlaRule) => (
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
        <h1>SLA Rules</h1>
        <button type="button" className="btn" onClick={openCreate} disabled={!prioritiesQuery.data?.length}>
          Add SLA Rule
        </button>
      </div>

      {prioritiesQuery.isLoading && <p className="card">Loading priorities...</p>}
      {prioritiesQuery.isError && <p className="card error">{getErrorMessage(prioritiesQuery.error)}</p>}

      {slaRulesQuery.isLoading && <p className="card">Loading SLA rules...</p>}
      {slaRulesQuery.isError && <p className="card error">{getErrorMessage(slaRulesQuery.error)}</p>}
      {slaRulesQuery.data && (
        <DataTable columns={columns} rows={slaRulesQuery.data} rowKey={(item) => item.id} emptyText="No SLA rules configured." />
      )}

      <Modal title={editingItem ? 'Edit SLA Rule' : 'Create SLA Rule'} isOpen={isModalOpen} onClose={closeModal}>
        <form className="stack" onSubmit={onSubmit} noValidate>
          <label htmlFor="sla-rule-name">Name</label>
          <input
            id="sla-rule-name"
            value={form.name}
            onChange={(event) => setForm((prev) => ({ ...prev, name: event.target.value }))}
            aria-invalid={Boolean(error)}
          />

          <label htmlFor="sla-rule-description">Description</label>
          <textarea
            id="sla-rule-description"
            rows={3}
            value={form.description}
            onChange={(event) => setForm((prev) => ({ ...prev, description: event.target.value }))}
          />

          <label htmlFor="sla-rule-priority">Priority</label>
          <select
            id="sla-rule-priority"
            value={form.priorityId ?? ''}
            onChange={(event) =>
              setForm((prev) => ({
                ...prev,
                priorityId: event.target.value ? Number(event.target.value) : null,
              }))
            }
            aria-invalid={Boolean(error)}
          >
            <option value="">Select priority</option>
            {(prioritiesQuery.data ?? []).map((priority) => (
              <option key={priority.id} value={priority.id}>
                {priority.name}
              </option>
            ))}
          </select>

          <label htmlFor="sla-rule-response">Response Time (minutes)</label>
          <input
            id="sla-rule-response"
            type="number"
            min={1}
            step={1}
            value={form.responseTimeMinutes}
            onChange={(event) => setForm((prev) => ({ ...prev, responseTimeMinutes: event.target.value }))}
            aria-invalid={Boolean(error)}
          />

          <label htmlFor="sla-rule-resolution">Resolution Time (minutes)</label>
          <input
            id="sla-rule-resolution"
            type="number"
            min={1}
            step={1}
            value={form.resolutionTimeMinutes}
            onChange={(event) => setForm((prev) => ({ ...prev, resolutionTimeMinutes: event.target.value }))}
            aria-invalid={Boolean(error)}
          />

          <label htmlFor="sla-rule-sortOrder">Sort Order</label>
          <input
            id="sla-rule-sortOrder"
            type="number"
            min={0}
            step={1}
            value={form.sortOrder}
            onChange={(event) => setForm((prev) => ({ ...prev, sortOrder: event.target.value }))}
            placeholder="100"
          />

          <label className="check-row" htmlFor="sla-rule-active">
            <input
              id="sla-rule-active"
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
