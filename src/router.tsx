import { createBrowserRouter, Navigate } from 'react-router-dom';
import { ProtectedRoute } from './auth/ProtectedRoute';
import { LoginPage } from './features/auth/LoginPage';
import { RegisterPage } from './features/auth/RegisterPage';
import { UsersPage } from './features/users/UsersPage';
import { TicketsPage } from './features/tickets/TicketsPage';
import { TicketDetailsPage } from './features/tickets/TicketDetailsPage';
import { TicketEditPage } from './features/tickets/TicketEditPage';
import { DashboardHome } from './features/dashboard/DashboardHome';
import { DashboardLayout } from './components/Layout';
import { PrioritiesPage } from './features/admin/PrioritiesPage';
import { ImpactsPage } from './features/admin/ImpactsPage';
import { AdminAuditLogsPage } from './features/admin/AdminAuditLogsPage';
import { SlaRulesPage } from './features/admin/SlaRulesPage';

export const router = createBrowserRouter([
  { path: '/login', element: <LoginPage /> },
  { path: '/register', element: <RegisterPage /> },
  {
    path: '/',
    element: (
      <ProtectedRoute>
        <DashboardLayout />
      </ProtectedRoute>
    ),
    children: [
      { index: true, element: <DashboardHome /> },
      { path: 'users', element: <UsersPage /> },
      { path: 'tickets', element: <TicketsPage /> },
      { path: 'tickets/:ticketId', element: <TicketDetailsPage /> },
      { path: 'tickets/:ticketId/edit', element: <TicketEditPage /> },
      { path: 'admin/priorities', element: <PrioritiesPage /> },
      { path: 'admin/impacts', element: <ImpactsPage /> },
      { path: 'admin/sla-rules', element: <SlaRulesPage /> },
      { path: 'admin/audit-logs', element: <AdminAuditLogsPage /> },
    ],
  },
  { path: '*', element: <Navigate to="/" replace /> },
]);
