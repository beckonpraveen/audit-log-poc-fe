import { Link } from 'react-router-dom';

export const DashboardHome = () => {
  return (
    <section className="card">
      <h1>Helpdesk Dashboard</h1>
      <p className="muted">Manage users, tickets, comments, and ticket-level audit history.</p>
      <div className="actions-row">
        <Link className="btn" to="/users">
          Manage Users
        </Link>
        <Link className="btn btn-secondary" to="/tickets">
          Manage Tickets
        </Link>
      </div>
    </section>
  );
};
