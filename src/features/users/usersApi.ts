import { apiClient } from '../../lib/apiClient';
import type { User, UserPayload } from '../../types/api';

export const getUsers = async () => {
  const { data } = await apiClient.get<User[]>('/api/users');
  return data;
};

export const createUser = async (payload: UserPayload) => {
  const { data } = await apiClient.post<User>('/api/users', payload);
  return data;
};

export const updateUser = async (id: number, payload: UserPayload) => {
  const { data } = await apiClient.put<User>(`/api/users/${id}`, payload);
  return data;
};

export const deleteUser = async (id: number) => {
  await apiClient.delete(`/api/users/${id}`);
};
