import { apiClient } from '../../lib/apiClient';
import type { Priority, PriorityPayload } from '../../types/api';

export const getPriorities = async () => {
  const { data } = await apiClient.get<Priority[]>('/api/priorities');
  return data;
};

export const createPriority = async (payload: PriorityPayload) => {
  const { data } = await apiClient.post<Priority>('/api/priorities', payload);
  return data;
};

export const updatePriority = async (id: number, payload: PriorityPayload) => {
  const { data } = await apiClient.put<Priority>(`/api/priorities/${id}`, payload);
  return data;
};

export const deletePriority = async (id: number) => {
  await apiClient.delete(`/api/priorities/${id}`);
};
