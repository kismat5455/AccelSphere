# Full-stack app starter

A neutral starter for building a typed React application with TanStack Start,
TanStack Router, TanStack Query, Supabase Auth, Prisma, PostgreSQL, and optional
DigitalOcean Spaces-compatible object storage.

## Setup

1. Copy `.env.example` to `.env.local` and fill in only the services you use.
2. Install dependencies with `npm install`.
3. Add Prisma models to `prisma/schema.prisma` and create the initial migration.
4. Start the app with `npm run dev`.

## Quality checks

```bash
npm run typecheck
npm run test
npm run audit:prod
npm run deps:unused
npm run deps:cruise
```

See `AGENTS.md` for repository architecture, validation, security, testing, and
UI implementation rules.
