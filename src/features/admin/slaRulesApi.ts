import { apiClient } from '../../lib/apiClient';
import type { SlaRule, SlaRulePayload } from '../../types/api';

export const getSlaRules = async (active?: boolean) => {
  const { data } = await apiClient.get<SlaRule[]>('/api/sla-rules', {
    params: typeof active === 'boolean' ? { active } : undefined,
  });
  return data;
};

export const createSlaRule = async (payload: SlaRulePayload) => {
  const { data } = await apiClient.post<SlaRule>('/api/sla-rules', payload);
  return data;
};

export const updateSlaRule = async (id: number, payload: SlaRulePayload) => {
  const { data } = await apiClient.put<SlaRule>(`/api/sla-rules/${id}`, payload);
  return data;
};

export const deleteSlaRule = async (id: number) => {
  await apiClient.delete(`/api/sla-rules/${id}`);
};
