# Helpdesk Frontend

Production-style React + TypeScript frontend for the Helpdesk backend API.

## Stack

- React + TypeScript
- Vite
- React Router
- Axios
- TanStack Query (React Query)
- Context API for auth state

## Features

- JWT auth (register/login)
- Token persistence via `localStorage`
- Axios auth interceptor (`Authorization: Bearer <token>`)
- Automatic auth reset + redirect on `401/403`
- Users CRUD
- Tickets CRUD with user filter
- Ticket detail view with comments CRUD and audit timeline
- Form validation with inline errors
- Loading/empty/error states
- Toast notifications
- Confirm before delete
- Responsive layout (mobile + desktop)

## Setup

1. Install dependencies:

```bash
npm install
```

2. Configure environment:

```bash
cp .env.example .env
```

3. Run dev server:

```bash
npm run dev
```

The app uses:

- `VITE_API_BASE_URL` (default: `http://localhost:8080`)

## API expectation

- Public endpoints:
  - `POST /api/auth/register`
  - `POST /api/auth/login`
- All other `/api/**` endpoints require a valid JWT Bearer token.
