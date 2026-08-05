# Accel Sphere

Accel Sphere is an AI learning navigator that understands a learner's goal,
identifies the knowledge gaps standing in the way, and creates the most direct
personalized path toward mastery.

## Setup

1. Copy `.env.example` to `.env.local` and fill in only the services you use.
2. Install dependencies with `npm install`.
3. Add Prisma models to `prisma/schema.prisma` and create the initial migration.
4. Start the app with `npm run dev`.

## Supabase Auth

The `/signup` and `/signin` pages use Supabase email/password authentication.
Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` in `.env.local`,
then enable the email provider in the Supabase Auth dashboard. If email
confirmation is enabled, configure the project's Site URL to point to the app.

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
