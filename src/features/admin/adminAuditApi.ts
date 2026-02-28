import { apiClient } from '../../lib/apiClient';
import type { AdminAuditEntityName, AuditLogItem } from '../../types/api';

export const getAdminAuditLogs = async (entityName?: AdminAuditEntityName) => {
  const { data } = await apiClient.get<AuditLogItem[]>('/api/admin/audit-logs', {
    params: entityName ? { entityName } : undefined,
  });
  return data;
};
