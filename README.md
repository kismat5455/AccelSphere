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

## Mastra AI

The authenticated `POST /api/ai/learning-navigator` endpoint uses a stateless
Mastra agent to provide learning guidance. Add these server-only values to
`.env.local`:

```bash
OPENAI_API_KEY=your-openai-api-key
MASTRA_MODEL=openai/gpt-5-mini
```

Node.js 22.13 or later is required by Mastra. The regular app runtime invokes
the registered agent directly; no standalone Mastra server is exposed in
production.

For local agent development, launch the Mastra Playground on
`http://localhost:4111`:

```bash
npm run mastra:dev
```

Use `npm run mastra:build` to verify the standalone development entry point.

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
