# Accel Sphere

Accel Sphere is an AI learning navigator that understands a learner's goal,
identifies the knowledge gaps standing in the way, and creates the most direct
personalized path toward mastery.

## Setup

1. Copy `.env.example` to `.env.local` and fill in only the services you use.
2. Install dependencies with `npm install`.
3. Set `DATABASE_URL` for runtime access and `DIRECT_URL` for migrations in
   `.env.local`.
4. Review and apply the checked-in migrations with
   `npm run prisma:migrate:deploy`.
5. Start the app with `npm run dev`.

## Supabase Auth

The `/signup` and `/signin` pages use Supabase email/password authentication.
Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` in `.env.local`,
then enable the email provider in the Supabase Auth dashboard. If email
confirmation is enabled, configure the project's Site URL to point to the app
and allow `/auth/callback` as a redirect URL. Authentication uses Supabase's
cookie-based PKCE flow so the TanStack Start server routes can protect `/app`
and other learner operations.

## Learner data

The authenticated dashboard now supports learner-profile onboarding and goal
creation. Application tables are accessed only through server-side Prisma; the
checked-in migration enables RLS without direct Data API policies. Do not place
`DATABASE_URL` or `DIRECT_URL` in client-visible environment variables.

After applying the database migrations, create the private PDF bucket with:

```bash
npm run supabase:storage:setup
```

The command requires `VITE_SUPABASE_URL` and the server-only
`SUPABASE_SECRET_KEY`. PDF objects are limited to 6 MB, stored under the
authenticated learner ID, and protected by the Storage policies in the source
migration.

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

## Personalized learning path

The authenticated MVP supports the complete web journey: goal and learner
context, text/PDF evidence, a persisted adaptive diagnostic, root-cause
findings, an animated accessible learning map, structured generated modules,
text exercises/projects, reflection or teach-back, and rubric-based revision
feedback. AI operations use versioned prompts and Zod structured outputs;
learner documents and answers are treated as untrusted evidence and are never
included in analytics events.

To create the two demo fixtures after signing up a demo learner, open Supabase
Dashboard → Authentication → Users, copy that learner's **User UID** into
`DEMO_USER_ID` in `.env.local`, and run:

```bash
npm run demo:seed
```

This creates distinct calculus-readiness and backend-engineering goals with
plain-text evidence. Continue each fixture through the UI so the live OpenAI
configuration generates materially different diagnostics and maps.

## Netlify deployment

1. Create a Supabase project and configure Auth redirect URLs for the Netlify
   production URL and deploy previews.
2. Set every value from `.env.example` in Netlify. Keep `DATABASE_URL`,
   `DIRECT_URL`, `SUPABASE_SECRET_KEY`, and `OPENAI_API_KEY` server-only.
3. Run `npm run prisma:migrate:deploy` against the production project, then
   `npm run supabase:storage:setup` once.
4. Deploy using the checked-in `netlify.toml`; the Nitro Netlify preset is set
   by the build environment.
5. Verify signup, PDF upload, diagnostic resume, reduced-motion map rendering,
   module reopening, duplicate submission handling, request IDs, Sentry, and
   PostHog events in the deployed environment.

No separate application server or Mastra server is deployed. TanStack Start
server handlers run with the Netlify deployment, Prisma connects to Supabase
Postgres, and Supabase remains the Auth and private Storage provider.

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
