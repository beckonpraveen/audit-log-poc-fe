import { FormEvent, useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { register } from '../../auth/authApi';
import { useAuth } from '../../auth/AuthContext';
import { useToast } from '../../components/ToastProvider';
import { getErrorMessage } from '../../lib/utils';

type RegisterForm = {
  username: string;
  email: string;
  password: string;
};

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const RegisterPage = () => {
  const navigate = useNavigate();
  const { setAuth, isAuthenticated } = useAuth();
  const { showToast } = useToast();
  const [form, setForm] = useState<RegisterForm>({ username: '', email: '', password: '' });
  const [errors, setErrors] = useState<Partial<RegisterForm>>({});

  const mutation = useMutation({
    mutationFn: register,
    onSuccess: (data) => {
      setAuth({ token: data.accessToken, username: form.username });
      showToast({ message: 'Registration successful', type: 'success' });
      navigate('/', { replace: true });
    },
    onError: (error) => {
      showToast({ message: getErrorMessage(error), type: 'error' });
    },
  });

  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  const validate = () => {
    const next: Partial<RegisterForm> = {};
    if (!form.username.trim()) next.username = 'Username is required';
    if (!form.email.trim()) next.email = 'Email is required';
    else if (!emailRegex.test(form.email)) next.email = 'Email format is invalid';
    if (!form.password.trim()) next.password = 'Password is required';
    else if (form.password.length < 8) next.password = 'Password must be at least 8 characters';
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
        <h1>Create Account</h1>
        <p className="muted">Register a Helpdesk agent account.</p>

        <label htmlFor="username">Username</label>
        <input
          id="username"
          value={form.username}
          onChange={(event) => setForm((prev) => ({ ...prev, username: event.target.value }))}
          aria-invalid={Boolean(errors.username)}
        />
        {errors.username && <span className="field-error">{errors.username}</span>}

        <label htmlFor="email">Email</label>
        <input
          id="email"
          type="email"
          value={form.email}
          onChange={(event) => setForm((prev) => ({ ...prev, email: event.target.value }))}
          aria-invalid={Boolean(errors.email)}
        />
        {errors.email && <span className="field-error">{errors.email}</span>}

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
          {mutation.isPending ? 'Creating account...' : 'Register'}
        </button>

        <p className="muted">
          Already have an account? <Link to="/login">Sign in</Link>
        </p>
      </form>
    </div>
  );
};
