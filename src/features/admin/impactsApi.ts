import { apiClient } from '../../lib/apiClient';
import type { Impact, ImpactPayload } from '../../types/api';

export const getImpacts = async () => {
  const { data } = await apiClient.get<Impact[]>('/api/impacts');
  return data;
};

export const createImpact = async (payload: ImpactPayload) => {
  const { data } = await apiClient.post<Impact>('/api/impacts', payload);
  return data;
};

export const updateImpact = async (id: number, payload: ImpactPayload) => {
  const { data } = await apiClient.put<Impact>(`/api/impacts/${id}`, payload);
  return data;
};

export const deleteImpact = async (id: number) => {
  await apiClient.delete(`/api/impacts/${id}`);
};
