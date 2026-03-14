# Payout Management MVP — Frontend

Next.js + MUI web application for managing vendor payouts with role-based workflows.

## Tech Stack

- Next.js 16, React 19, TypeScript
- MUI (Material UI) 7 + MUI Lab
- Sonner (toast notifications)
- Montserrat font

## Prerequisites

- Node.js 18+
- Backend API running at `http://localhost:4000` (see `mvp-be/README.md`)

## Setup & Run (under 5 minutes)

```bash
# 1. Install dependencies
npm install

# 2. Start development server
npm run dev
```

App runs at `http://localhost:3000`

## Environment Variables

No `.env` file required for local development. The API URL defaults to `http://localhost:4000`.

To override, create `.env.local`:

```
NEXT_PUBLIC_API_URL=http://localhost:4000
```

## Login Credentials

| Email              | Password | Role    | Access                          |
|--------------------|----------|---------|---------------------------------|
| ops@demo.com       | ops123   | OPS     | Vendors, create/submit payouts  |
| finance@demo.com   | fin123   | FINANCE | Approve/reject payouts          |

## Pages & Features

| Page         | Route             | Description                                      |
|--------------|-------------------|--------------------------------------------------|
| Login        | /login            | JWT authentication                                |
| Vendors      | /vendors          | Vendor list + add vendor modal (OPS only)         |
| Payouts      | /payouts          | Payout list with filters + inline actions + create modal |
| Payout Detail| /payouts/:id      | Detail view with audit trail timeline + action buttons  |

## Key Features

- **Role-based UI** — sidebar and actions adapt based on OPS/FINANCE role
- **Responsive sidebar** — permanent on desktop, hamburger menu on mobile
- **Modal forms** — vendor and payout creation via dialogs (no separate pages)
- **Inline actions** — Submit/Approve/Reject directly from the list page
- **Audit trail** — Timeline view of all payout state changes on detail page
- **Toast notifications** — Sonner toasts for all success/error actions
- **Profile flyout** — Avatar with role chip and sign out option

## Assumptions

- Backend must be running before starting the frontend
- JWT tokens are stored in localStorage
- Two user roles: OPS and FINANCE
- Payout workflow: Draft → Submitted → Approved/Rejected
- Vendors can only be managed by OPS users
