export type TokenResponse = {
  accessToken: string;
  tokenType: string;
};

export type RegisterRequest = {
  username: string;
  email: string;
  password: string;
};

export type LoginRequest = {
  username: string;
  password: string;
};

export type User = {
  id: number;
  name: string;
  email: string;
};

export type UserPayload = {
  name: string;
  email: string;
};

export type Priority = {
  id: number;
  name: string;
  description?: string | null;
  active: boolean;
};

export type PriorityPayload = {
  name: string;
  description?: string | null;
  active: boolean;
};

export type Impact = {
  id: number;
  name: string;
  description?: string | null;
  active: boolean;
};

export type ImpactPayload = {
  name: string;
  description?: string | null;
  active: boolean;
};

export type SlaRule = {
  id: number;
  name: string;
  description?: string | null;
  priorityId: number;
  priorityName: string;
  responseTimeMinutes: number;
  resolutionTimeMinutes: number;
  sortOrder: number;
  active: boolean;
};

export type SlaRulePayload = {
  name: string;
  description?: string | null;
  priorityId: number;
  responseTimeMinutes: number;
  resolutionTimeMinutes: number;
  sortOrder: number;
  active: boolean;
};

export type AdminAuditEntityName = 'Priority' | 'Impact' | 'SlaRule';

export type TicketStatus = 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED';

export type TicketComment = {
  id: number;
  commentText: string;
  createdBy: string;
  createdAt: string;
};

export type Ticket = {
  id: number;
  title: string;
  description: string;
  status: TicketStatus;
  userId: number;
  userName: string;
  priorityId?: number | null;
  priorityName?: string | null;
  impactId?: number | null;
  impactName?: string | null;
  slaRuleId?: number | null;
  slaRuleName?: string | null;
  comments: TicketComment[];
};

export type TicketPayload = {
  title: string;
  description: string;
  userId: number;
  priorityId?: number | null;
  impactId?: number | null;
  status: TicketStatus;
};

export type CreateTicketCommentRequest = {
  commentText: string;
  createdBy?: string;
};

export type AuditOperation = 'CREATE' | 'UPDATE' | 'DELETE';

export type AuditLogItem = {
  id: number;
  entityName: string;
  entityId: string;
  parentEntityName: string | null;
  parentEntityId: string | null;
  operation: AuditOperation;
  changedAt: string;
  actor: string;
  data: Record<string, unknown> | null;
};
