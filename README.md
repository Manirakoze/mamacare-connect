# MamaCare Connect - Phase 1 Foundation

This repository contains the Phase 1 MVP foundation for MamaCare Connect.

## Stack

- Frontend: React + TypeScript + Vite + Tailwind CSS + React Router + TanStack Query
- Backend: Node.js + Express + TypeScript + Zod + JWT + Prisma
- Database: PostgreSQL (via Prisma)

## Repository Structure

- `client` - frontend application
- `server` - backend REST API

## Prerequisites

- Node.js 20+ (tested with newer versions)
- npm 10+
- PostgreSQL 15+ (or compatible)

## 1. Install Dependencies

```bash
cd client && npm install
cd ../server && npm install
```

## 2. Configure Environment Variables

Copy the example files and set values for your machine.

```bash
# from repository root
copy client\.env.example client\.env
copy server\.env.example server\.env
```

Required backend variables in `server/.env`:

- `NODE_ENV`
- `PORT`
- `DATABASE_URL`
- `JWT_SECRET`
- `CLIENT_ORIGIN`
- `ACCESS_TOKEN_TTL_MINUTES`
- `REFRESH_TOKEN_TTL_DAYS`

Required frontend variables in `client/.env`:

- `VITE_API_BASE_URL`

## 3. Prisma Setup

After setting `DATABASE_URL`, generate Prisma client and run migration:

```bash
cd server
npm run prisma:generate
npm run prisma:migrate -- --name init
```

## 4. Run the Apps

```bash
# backend (terminal 1)
cd server
npm run dev

# frontend (terminal 2)
cd client
npm run dev
```

- Frontend: http://localhost:5173
- Backend health check: http://localhost:4000/api/health

## 5. Lint and Type Check

```bash
cd client
npm run lint
npm run typecheck

cd ../server
npm run lint
npm run typecheck
```

## Implemented in Phase 1

- Strict TypeScript on both client and server
- Environment variable validation with clear startup errors
- Shared Express error-handling middleware
- API not-found handler with explicit route error messages
- Health-check endpoint at `GET /api/health`
- Basic responsive frontend layout with starter routes
- Authentication endpoints:
  - `POST /api/auth/register` - create a FAMILY or HELPER account
  - `POST /api/auth/login` - authenticate and receive an access token
  - `POST /api/auth/refresh` - rotate the HttpOnly refresh-token cookie
  - `POST /api/auth/logout` - revoke the current refresh token
  - `GET /api/auth/me` - retrieve the authenticated user

## Not Implemented Yet

- Payment features
- Full authentication and authorization workflows
- Production deployment configuration

Access tokens are sent as `Authorization: Bearer <token>`. Refresh tokens use an HttpOnly,
SameSite=Strict cookie and are persisted as hashes for revocation.
