import type { TicketStatus } from '../types/api';

export const StatusBadge = ({ status }: { status: TicketStatus }) => {
  return <span className={`badge badge-${status.toLowerCase()}`}>{status}</span>;
};
