import { FormEvent, useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { login } from '../../auth/authApi';
import { useAuth } from '../../auth/AuthContext';
import { useToast } from '../../components/ToastProvider';
import { getErrorMessage } from '../../lib/utils';

type LoginForm = {
  username: string;
  password: string;
};

export const LoginPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { setAuth, isAuthenticated } = useAuth();
  const { showToast } = useToast();
  const [form, setForm] = useState<LoginForm>({ username: '', password: '' });
  const [errors, setErrors] = useState<Partial<LoginForm>>({});

  const mutation = useMutation({
    mutationFn: login,
    onSuccess: (data, variables) => {
      setAuth({ token: data.accessToken, username: variables.username });
      showToast({ message: 'Login successful', type: 'success' });
      const from = (location.state as { from?: { pathname?: string } } | null)?.from?.pathname ?? '/';
      navigate(from, { replace: true });
    },
    onError: (error) => {
      showToast({ message: getErrorMessage(error), type: 'error' });
    },
  });

  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  const validate = () => {
    const next: Partial<LoginForm> = {};
    if (!form.username.trim()) next.username = 'Username is required';
    if (!form.password.trim()) next.password = 'Password is required';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!validate()) return;
    mutation.mutate(form);
  };

  return (
    <div className="auth-screen">
      <form className="card auth-card" onSubmit={onSubmit} noValidate>
        <h1>Sign In</h1>
        <p className="muted">Use your Helpdesk account credentials.</p>

        <label htmlFor="username">Username</label>
        <input
          id="username"
          value={form.username}
          onChange={(event) => setForm((prev) => ({ ...prev, username: event.target.value }))}
          aria-invalid={Boolean(errors.username)}
        />
        {errors.username && <span className="field-error">{errors.username}</span>}

        <label htmlFor="password">Password</label>
        <input
          id="password"
          type="password"
          value={form.password}
          onChange={(event) => setForm((prev) => ({ ...prev, password: event.target.value }))}
          aria-invalid={Boolean(errors.password)}
        />
        {errors.password && <span className="field-error">{errors.password}</span>}

        <button type="submit" className="btn" disabled={mutation.isPending}>
          {mutation.isPending ? 'Signing in...' : 'Login'}
        </button>

        <p className="muted">
          New here? <Link to="/register">Create an account</Link>
        </p>
      </form>
    </div>
  );
};
