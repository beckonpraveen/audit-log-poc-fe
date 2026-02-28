import { Link, NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';

export const DashboardLayout = () => {
  const { username, logout } = useAuth();

  return (
    <div className="app-shell">
      <header className="topbar">
        <Link to="/" className="brand">
          Helpdesk Console
        </Link>
        <nav aria-label="Primary">
          <ul className="nav-links nav-links-main">
            <li>
              <NavLink to="/users" className={({ isActive }) => (isActive ? 'active' : '')}>
                Users
              </NavLink>
            </li>
            <li>
              <NavLink to="/tickets" className={({ isActive }) => (isActive ? 'active' : '')}>
                Tickets
              </NavLink>
            </li>
            <li className="nav-admin-group">
              <span className="nav-admin-title">Admin</span>
              <div className="nav-admin-links">
                <NavLink to="/admin/priorities" className={({ isActive }) => (isActive ? 'active' : '')}>
                  Priorities
                </NavLink>
                <NavLink to="/admin/impacts" className={({ isActive }) => (isActive ? 'active' : '')}>
                  Impacts
                </NavLink>
                <NavLink to="/admin/sla-rules" className={({ isActive }) => (isActive ? 'active' : '')}>
                  SLA Rules
                </NavLink>
                <NavLink to="/admin/audit-logs" className={({ isActive }) => (isActive ? 'active' : '')}>
                  Audit Logs
                </NavLink>
              </div>
            </li>
          </ul>
        </nav>
        <div className="topbar-right">
          <span className="muted" aria-label="Current user">
            {username}
          </span>
          <button type="button" className="btn btn-secondary" onClick={logout}>
            Logout
          </button>
        </div>
      </header>
      <main className="content">
        <Outlet />
      </main>
    </div>
  );
};
