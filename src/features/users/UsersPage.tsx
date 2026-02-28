import { FormEvent, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { User, UserPayload } from '../../types/api';
import { createUser, deleteUser, getUsers, updateUser } from './usersApi';
import { DataTable } from '../../components/DataTable';
import { Modal } from '../../components/Modal';
import { useToast } from '../../components/ToastProvider';
import { getErrorMessage } from '../../lib/utils';

const initialForm: UserPayload = { name: '', email: '' };
const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const UsersPage = () => {
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [form, setForm] = useState<UserPayload>(initialForm);
  const [errors, setErrors] = useState<Partial<UserPayload>>({});

  const usersQuery = useQuery({ queryKey: ['users'], queryFn: getUsers });

  const createMutation = useMutation({
    mutationFn: createUser,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      showToast({ message: 'User created', type: 'success' });
      closeModal();
    },
    onError: (error) => showToast({ message: getErrorMessage(error), type: 'error' }),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: UserPayload }) => updateUser(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      showToast({ message: 'User updated', type: 'success' });
      closeModal();
    },
    onError: (error) => showToast({ message: getErrorMessage(error), type: 'error' }),
  });

  const deleteMutation = useMutation({
    mutationFn: deleteUser,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      showToast({ message: 'User deleted', type: 'success' });
    },
    onError: (error) => showToast({ message: getErrorMessage(error), type: 'error' }),
  });

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingUser(null);
    setForm(initialForm);
    setErrors({});
  };

  const openCreate = () => {
    setEditingUser(null);
    setForm(initialForm);
    setErrors({});
    setIsModalOpen(true);
  };

  const openEdit = (user: User) => {
    setEditingUser(user);
    setForm({ name: user.name, email: user.email });
    setErrors({});
    setIsModalOpen(true);
  };

  const validate = () => {
    const next: Partial<UserPayload> = {};
    if (!form.name.trim()) next.name = 'Name is required';
    if (!form.email.trim()) next.email = 'Email is required';
    else if (!emailRegex.test(form.email)) next.email = 'Email format is invalid';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!validate()) return;

    if (editingUser) {
      updateMutation.mutate({ id: editingUser.id, payload: form });
      return;
    }
    createMutation.mutate(form);
  };

  const onDelete = (user: User) => {
    if (!window.confirm(`Delete user ${user.name}?`)) return;
    deleteMutation.mutate(user.id);
  };

  const columns = useMemo(
    () => [
      { key: 'id', header: 'ID', cell: (user: User) => user.id },
      { key: 'name', header: 'Name', cell: (user: User) => user.name },
      { key: 'email', header: 'Email', cell: (user: User) => user.email },
      {
        key: 'actions',
        header: 'Actions',
        cell: (user: User) => (
          <div className="actions-row">
            <button type="button" className="btn btn-small" onClick={() => openEdit(user)}>
              Edit
            </button>
            <button type="button" className="btn btn-small btn-danger" onClick={() => onDelete(user)}>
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
        <h1>Users</h1>
        <button type="button" className="btn" onClick={openCreate}>
          Add User
        </button>
      </div>

      {usersQuery.isLoading && <p className="card">Loading users...</p>}
      {usersQuery.isError && <p className="card error">{getErrorMessage(usersQuery.error)}</p>}

      {usersQuery.data && (
        <DataTable columns={columns} rows={usersQuery.data} rowKey={(user) => user.id} emptyText="No users found." />
      )}

      <Modal title={editingUser ? 'Edit User' : 'Create User'} isOpen={isModalOpen} onClose={closeModal}>
        <form className="stack" onSubmit={onSubmit} noValidate>
          <label htmlFor="name">Name</label>
          <input
            id="name"
            value={form.name}
            onChange={(event) => setForm((prev) => ({ ...prev, name: event.target.value }))}
            aria-invalid={Boolean(errors.name)}
          />
          {errors.name && <span className="field-error">{errors.name}</span>}

          <label htmlFor="email">Email</label>
          <input
            id="email"
            type="email"
            value={form.email}
            onChange={(event) => setForm((prev) => ({ ...prev, email: event.target.value }))}
            aria-invalid={Boolean(errors.email)}
          />
          {errors.email && <span className="field-error">{errors.email}</span>}

          <button type="submit" className="btn" disabled={createMutation.isPending || updateMutation.isPending}>
            {createMutation.isPending || updateMutation.isPending ? 'Saving...' : 'Save'}
          </button>
        </form>
      </Modal>
    </section>
  );
};
