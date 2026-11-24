# MamaCare Connect repository instructions

## Product

- MamaCare Connect is a safety-focused marketplace connecting families with verified helpers for non-medical household, childcare, and family-support services.
- Do not represent helpers as healthcare professionals, generate medical recommendations, or frame services as medical care.

## Architecture

- Keep the repository split into `client/` and `server/`; do not merge frontend and backend concerns.
- Client: React, strict TypeScript, Vite, React Router, plain CSS, and Zod. TanStack Query and React Hook Form are available for connected feature modules when needed.
- Server: Node.js, strict TypeScript, Express, PostgreSQL, Prisma, JWT, and Zod.
- Organize new server behavior under `server/src/modules/<feature>/` for domain logic and schemas, with REST routers under `server/src/routes/`.
- Organize connected client behavior under `client/src/features/<feature>/`; route-level screens belong under `client/src/pages/`, shared UI under `client/src/components/`, layouts under `client/src/layouts/`, and route definitions under `client/src/router/`.
- Use the existing shared `AppError` and Express error middleware. Do not send stack traces or database details to clients in production.

## TypeScript and style

- Preserve strict TypeScript settings, including `exactOptionalPropertyTypes`, `noUncheckedIndexedAccess`, and unused checks.
- Prefer explicit types for public APIs and domain boundaries; avoid `any` and unnecessary casts.
- Use `.js` extensions for relative imports inside server ESM TypeScript files.
- Follow the repository Prettier style: single quotes, no semicolons, trailing commas, 100-character print width.
- Prefer small reusable functions and keep request handlers thin; put business rules in module services.
- Keep controllers and route handlers small and thin. Place business logic in service modules, functions, or service classes.
- Use clear, descriptive names and prefer small reusable functions.
- Validate every API, route, query, cookie, and external input before it reaches business logic.
- Add accessible labels, loading, empty, error, disabled, and focus states to React forms and controls.
- Use keyboard-friendly controls and preserve logical focus order.

## Environment and secrets

- Never hardcode passwords, JWT secrets, database credentials, tokens, or production values.
- Add variable names to the relevant `.env.example`, validate server variables in `server/src/lib/env.ts`, and validate `VITE_` variables in `client/src/lib/env.ts`.
- Do not expose server secrets through `VITE_` variables.
- Keep `.env` and build output files ignored.

## Database and Prisma

- Edit `server/prisma/schema.prisma` for persistent model changes and add a sequential migration under `server/prisma/migrations/`.
- Run `npm run prisma:generate` after schema changes.
- Do not rewrite applied migrations; add forward migrations when deployed history may exist.
- Import the shared Prisma instance from `server/src/lib/prisma.ts`; do not create additional long-lived `PrismaClient` instances.
- Use `Decimal` for rates and monetary totals. Convert Prisma decimals to numbers only at the HTTP serialization boundary.
- Use transactions for booking creation, schedule overlap checks, status transitions, status history, notifications, and all multi-step financial operations.
- Add indexes for ownership, lookup, filtering, and schedule-overlap query paths.

## Authentication and authorization

- Roles are `FAMILY`, `HELPER`, and `ADMIN`.
- Public registration may create only `FAMILY` or `HELPER`; never permit self-assignment of `ADMIN`.
- Hash passwords and keep generic login failure messages that do not reveal account existence.
- Use access tokens with `authenticate` and `authorize(...)`; role and ownership checks must be enforced server-side.
- Store access tokens only in React memory. Refresh tokens remain in HttpOnly cookies and are persisted only as hashes.
- Always exclude password hashes, private verification documents, emails, phone numbers, full addresses, and internal user IDs from public responses unless explicitly required by an owned/private endpoint.
- Prevent direct access to another user's private data through ownership checks and private response projections.
- Log sensitive administrative actions for later audit.

## Marketplace rules

- Helpers appear in marketplace search only while `approvalStatus` is `APPROVED` and the associated user is active.
- Profile edits must return a helper to approval review unless the profile remains suspended.
- Administrators alone may approve, reject, or suspend helper profiles.
- Do not approve incomplete profiles; a marketplace profile requires public biography/photo, city/postal area, rate, services, and availability.
- Preserve privacy projections when extending helper search or details.
- Keep identity-verification and background-check documents private; expose only allowed status fields.

## Booking rules

- Follow the explicit booking lifecycle: `PENDING → ACCEPTED/DECLINED/CANCELLED`, `ACCEPTED → IN_PROGRESS/CANCELLED`, and `IN_PROGRESS → COMPLETED`.
- Use the centralized transition policy; do not duplicate transition rules in React or route handlers.
- Reject bookings in the past and bookings outside helper availability.
- Prevent overlapping `ACCEPTED` or `IN_PROGRESS` helper bookings. Use helper-scoped transaction locks or equivalent concurrency protection during create/accept.
- Save the agreed service hourly rate and calculated subtotal on the booking; later helper rate edits must not alter existing bookings.
- Record every status transition in `BookingStatusHistory` and create participant notifications atomically with the status update.
- Accepted bookings require the configured cancellation notice; cancellation requires an audit reason.
- Never integrate or assume Stripe. Keep payment handling as mock status until a separate payment phase is approved.
- Never expose a family's full address before a booking is accepted.
- Only allow a family to review a booking it actually completed.

## React and API conventions

- Use plain CSS for the shared visual system and responsive behavior; do not introduce Tailwind classes into new initial UI code.
- Keep presentational landing, login, registration, and dashboard placeholder routes independent of authentication/API state until those features are explicitly connected.
- For connected features, use TanStack Query for server state, React Hook Form plus Zod for forms, and the shared auth context for current-user state.
- Send access tokens through `Authorization: Bearer <token>` and use `credentials: 'include'` for refresh-cookie auth requests.
- Keep protected pages behind `ProtectedRoute` and specify allowed roles when applicable.
- Parse error responses defensively and show clear loading, error, empty, and mutation states.
- Do not rely on client-side role checks for security; backend middleware remains authoritative.

## Tests and verification

- Add or update Vitest unit/integration tests for authentication, payments, bookings, validation, authorization, ownership, privacy, Prisma behavior, and workflow transitions.
- Test every valid and invalid booking status transition.
- Mock Prisma for unit tests where a live PostgreSQL database is not needed; use the existing `server/src/test/setup-env.ts` test environment.
- After code changes, run the relevant checks and include all checks for cross-cutting work:

```bash
cd server
npm test
npm run lint
npm run typecheck

cd ../client
npm run lint
npm run typecheck
```

- If Prisma schema changes, also run `npm run prisma:generate` and validate the migration before completion.

## Development workflow

Before making significant changes:

1. Explain the implementation plan.
2. Identify the files that will change.
3. Implement a small, reviewable unit.
4. Run relevant tests, linting, and type checking.
5. Summarize changes and any remaining risks.

Add tests for business-critical workflows, especially authentication, payments, authorization, privacy, helper approval, booking transitions, overlap prevention, notifications, and completion/review eligibility.
