import { useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import type { AdminAuditEntityName, AuditLogItem } from '../../types/api';
import { getAdminAuditLogs } from './adminAuditApi';
import { formatDateTime, getErrorMessage } from '../../lib/utils';

type AuditFilter = 'ALL' | AdminAuditEntityName;

const formatCompactObject = (value: unknown): string | null => {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;

  const obj = value as Record<string, unknown>;
  const id = obj.id;
  const name = obj.name;

  if (typeof id === 'number' && typeof name === 'string') {
    return `${name} (${id})`;
  }

  return null;
};

const renderValue = (value: unknown): ReactNode => {
  const compact = formatCompactObject(value);
  if (compact) {
    return compact;
  }

  if (value === null || value === undefined) {
    return 'null';
  }

  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
    return String(value);
  }

  return JSON.stringify(value);
};

const renderAuditData = (log: AuditLogItem) => {
  const data = log.data;
  if (!data) {
    return <p className="muted">No payload data</p>;
  }

  if (log.operation === 'UPDATE') {
    const updateEntries = Object.entries(data).filter(([, value]) => {
      if (!value || typeof value !== 'object' || Array.isArray(value)) {
        return false;
      }
      const maybeDelta = value as Record<string, unknown>;
      return 'old' in maybeDelta || 'new' in maybeDelta;
    });

    if (updateEntries.length > 0) {
      return (
        <ul className="audit-change-list">
          {updateEntries.map(([field, delta]) => {
            const diff = delta as { old?: unknown; new?: unknown };
            return (
              <li key={field}>
                <strong>{field}:</strong> {renderValue(diff.old)} {' -> '} {renderValue(diff.new)}
              </li>
            );
          })}
        </ul>
      );
    }
  }

  return (
    <details>
      <summary>View payload</summary>
      <pre className="code-block">{JSON.stringify(data, null, 2)}</pre>
    </details>
  );
};

export const AdminAuditLogsPage = () => {
  const [filter, setFilter] = useState<AuditFilter>('ALL');

  const query = useQuery({
    queryKey: ['admin-audit-logs', filter],
    queryFn: () => getAdminAuditLogs(filter === 'ALL' ? undefined : filter),
  });

  const sortedLogs = useMemo(() => {
    const items = query.data ?? [];
    return [...items].sort((a, b) => new Date(b.changedAt).getTime() - new Date(a.changedAt).getTime());
  }, [query.data]);

  return (
    <section className="stack">
      <div className="page-head wrap">
        <h1>Admin Audit Logs</h1>
        <div className="actions-row">
          <label htmlFor="admin-audit-filter" className="inline-label">
            Entity
          </label>
          <select
            id="admin-audit-filter"
            value={filter}
            onChange={(event) => setFilter(event.target.value as AuditFilter)}
          >
            <option value="ALL">All</option>
            <option value="Priority">Priority</option>
            <option value="Impact">Impact</option>
            <option value="SlaRule">SLA Rule</option>
          </select>
          <button type="button" className="btn btn-secondary" onClick={() => query.refetch()} disabled={query.isFetching}>
            {query.isFetching ? 'Refreshing...' : 'Refresh'}
          </button>
        </div>
      </div>

      {query.isLoading && <p className="card">Loading admin audit logs...</p>}

      {query.isError && (
        <article className="card stack error">
          <p>{getErrorMessage(query.error)}</p>
          <button type="button" className="btn" onClick={() => query.refetch()}>
            Retry
          </button>
        </article>
      )}

      {!query.isLoading && !query.isError && sortedLogs.length === 0 && (
        <p className="card muted">No admin audit activity yet.</p>
      )}

      {!query.isLoading && !query.isError && sortedLogs.length > 0 && (
        <ul className="timeline">
          {sortedLogs.map((log) => (
            <li key={log.id} className="timeline-item timeline-card stack">
              <p>
                <strong>{log.operation}</strong> · {log.entityName} #{log.entityId}
              </p>
              <small className="muted">
                {formatDateTime(log.changedAt)} · by {log.actor}
              </small>
              <div className="audit-data">{renderAuditData(log)}</div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
};
