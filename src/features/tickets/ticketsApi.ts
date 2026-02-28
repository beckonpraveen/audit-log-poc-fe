import { apiClient } from '../../lib/apiClient';
import type { AuditLogItem, CreateTicketCommentRequest, Ticket, TicketPayload } from '../../types/api';

export const getTickets = async (userId?: number) => {
  const { data } = await apiClient.get<Ticket[]>('/api/tickets', {
    params: userId ? { userId } : undefined,
  });
  return data;
};

export const getTicketById = async (id: number) => {
  const { data } = await apiClient.get<Ticket>(`/api/tickets/${id}`);
  return data;
};

export const createTicket = async (payload: TicketPayload) => {
  const { data } = await apiClient.post<Ticket>('/api/tickets', payload);
  return data;
};

export const updateTicket = async (id: number, payload: TicketPayload) => {
  const { data } = await apiClient.put<Ticket>(`/api/tickets/${id}`, payload);
  return data;
};

export const deleteTicket = async (id: number) => {
  await apiClient.delete(`/api/tickets/${id}`);
};

export const addTicketComment = async (ticketId: number, payload: CreateTicketCommentRequest) => {
  const { data } = await apiClient.post<Ticket>(`/api/tickets/${ticketId}/comments`, payload);
  return data;
};

export const deleteTicketComment = async (ticketId: number, commentId: number) => {
  const { data } = await apiClient.delete<Ticket>(`/api/tickets/${ticketId}/comments/${commentId}`);
  return data;
};

export const getTicketAuditLogs = async (ticketId: number) => {
  const { data } = await apiClient.get<AuditLogItem[]>(`/api/tickets/${ticketId}/audit-logs`);
  return data;
};
