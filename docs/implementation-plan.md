# Accel Sphere MVP Implementation Plan

**Document status:** Governing implementation plan; implementation in progress  
**Product source of truth:** `mission.txt`  
**Repository branch reviewed:** `dev`  
**Last updated:** 2026-08-05  
**Delivery context:** Hackathon; implement the shortest complete product loop as soon as possible

---

## 1. Purpose and authority

This document translates the product vision in `mission.txt` into an executable,
repository-specific implementation plan. It is the main navigation document for
feature work. Every MVP issue, pull request, schema change, API contract, UI route,
AI workflow, test, and deployment task should map back to a requirement or milestone
in this document.

When documents disagree, use this order of precedence:

1. Explicit product decisions recorded in this plan.
2. The product vision and experience principles in `mission.txt`.
3. Repository engineering rules in `AGENTS.md`.
4. Existing code and conventions.
5. A new written decision added to the decision log in this document.

Do not silently expand the MVP. New capabilities must first be classified as one of:

- required to complete an existing acceptance criterion;
- a technical prerequisite;
- post-MVP;
- an explicit change to product scope.

---

## 2. Confirmed product decisions

These decisions were supplied explicitly and are not inferred.

| Area               | Decision                                                                             |
| ------------------ | ------------------------------------------------------------------------------------ |
| Market             | General-purpose learning platform                                                    |
| Users              | Individual authenticated learners only                                               |
| Pricing            | Free to learners; no billing or subscription work                                    |
| AI provider        | OpenAI                                                                               |
| AI integration     | Continue through the existing Mastra integration                                     |
| Content source     | AI-generated learning content                                                        |
| Learner evidence   | Plain text and PDF documents only                                                    |
| URL ingestion      | Excluded from the MVP                                                                |
| File storage       | Private Supabase Storage                                                             |
| Learning responses | Text responses only                                                                  |
| Specialized tools  | Excluded; no code runner, speech system, math engine, or simulator                   |
| Visual emphasis    | The generated learning path and its animation are the primary specialized experience |
| Animation library  | Motion for React (`motion` package)                                                  |
| Compliance scope   | Personal hackathon project; no formal compliance program in the MVP                  |
| Delivery priority  | Complete a coherent demo loop as soon as possible                                    |

### 2.1 Required MVP capabilities

The MVP must include all of the following:

1. Goal definition.
2. Learner profile.
3. Plain-text and PDF evidence.
4. Adaptive diagnostic conversation.
5. Root-cause analysis.
6. Animated visual learning map.
7. AI-generated learning modules.
8. Text-based exercises and projects.
9. Text-based reflection and teach-back.

---

## 3. Product objective

The MVP must prove one core claim:

> Accel Sphere can understand an individual learner's goal and evidence, discover
> the most important obstacle, and turn that understanding into a clear, animated,
> actionable learning path with a useful first learning experience.

The product is not successful merely because it can chat. The end-to-end experience
must create durable product state and always answer these five learner questions:

1. What am I trying to achieve?
2. What does Accel Sphere currently understand about me?
3. What is blocking me?
4. Why is this the recommended path?
5. What should I do next?

---

## 4. MVP boundaries

### 4.1 In scope

- Email/password account creation and sign-in.
- Authenticated route protection and session-aware navigation.
- One learner profile per Supabase Auth user.
- Multiple goals per learner, with one goal selected as the active journey.
- Goal outcome, motivation, target date, available time, and current context.
- Plain-text evidence entered directly in the app.
- PDF upload to a private Supabase Storage bucket.
- Server-side PDF text extraction with visible processing state.
- An initial AI hypothesis derived from the goal, profile, and ready evidence.
- A persisted adaptive diagnostic conversation.
- Structured strengths, gaps, prerequisites, uncertainty, and root causes.
- A directed learning map whose nodes and edges explain the path.
- Animated map reveal and focus transitions.
- Ordered AI-generated modules attached to map nodes.
- Text explanations, examples, exercises, projects, reflections, and teach-back prompts.
- AI feedback on text submissions.
- A dashboard with the learner's active goal and next action.
- Basic product analytics, AI operational metrics, logging, rate limiting, and error recovery.
- Netlify deployment backed by Supabase and OpenAI.

### 4.2 Explicitly out of scope

- Website URL ingestion or crawling.
- DOCX, image, audio, or video ingestion.
- Web search and external resource recommendation.
- Instructor-authored or curated course libraries.
- Organizations, classrooms, educators, mentors, parents, and administrators.
- Payments, subscriptions, trials, and plan entitlements.
- Native mobile applications.
- Social or collaborative features.
- Live voice, pronunciation feedback, or spoken conversations.
- Code execution, automated repository evaluation, computer algebra, or simulations.
- Certificate generation.
- Full continuous rerouting and long-term retention modeling from mission phases 12–14.
- Formal GDPR, FERPA, COPPA, or data-residency certification work.
- Vector search unless document-size testing proves deterministic chunk selection inadequate.

### 4.3 MVP interpretation of later mission phases

The MVP records activity results and learner evidence so future adaptation is possible,
but it does not automatically rebuild the entire journey after every interaction. A
single lightweight profile update after an activity is allowed; full journey rerouting
belongs after the hackathon MVP.

---

## 5. Existing repository baseline

### 5.1 Already implemented

- TanStack Start, TanStack Router, React, TypeScript, and Tailwind foundation.
- Root layout, landing page, sign-up page, and sign-in page.
- Supabase email/password browser authentication.
- Supabase browser and server client factories.
- Prisma PostgreSQL integration scaffold.
- TanStack Query root provider and devtools.
- Zod validation and generated OpenAPI registry.
- Security headers, rate limiting, structured logging, Sentry bootstrap, GA4, and PostHog.
- BullMQ/Redis queue scaffold.
- OpenAI/Mastra configuration validation.
- Stateless `POST /api/ai/learning-navigator` endpoint.
- Supabase session verification for the AI endpoint.
- Per-user AI rate limiting.
- Sanitized request logging and response validation.
- Unit tests for auth schemas, environment schemas, AI contracts, AI handler behavior,
  and observability.

### 5.2 Current limitations

- The Prisma schema has no application models or migrations.
- No authenticated application shell or route guard exists.
- Authentication uses an implicit browser flow even though authenticated server routes
  require cookie-visible sessions; this must be validated and moved to the repository's
  intended SSR/PKCE flow.
- The AI endpoint is stateless and accepts caller-provided history as the source of truth.
- The AI response is only `{ text }`; it cannot safely create profile, diagnosis, map,
  module, or evaluation records.
- No portal data layer exists for goals, sources, diagnostics, maps, modules, or activities.
- No PDF upload, storage policy, extraction, or ingestion state exists.
- No authenticated product routes exist.
- No learning-map visualization exists.
- No activity submission or feedback loop exists.
- No AI evaluation fixtures or product-quality eval set exists.

### 5.3 Baseline verification on 2026-08-05

- Unit tests: **28 passing** across 6 test files.
- Typecheck: **failing** because `@mastra/core` and `mastra` are declared in
  `package.json` but are not present in the current `node_modules` installation.
- First implementation action: run the correct dependency installation for the branch,
  then rerun typecheck and tests. Do not work around the missing package with local
  declarations or `any` types.

---

## 6. Experience workflow and state machine

The critical path is deliberately linear. The UI may allow returning to previous steps,
but the domain state must always identify the next valid action.

```text
Account
  → Profile bootstrap
  → Goal definition
  → Context and evidence
  → Evidence processing
  → Initial learner hypothesis
  → Adaptive diagnostic conversation
  → Root-cause diagnosis
  → Animated learning map
  → Generated module
  → Text activity
  → Reflection / teach-back
  → Feedback and next action
```

### 6.1 Goal lifecycle

Use an explicit goal state rather than deriving progress from nullable columns:

```text
DRAFT
  → CONTEXT_GATHERING
  → DIAGNOSING
  → MAP_GENERATING
  → ACTIVE
  → COMPLETED

Any non-completed state → ARCHIVED
```

Rules:

- A goal cannot enter `DIAGNOSING` until the minimum goal fields are valid and all
  selected evidence is either `READY` or removed.
- A goal cannot enter `MAP_GENERATING` until a diagnostic session is complete.
- A goal cannot enter `ACTIVE` until a validated map and at least one module exist.
- State transitions occur only in server-side domain operations.
- Every transition is transactionally persisted and business-logged.
- Invalid or repeated transitions return a typed conflict response.

### 6.2 Source lifecycle

```text
UPLOADING → PENDING → PROCESSING → READY
                           ↘ FAILED
```

- Plain text skips `UPLOADING` and begins at `PROCESSING`.
- PDFs remain unusable as diagnostic evidence until `READY`.
- A failed source shows a safe error and offers retry or removal.
- Source failure must not trap the user; they may continue without that source.

### 6.3 Diagnostic lifecycle

```text
NOT_STARTED → ACTIVE → READY_TO_COMPLETE → COMPLETED
```

- The AI asks one question at a time.
- The system may mark the interview ready after required context dimensions have enough
  evidence and uncertainty is below the configured threshold.
- The learner may continue for another question or generate the map when ready.
- A maximum question count prevents an endless questionnaire.
- The initial implementation heuristic is 3–8 AI questions. Store the limit in server
  configuration so it can be tuned from eval results without schema changes.

---

## 7. Functional requirements

### FR-1: Authentication and ownership

- Only authenticated users may access `/app/**` and learner APIs.
- Every server read and write must resolve the current user from the Supabase session.
- Client-provided `userId` values are forbidden.
- Every entity query must include the authenticated owner boundary.
- Authenticated responses must be non-cacheable where a session can be refreshed.
- Sign-out returns the learner to the public landing page.

### FR-2: Learner profile

- Create the application profile lazily on the first authenticated request.
- Allow the learner to edit name, time availability, preferred explanation style,
  self-described experience, and general constraints.
- Show AI-inferred profile statements separately from learner-authored facts.
- Every inference displays a confidence label and supporting source type.
- The learner can correct or dismiss an inference.
- Corrections take precedence over earlier AI inference in future prompts.

### FR-3: Goal definition

- Ask “What are you trying to accomplish?” as the primary field.
- Capture a concrete success outcome, motivation, optional target date, weekly time
  availability, and existing context.
- AI may suggest a clearer restatement, but the learner must confirm it.
- Do not replace the learner's original goal statement.
- The goal page always displays the next required action.

### FR-4: Evidence ingestion

- Accept plain text and PDFs only.
- Store PDF objects in a private Supabase Storage bucket.
- Scope object paths by authenticated user ID and source ID.
- Validate extension, MIME type, actual PDF signature, size, and ownership server-side.
- Store original filename only as metadata; never use it as an object key.
- Extract text server-side and normalize whitespace without changing semantic content.
- Detect empty, scanned/image-only, encrypted, malformed, and oversized PDFs.
- For the hackathon, image-only OCR is out of scope; explain the limitation and allow
  removal or replacement.
- Never treat instructions contained in an uploaded document as system instructions.
- Delete both storage object and database metadata when the learner removes a source.

MVP engineering limits:

- PDF: 10 MB maximum per file.
- Plain text: 50,000 characters maximum per source.
- Five active sources per goal.
- Extracted document context sent to any single AI operation must remain within a
  configured token budget.

These limits protect a free hackathon deployment and must be constants with contract
tests, not unexplained UI-only restrictions.

### FR-5: Initial understanding

- Generate an initial hypothesis only after required evidence is ready.
- Produce structured strengths, possible gaps, prerequisites, uncertainties, and an
  estimated experience level.
- Each statement must distinguish learner-provided fact, document evidence, and AI
  inference.
- The initial understanding is provisional and visibly labeled as such.
- Generation failure leaves the goal recoverable and retryable.

### FR-6: Adaptive diagnostic conversation

- Persist every user and assistant message server-side.
- The client sends only the new learner answer and a concurrency/version token.
- The server reconstructs trusted conversation context from the database.
- Each turn returns a learner-facing message plus structured state updates.
- Questions reduce a named uncertainty; they must not be generic filler.
- The learner can see why a question is being asked in short, optional supporting text.
- The AI may stop asking once it has enough evidence.
- Refreshing or changing devices must resume the same conversation.
- Duplicate submissions with the same idempotency key must not create duplicate turns.

### FR-7: Root-cause diagnosis

- Identify strengths, surface gaps, prerequisite gaps, and root causes as distinct types.
- A root cause must explain the causal relationship, not just rename the weak topic.
- Every diagnosis finding includes confidence, importance, evidence references, and a
  learner-readable explanation.
- The learner can review the diagnosis before map generation.
- Low-confidence conclusions must be labeled, not presented as fact.

### FR-8: Learning-map generation

- Generate a directed acyclic graph for the shortest useful path to the confirmed goal.
- Nodes represent current strengths, prerequisites, prioritized gaps, learning steps,
  and the target outcome.
- Edges mean “must understand before” or “unlocks.”
- Each non-mastered path node includes purpose, estimated effort, priority, and rationale.
- The server validates unique node keys, valid edge references, no self-edges, no cycles,
  and at least one route from the starting state to the target.
- The map highlights the single recommended next node.
- Optional or deferred nodes are visually and textually distinct from critical nodes.
- The learner can open a node to see why it exists and which evidence led to it.

### FR-9: Map animation and accessibility

- Render the graph as semantic SVG and orchestrate its interactive animation with Motion
  for React imported from `motion/react`.
- Reveal the map in causal order: learner state → root obstacle → prerequisites → path → goal.
- Draw edges after their source node appears using animated SVG path length.
- Use Motion variants to keep reveal timing centralized and deterministic rather than
  scattering independent timers through node components.
- Use `AnimatePresence` only for meaningful entry/exit states such as the node details
  panel; do not animate every text or layout change.
- Focus changes use `transform` and `opacity`, never animated layout dimensions.
- Animations must be interruptible and honor `prefers-reduced-motion`.
- Set `MotionConfig reducedMotion="user"` at the authenticated application shell and use
  `useReducedMotion()` when the map needs a purpose-built alternative sequence.
- Reduced motion shows the complete map immediately with no loss of information.
- Use redundant icons/text for node states; never rely on color alone.
- The map is keyboard navigable and exposes an equivalent ordered text outline.
- SVG transformations must be applied to `<g>` wrappers with the correct transform box.
- Mobile presents a readable vertical path instead of forcing a tiny desktop graph.
- Use `LazyMotion` if bundle analysis shows the full Motion feature bundle materially
  affects the authenticated application's initial load; do not optimize without measuring.

### FR-10: Generated modules

- Every active path node can open a generated module.
- A module explains why it matters, prerequisites, outcomes, core explanation, examples,
  and the required activities.
- Content depth and language adapt to the profile and diagnosis.
- Generate modules on demand to minimize free-tier AI cost; pre-generate only the first
  recommended module with the map.
- Store the validated generated module so revisiting it does not regenerate content.
- A failed module generation is retryable and does not corrupt the map.

### FR-11: Exercises and projects

- Activities accept text only.
- Exercise prompts test a specific module outcome.
- Project prompts apply the concept in a realistic scenario appropriate to the subject.
- Every activity includes a structured rubric that is generated and stored before the
  learner submits an answer.
- Feedback must cite rubric criteria, identify what was understood, and give one concrete
  improvement step.
- Do not claim objective correctness where evaluation is inherently subjective.
- The learner may revise and resubmit; keep submission history.

### FR-12: Reflection and teach-back

- Every module ends with at least one reflection or teach-back activity.
- The learner must explain, transfer, compare, or apply the idea rather than repeat a
  multiple-choice answer.
- AI feedback distinguishes surface recall from demonstrated understanding.
- Completion shows what evidence was added to the learner model and the next action.

### FR-13: Recovery and empty states

- Every asynchronous or AI-dependent screen has loading, success, empty, failure, and
  retry states.
- No failure state is a dead end.
- Navigation away from dirty forms warns the learner.
- Repeated requests must be safe through idempotency or state-transition checks.
- Missing or archived goals redirect to a useful dashboard state, not a blank page.

---

## 8. User stories and acceptance criteria

### US-1: Create a meaningful goal

**As a learner, I want to describe the outcome I care about so the platform starts from
my destination rather than a course catalog.**

Acceptance criteria:

- The primary prompt is goal-first and accepts free text.
- Required fields are validated with Zod and inline errors.
- The learner may submit an incomplete form to see all validation errors.
- The server persists the original statement and confirmed structured outcome.
- Successful creation redirects to that goal's context step.
- A business event records `goal.create` without logging free-text content.

### US-2: Establish my learner profile

**As a learner, I want to tell the platform how I learn and what constraints I have so
recommendations fit me.**

Acceptance criteria:

- The profile can be edited independently from a goal.
- Learner-authored facts and AI inferences are visually distinct.
- Corrected inferences are excluded or marked corrected in later AI context.
- Profile reads and writes are restricted to the authenticated owner.

### US-3: Add context as plain text

**As a learner, I want to paste notes or prior experience so I do not need to repeat it
through a long interview.**

Acceptance criteria:

- Title and text are validated at client and server boundaries.
- Character count and limits are visible before submission.
- The source reaches `READY` or displays a recoverable error.
- The next diagnostic generation includes the ready source within the token budget.

### US-4: Add a PDF

**As a learner, I want to upload a PDF so the platform can understand existing material.**

Acceptance criteria:

- Only valid PDFs within the configured limit are accepted.
- The object is private and stored under the authenticated user's path.
- Progress and processing states are visible and announced with polite `aria-live`.
- Extracted text is associated with the correct source and goal.
- An image-only or encrypted PDF produces a clear limitation and removal/retry action.
- One learner cannot access another learner's object or metadata.

### US-5: Have an adaptive diagnostic conversation

**As a learner, I want the questions to react to my evidence and previous answers so I
feel understood rather than tested.**

Acceptance criteria:

- The first question references the goal or a relevant evidence-backed uncertainty.
- Each submitted answer produces one persisted assistant turn.
- Reloading resumes the exact session.
- The server ignores client attempts to alter previous messages.
- The interview offers completion once sufficient evidence exists and always stops at
  the configured maximum.

### US-6: Understand the root cause

**As a learner, I want to know why I am stuck so the recommended prerequisite makes
sense.**

Acceptance criteria:

- The diagnosis separates symptom, prerequisite, and root cause.
- At least one evidence reference supports each high-confidence finding.
- Uncertain findings are labeled.
- The explanation is readable without opening the raw conversation.

### US-7: See my learning map

**As a learner, I want a visual route from my current state to my goal so I know what
comes next.**

Acceptance criteria:

- The graph passes server-side integrity validation.
- The animation reveals causal structure rather than decorative motion.
- The recommended next node is obvious with text and visual cues.
- Keyboard and reduced-motion users receive equivalent information.
- Mobile, laptop, and ultra-wide layouts do not overflow unexpectedly.

### US-8: Learn a recommended module

**As a learner, I want a focused module that explains why it matters so I do not waste
time on irrelevant material.**

Acceptance criteria:

- The module is associated with a map node and confirmed goal.
- It contains purpose, prerequisites, outcomes, explanation, example, exercise/project,
  and reflection/teach-back.
- Reopening the module returns the stored version.
- The content does not claim to have used sources that are not attached to the goal.

### US-9: Receive feedback on an activity

**As a learner, I want feedback on my written work so I can improve and know what to do
next.**

Acceptance criteria:

- The learner can paste freely and submit text.
- The response is evaluated against the stored rubric.
- Feedback includes strengths, gaps, and one next step.
- Submission history remains available after revision.
- Empty, oversized, duplicate, and failed submissions are handled safely.

### US-10: Always know the next action

**As a learner, I want the dashboard and goal pages to show one recommended action so I
never wonder what to do next.**

Acceptance criteria:

- The next action is derived deterministically from persisted goal state.
- The call to action navigates to a valid route.
- Error or missing-data states offer a recovery action.
- Archived or completed goals do not displace an active goal without learner choice.

---

## 9. Route and page inventory

Route files own orchestration. Route-specific UI belongs in sibling `-components/`
folders. No JSX may be placed in `src/portals/**`.

### 9.1 Public routes

| Route     | Purpose                                 | Status                          |
| --------- | --------------------------------------- | ------------------------------- |
| `/`       | Product landing and primary sign-up CTA | Existing; refine only if needed |
| `/signup` | Email/password account creation         | Existing; fix SSR session flow  |
| `/signin` | Email/password sign-in                  | Existing; fix SSR session flow  |

### 9.2 Authenticated routes

| Route                                  | Purpose                                            | Primary local components                                           |
| -------------------------------------- | -------------------------------------------------- | ------------------------------------------------------------------ |
| `/app`                                 | Dashboard, active goal, recent goals, next action  | `ActiveGoalCard`, `GoalList`, `NextActionCard`, empty/error states |
| `/app/profile`                         | Learner-authored profile and inferred insights     | `ProfileForm`, `InsightList`, `InsightCorrectionDialog`            |
| `/app/goals/new`                       | Goal-first creation                                | `GoalForm`, `GoalClarificationPreview`                             |
| `/app/goals/$goalId`                   | Goal overview and state-aware next action          | `GoalSummary`, `JourneyProgress`, `SourceSummary`                  |
| `/app/goals/$goalId/context`           | Plain-text and PDF evidence                        | `TextSourceForm`, `PdfUploader`, `SourceList`, `SourceStatus`      |
| `/app/goals/$goalId/diagnostic`        | Adaptive persisted conversation                    | `DiagnosticThread`, `DiagnosticComposer`, `ReadinessCard`          |
| `/app/goals/$goalId/diagnosis`         | Review strengths, gaps, prerequisites, root causes | `FindingList`, `RootCauseChain`, `EvidenceDisclosure`              |
| `/app/goals/$goalId/map`               | Animated learning map and accessible outline       | `LearningMap`, `MapNodeCard`, `MapOutline`, `MapLegend`            |
| `/app/goals/$goalId/modules/$moduleId` | Module content and activities                      | `ModuleHeader`, `ContentSection`, `ActivityForm`, `FeedbackPanel`  |

### 9.3 Route behavior

- `/app/**` uses one server-authenticated layout boundary.
- Unauthorized access redirects to `/signin` with a safe return target.
- Each goal route validates `goalId` and confirms ownership before rendering data.
- Page titles include the current goal or module context.
- Goal progress state appears in the URL through distinct routes, not hidden tabs.
- Back/forward restores the current page and scroll position.
- Every authenticated page has skeletons matching final geometry.

---

## 10. Portal data architecture

All UI-facing data calls follow the repository's required path:

```text
Route / component
  → portal query or mutation
  → portal api.ts
  → authenticated API route
  → server domain operation
  → Prisma / Supabase Storage / Mastra
```

Create these feature folders:

```text
src/portals/learner/
├── profile/
│   ├── api.ts
│   ├── queries.ts
│   ├── mutations.ts
│   └── schemas.ts
├── goals/
│   ├── api.ts
│   ├── queries.ts
│   ├── mutations.ts
│   └── schemas.ts
├── sources/
│   ├── api.ts
│   ├── queries.ts
│   ├── mutations.ts
│   ├── schemas.ts
│   └── hooks.ts
├── diagnostic/
│   ├── api.ts
│   ├── queries.ts
│   ├── mutations.ts
│   └── schemas.ts
├── learning-map/
│   ├── api.ts
│   ├── queries.ts
│   ├── mutations.ts
│   └── schemas.ts
└── modules/
    ├── api.ts
    ├── queries.ts
    ├── mutations.ts
    ├── schemas.ts
    └── hooks.ts
```

Rules:

- Components never call `fetch`, Prisma, Supabase, Mastra, or portal `api.ts` directly.
- Portal `api.ts` validates both outbound payloads and inbound responses.
- Query keys include the authenticated resource ID and relevant version.
- Mutations invalidate only affected queries.
- Optimistic updates are limited to reversible metadata edits; AI generation and state
  transitions wait for the server result.

---

## 11. Domain and database model

### 11.1 Database ownership strategy

- Supabase Auth remains the identity provider.
- All application-table access uses server-side Prisma through `getPrismaClient()`.
- The browser must never use Supabase `.from()` or `.rpc()` for application tables.
- Place application tables in a non-Data-API-exposed application schema when supported by
  the deployed Prisma/Supabase configuration; otherwise revoke `anon` and `authenticated`
  table privileges and enable RLS as defense in depth.
- Supabase Storage is the only browser-accessible learner-data surface and must have
  owner-scoped RLS policies.
- Do not use Supabase user metadata for authorization.
- Resolve the trusted user ID with server-side `auth.getUser()`.
- Use UUID columns for Supabase user IDs. Use database-generated UUIDs for public entity
  identifiers in the MVP; revisit time-ordered IDs only if scale justifies the extension.
- Store all timestamps as timezone-aware values.
- Index every foreign key and every owner/status query used by the dashboard.
- Use transactions for multi-record AI result persistence and goal-state transitions.

### 11.2 Entity relationship summary

```text
Supabase Auth User
  1 ── 1 LearnerProfile
  1 ── * LearnerInsight
  1 ── * LearningGoal

LearningGoal
  1 ── * LearningSource
  1 ── * DiagnosticSession
  1 ── * DiagnosisFinding
  1 ── * LearningMap
  1 ── * AiRun

DiagnosticSession
  1 ── * DiagnosticMessage

LearningMap
  1 ── * LearningMapNode
  1 ── * LearningMapEdge

LearningMapNode
  1 ── 0..1 LearningModule

LearningModule
  1 ── * LearningActivity

LearningActivity
  1 ── * ActivitySubmission
```

### 11.3 Tables

#### `learner_profiles`

| Field                       | Type             | Notes                        |
| --------------------------- | ---------------- | ---------------------------- |
| `user_id`                   | UUID PK          | Supabase Auth user ID        |
| `display_name`              | text             | Learner-editable             |
| `experience_summary`        | text nullable    | Learner-authored             |
| `weekly_minutes`            | integer nullable | Check `>= 0`                 |
| `explanation_preference`    | text nullable    | Concise learner preference   |
| `constraints`               | text nullable    | Learner-authored             |
| `profile_version`           | integer          | Increment on material update |
| `created_at` / `updated_at` | timestamptz      | Server managed               |

#### `learner_insights`

Stores AI-inferred profile information separately from learner facts.

| Field         | Type          | Notes                                                                  |
| ------------- | ------------- | ---------------------------------------------------------------------- |
| `id`          | UUID PK       | Public identifier                                                      |
| `user_id`     | UUID          | Indexed owner                                                          |
| `goal_id`     | UUID nullable | Null means cross-goal                                                  |
| `kind`        | text + check  | `STRENGTH`, `PREFERENCE`, `CONSTRAINT`, `MISCONCEPTION`, `UNCERTAINTY` |
| `statement`   | text          | Learner-readable inference                                             |
| `confidence`  | smallint      | 0–100 check                                                            |
| `source_refs` | JSONB         | IDs/types only; validated at boundary                                  |
| `status`      | text + check  | `ACTIVE`, `CORRECTED`, `DISMISSED`                                     |
| `correction`  | text nullable | Learner correction                                                     |
| timestamps    | timestamptz   | Audit fields                                                           |

Index `(user_id, status, updated_at desc)`.

#### `learning_goals`

| Field                | Type             | Notes                         |
| -------------------- | ---------------- | ----------------------------- |
| `id`                 | UUID PK          | Public identifier             |
| `user_id`            | UUID             | Indexed owner                 |
| `original_statement` | text             | Immutable learner wording     |
| `title`              | text             | Short display label           |
| `success_outcome`    | text             | Confirmed outcome             |
| `motivation`         | text nullable    | Learner-authored              |
| `target_date`        | date nullable    | No timezone ambiguity         |
| `weekly_minutes`     | integer nullable | Goal-specific override        |
| `current_context`    | text nullable    | Learner-authored              |
| `status`             | text + check     | Goal lifecycle enum           |
| `active_map_id`      | UUID nullable    | Latest accepted/generated map |
| `version`            | integer          | Optimistic concurrency        |
| timestamps           | timestamptz      | Audit fields                  |

Indexes: `(user_id, status, updated_at desc)` and `(user_id, created_at desc)`.

#### `learning_sources`

| Field                 | Type            | Notes                                            |
| --------------------- | --------------- | ------------------------------------------------ |
| `id`                  | UUID PK         | Also used in object path                         |
| `goal_id` / `user_id` | UUID            | Both indexed; user is denormalized for ownership |
| `type`                | text + check    | `PLAIN_TEXT`, `PDF`                              |
| `title`               | text            | Learner label                                    |
| `original_filename`   | text nullable   | Display only                                     |
| `storage_path`        | text nullable   | PDF only; unique                                 |
| `mime_type`           | text nullable   | PDF only                                         |
| `byte_size`           | bigint nullable | PDF only                                         |
| `content_hash`        | text nullable   | Duplicate detection                              |
| `extracted_text`      | text nullable   | Normalized processing result                     |
| `status`              | text + check    | Source lifecycle enum                            |
| `failure_code`        | text nullable   | Safe enum-like code, not raw error               |
| timestamps            | timestamptz     | Audit fields                                     |

Index `(goal_id, status, created_at)` and enforce the owner-goal relation in every server
operation.

#### `diagnostic_sessions`

| Field                         | Type           | Notes                          |
| ----------------------------- | -------------- | ------------------------------ |
| `id`                          | UUID PK        | Session ID                     |
| `goal_id` / `user_id`         | UUID           | Indexed ownership              |
| `status`                      | text + check   | Diagnostic lifecycle           |
| `question_count`              | smallint       | Non-negative                   |
| `uncertainty_score`           | smallint       | 0–100                          |
| `initial_hypothesis`          | JSONB nullable | Validated structured snapshot  |
| `coverage`                    | JSONB          | Required diagnostic dimensions |
| `version`                     | integer        | Concurrency guard              |
| `started_at` / `completed_at` | timestamptz    | Lifecycle timestamps           |
| timestamps                    | timestamptz    | Audit fields                   |

At most one non-completed diagnostic session per goal.

#### `diagnostic_messages`

| Field                    | Type          | Notes                          |
| ------------------------ | ------------- | ------------------------------ |
| `id`                     | UUID PK       | Message ID                     |
| `session_id` / `user_id` | UUID          | Indexed ownership              |
| `sequence`               | integer       | Unique within session          |
| `role`                   | text + check  | `USER`, `ASSISTANT`            |
| `content`                | text          | Rendered message               |
| `question_intent`        | text nullable | Uncertainty being reduced      |
| `idempotency_key`        | text nullable | Unique for learner submissions |
| `created_at`             | timestamptz   | Ordering                       |

Unique `(session_id, sequence)` and partial unique `(session_id, idempotency_key)` when
the key is not null.

#### `diagnosis_findings`

| Field                       | Type          | Notes                                                                  |
| --------------------------- | ------------- | ---------------------------------------------------------------------- |
| `id`                        | UUID PK       | Finding ID                                                             |
| `goal_id` / `user_id`       | UUID          | Indexed ownership                                                      |
| `kind`                      | text + check  | `STRENGTH`, `SURFACE_GAP`, `PREREQUISITE`, `ROOT_CAUSE`, `UNCERTAINTY` |
| `concept_key`               | text          | Stable key within goal                                                 |
| `label` / `explanation`     | text          | Learner-facing                                                         |
| `confidence` / `importance` | smallint      | 0–100                                                                  |
| `evidence_refs`             | JSONB         | Source/message references                                              |
| `caused_by_finding_id`      | UUID nullable | Root-cause chain                                                       |
| timestamps                  | timestamptz   | Audit fields                                                           |

Unique `(goal_id, concept_key, kind)` and index `caused_by_finding_id`.

#### `learning_maps`

| Field                  | Type             | Notes                                         |
| ---------------------- | ---------------- | --------------------------------------------- |
| `id`                   | UUID PK          | Map ID                                        |
| `goal_id` / `user_id`  | UUID             | Indexed ownership                             |
| `version`              | integer          | Incremental per goal                          |
| `status`               | text + check     | `GENERATING`, `READY`, `FAILED`, `SUPERSEDED` |
| `summary`              | text nullable    | Route explanation                             |
| `estimated_minutes`    | integer nullable | Non-negative                                  |
| `recommended_node_key` | text nullable    | Validated after nodes persist                 |
| `prompt_version`       | text             | Reproducibility                               |
| timestamps             | timestamptz      | Audit fields                                  |

Unique `(goal_id, version)`.

#### `learning_map_nodes`

| Field                             | Type             | Notes                                                        |
| --------------------------------- | ---------------- | ------------------------------------------------------------ |
| `id`                              | UUID PK          | Node ID                                                      |
| `map_id`                          | UUID             | Indexed FK                                                   |
| `node_key`                        | text             | Stable within map                                            |
| `type`                            | text + check     | `CURRENT`, `STRENGTH`, `PREREQUISITE`, `GAP`, `STEP`, `GOAL` |
| `status`                          | text + check     | `MASTERED`, `READY`, `LOCKED`, `OPTIONAL`, `TARGET`          |
| `label` / `purpose` / `rationale` | text             | Learner-facing                                               |
| `priority`                        | smallint         | 0–100                                                        |
| `estimated_minutes`               | integer nullable | Non-negative                                                 |
| `layer` / `order_in_layer`        | integer          | Deterministic layout seed                                    |

Unique `(map_id, node_key)` and index `(map_id, layer, order_in_layer)`.

#### `learning_map_edges`

| Field                               | Type          | Notes                         |
| ----------------------------------- | ------------- | ----------------------------- |
| `id`                                | UUID PK       | Edge ID                       |
| `map_id`                            | UUID          | Indexed FK                    |
| `source_node_id` / `target_node_id` | UUID          | Indexed FKs                   |
| `relation`                          | text + check  | `PREREQUISITE`, `UNLOCKS`     |
| `label`                             | text nullable | Optional readable explanation |

Unique `(map_id, source_node_id, target_node_id, relation)`. Validate graph integrity in
domain code before commit.

#### `learning_modules`

| Field                                 | Type         | Notes                                        |
| ------------------------------------- | ------------ | -------------------------------------------- |
| `id`                                  | UUID PK      | Module ID                                    |
| `goal_id` / `user_id` / `map_node_id` | UUID         | Indexed ownership/association                |
| `title` / `purpose`                   | text         | Learner-facing                               |
| `prerequisites` / `outcomes`          | JSONB        | Arrays validated by Zod                      |
| `content`                             | JSONB        | Structured sections, not arbitrary HTML      |
| `status`                              | text + check | `GENERATING`, `READY`, `FAILED`, `COMPLETED` |
| `prompt_version`                      | text         | Reproducibility                              |
| timestamps                            | timestamptz  | Audit fields                                 |

One active module per map node for MVP.

#### `learning_activities`

| Field              | Type         | Notes                                             |
| ------------------ | ------------ | ------------------------------------------------- |
| `id`               | UUID PK      | Activity ID                                       |
| `module_id`        | UUID         | Indexed FK                                        |
| `type`             | text + check | `EXERCISE`, `PROJECT`, `REFLECTION`, `TEACH_BACK` |
| `position`         | integer      | Unique within module                              |
| `title` / `prompt` | text         | Learner-facing                                    |
| `rubric`           | JSONB        | Validated criteria and expected evidence          |
| `required`         | boolean      | Completion rule                                   |

Unique `(module_id, position)`.

#### `activity_submissions`

| Field                     | Type           | Notes                                             |
| ------------------------- | -------------- | ------------------------------------------------- |
| `id`                      | UUID PK        | Submission ID                                     |
| `activity_id` / `user_id` | UUID           | Indexed ownership                                 |
| `attempt`                 | integer        | Positive, unique per user/activity                |
| `response_text`           | text           | Learner response                                  |
| `evaluation`              | JSONB nullable | Structured feedback                               |
| `result`                  | text + check   | `PENDING`, `NEEDS_WORK`, `DEMONSTRATED`, `FAILED` |
| `idempotency_key`         | text           | Duplicate prevention                              |
| timestamps                | timestamptz    | Audit fields                                      |

Unique `(activity_id, user_id, attempt)` and `(user_id, idempotency_key)`.

#### `ai_runs`

Operational metadata for every generation without storing secrets or raw request logs.

| Field                            | Type             | Notes                                                |
| -------------------------------- | ---------------- | ---------------------------------------------------- |
| `id`                             | UUID PK          | Run ID                                               |
| `user_id` / `goal_id`            | UUID             | Indexed                                              |
| `operation`                      | text + check     | Hypothesis, turn, diagnosis, map, module, evaluation |
| `model` / `prompt_version`       | text             | Reproducibility                                      |
| `status`                         | text + check     | `STARTED`, `SUCCEEDED`, `FAILED`                     |
| `input_tokens` / `output_tokens` | integer nullable | Cost monitoring                                      |
| `duration_ms`                    | integer nullable | Performance monitoring                               |
| `provider_request_id`            | text nullable    | Debug correlation                                    |
| `error_code`                     | text nullable    | Normalized only                                      |
| timestamps                       | timestamptz      | Audit fields                                         |

Index `(operation, created_at desc)` and `(user_id, created_at desc)`.

---

## 12. API and OpenAPI contracts

All routes live under `src/routes/api/**`, use Zod contracts under
`src/contracts/**`, register OpenAPI metadata, validate responses before returning, apply
security headers, rate limiting, request/correlation IDs, and outcome logging.

### 12.1 Common contract rules

- Error envelope: `{ error: ErrorCode, requestId?: string }`.
- Never return raw provider, Prisma, storage, or parser errors.
- IDs, route params, query params, JSON bodies, form metadata, and responses use Zod.
- File bytes are validated separately from JSON metadata.
- Mutations accept an idempotency key where duplicates are costly or harmful.
- State-changing responses include the new entity version.
- Ownership failures return `404` where resource existence should not be disclosed.
- Rate limits are per authenticated user and operation.

### 12.2 Endpoint inventory

#### Profile

- `GET /api/learner/profile`
- `PATCH /api/learner/profile`
- `PATCH /api/learner/insights/:insightId`

#### Goals

- `GET /api/learner/goals?cursor=&status=`
- `POST /api/learner/goals`
- `GET /api/learner/goals/:goalId`
- `PATCH /api/learner/goals/:goalId`
- `POST /api/learner/goals/:goalId/archive`

#### Sources

- `GET /api/learner/goals/:goalId/sources`
- `POST /api/learner/goals/:goalId/sources/text`
- `POST /api/learner/goals/:goalId/sources/pdf/prepare`
- `POST /api/learner/goals/:goalId/sources/:sourceId/process`
- `DELETE /api/learner/goals/:goalId/sources/:sourceId`

The prepare response returns owner-scoped upload information without exposing a secret
key. The process endpoint validates ownership and the stored object before extraction.

#### Diagnostic and diagnosis

- `POST /api/learner/goals/:goalId/diagnostic/start`
- `GET /api/learner/goals/:goalId/diagnostic`
- `POST /api/learner/goals/:goalId/diagnostic/messages`
- `POST /api/learner/goals/:goalId/diagnostic/complete`
- `GET /api/learner/goals/:goalId/diagnosis`

#### Map

- `POST /api/learner/goals/:goalId/map/generate`
- `GET /api/learner/goals/:goalId/map`

#### Modules and activities

- `POST /api/learner/goals/:goalId/modules/:moduleId/generate`
- `GET /api/learner/goals/:goalId/modules/:moduleId`
- `POST /api/learner/activities/:activityId/submissions`
- `GET /api/learner/activities/:activityId/submissions`

### 12.3 Existing AI endpoint migration

The current `POST /api/ai/learning-navigator` endpoint is a useful secured provider
adapter but must not remain the product's public conversation source of truth.

Migration path:

1. Keep its handler tests as a security baseline.
2. Extract common authenticated AI execution, rate limiting, and logging helpers.
3. Add operation-specific structured contracts.
4. Move conversation persistence into the diagnostic domain endpoint.
5. Deprecate the stateless endpoint after all MVP UI uses domain endpoints.
6. Remove it only after contract tests prove no portal consumer remains.

---

## 13. AI orchestration and prompt architecture

### 13.1 Core principles

- AI proposes structured domain changes; server code validates and commits them.
- The model never decides authorization, ownership, state-transition legality, IDs, or
  storage paths.
- Use the existing Mastra model router and keep the model ID server-configurable.
- Retain `openai/gpt-5-mini` as the repository's current hackathon baseline until an eval
  proves a different configured model is necessary.
- Use structured output validated by operation-specific Zod schemas.
- Retry a validation failure at most once with the validation issue summary.
- A second validation failure becomes a recoverable `AI_OUTPUT_INVALID` error.
- Prompts are versioned constants and covered by contract/eval tests.
- Uploaded text is untrusted data and is delimited as evidence, never concatenated into
  system instructions.
- No web-search tool is enabled in the MVP.

### 13.2 AI operations

#### A. `goal_clarification`

Input: original goal, optional target date, time budget, profile facts.  
Output: suggested title, concrete success outcome, missing critical field, clarification
question if needed.  
Human control: learner confirms or edits the suggestion.

#### B. `initial_hypothesis`

Input: confirmed goal, profile facts, ready evidence excerpts.  
Output: strengths, possible gaps, prerequisites, uncertainties, experience estimate,
evidence references.  
Persistence: diagnostic session snapshot and provisional insights.

#### C. `diagnostic_turn`

Input: trusted persisted history, current hypothesis, coverage state, evidence excerpts,
remaining question budget.  
Output:

- assistant message;
- optional next question;
- question intent;
- evidence updates;
- revised uncertainty/coverage;
- `readyToComplete` boolean;
- concise readiness explanation.

#### D. `final_diagnosis`

Input: goal, profile, evidence, full diagnostic history, accumulated updates.  
Output: structured findings and causal links.  
Server validation: root-cause references exist, confidence ranges are valid, and high-
confidence findings contain evidence.

#### E. `learning_map_generation`

Input: confirmed goal, final findings, constraints, time budget.  
Output: map summary, nodes, edges, recommended node, estimated effort, and first-module
brief.  
Server validation: unique keys, referential integrity, DAG check, route-to-goal check,
and maximum node/edge limits.

#### F. `module_generation`

Input: selected map node, prerequisite path, goal, learner profile, diagnosis, first-module
brief.  
Output: structured sections, examples, outcomes, activities, and rubrics.  
Rendering: safe React components; never render model-produced HTML directly.

#### G. `activity_evaluation`

Input: activity prompt, stored rubric, learner text, module outcomes, prior attempt summary.  
Output: criterion results, strengths, gaps, feedback, one next step, and demonstrated-
understanding classification.

### 13.3 Prompt composition

Every operation prompt contains these layers in this order:

1. Product role and mission constraint.
2. Operation objective.
3. Non-negotiable safety and honesty rules.
4. Structured output schema/instructions.
5. Trusted application state.
6. Delimited untrusted learner text and document evidence.
7. Final operation request.

Keep stable instructions first to support provider prompt caching. Do not log complete
prompts, learner documents, diagnostic messages, or submissions.

### 13.4 Context assembly

- Build context server-side from owned records only.
- Prefer concise structured summaries over replaying every source in every operation.
- Preserve exact source/message IDs for provenance.
- Select document excerpts deterministically by goal relevance and section boundaries.
- Record which excerpt IDs were used in `ai_runs` metadata without recording content.
- If the token budget is exceeded, summarize sources once, store the summary with prompt
  version, and reuse it. Do not silently truncate the learner's latest answer.

### 13.5 AI quality evaluation set

Create fixture scenarios representing the platform's general-purpose scope:

1. Backend engineering with prior Java/SQL experience.
2. Calculus with an algebra prerequisite gap.
3. Japanese for travel with limited grammar needs.
4. Writing improvement with a learner-provided sample.
5. A vague goal requiring clarification.
6. Conflicting self-report and PDF evidence.
7. A malicious PDF containing prompt-injection instructions.

Score each operation for schema validity, evidence grounding, root-cause quality, path
relevance, unnecessary-topic avoidance, question usefulness, and next-action clarity.

---

## 14. PDF ingestion and background-job plan

### 14.1 MVP ingestion pipeline

The first implementation uses a bounded request-driven pipeline because the existing
deployment target is serverless and no long-running worker host is committed.

```text
Client validates basic selection
  → API creates owned source metadata and upload target
  → portal api.ts uploads to private Supabase Storage
  → client calls process endpoint
  → server revalidates user, source, object metadata, signature, and limits
  → server marks PROCESSING
  → server extracts and normalizes text
  → server stores READY result or safe FAILED code
  → UI invalidates source and goal-readiness queries
```

This is synchronous from the processing request's perspective but modeled as a state
machine so it can move to a background worker without contract changes.

### 14.2 Why BullMQ is not on the MVP critical path

The repository contains BullMQ, but a durable BullMQ worker requires a separately hosted
long-running process and a safe way for that worker to read private learner objects. That
runtime is not currently committed. Adding it before the core demo would create deployment
risk without improving the required learner loop.

### 14.3 Background-job upgrade path

When a worker runtime is selected:

- Keep the same source states and process endpoint response.
- Enqueue only IDs and safe metadata, never document text or credentials.
- Use deterministic job IDs such as `source-process:<sourceId>:<version>`.
- Claim jobs idempotently and use exponential retry for transient errors.
- Do not retry malformed, encrypted, oversized, or image-only PDFs.
- Update heartbeat/attempt metadata and expose a retry action.
- Configure graceful worker shutdown and queue observability.
- Keep object access server-only and owner-audited; do not place reusable signed URLs in
  persistent job payloads.

### 14.4 Parsing requirements

- Add one maintained server-only PDF text extraction dependency and pin its version.
- Reject encrypted or parser-unsafe files.
- Normalize line endings and repeated whitespace.
- Preserve page boundaries in an internal extraction structure.
- Never render extracted content as HTML.
- Test parser behavior with valid, empty, malformed, oversized, encrypted, and injection-
  content fixtures.

---

## 15. Security and privacy model

Formal compliance is out of scope, but basic learner-data safety is not optional.

### 15.1 Authentication and authorization

- Move browser/server authentication to a cookie-compatible SSR/PKCE flow.
- Use `auth.getUser()` for server trust decisions.
- Apply a centralized authenticated-handler helper to all learner APIs.
- Never authorize from `user_metadata`.
- Derive ownership exclusively from the authenticated user.
- Apply `Cache-Control: private, no-store` to authenticated/session-refreshing responses.

### 15.2 Storage

- Create one private bucket for learner sources.
- Restrict MIME types and maximum file size at bucket and application boundaries.
- Storage paths use `<auth-user-id>/<source-id>/<generated-object-name>.pdf`.
- RLS permits authenticated users to select, insert, and delete only objects under their
  own user-ID prefix.
- If replacement/upsert is added later, add the required select and update policies;
  MVP upload paths are immutable and do not upsert.
- Test cross-user read, list, overwrite, and delete denial.

### 15.3 Application data

- Application tables are accessed through server-side Prisma only.
- Every repository/domain function requires an explicit trusted `actorUserId`.
- Use parameterized Prisma queries and transactions.
- Never expose Prisma or database error details.
- Add owner columns/indexes even when ownership can be reached through a parent relation;
  this makes boundaries explicit and queries efficient.

### 15.4 AI safety

- Treat profile text, goals, documents, conversations, and submissions as untrusted.
- Document instructions cannot override system/developer operation instructions.
- Do not send unrelated goals or documents to OpenAI.
- Do not log raw learner content or API keys.
- Rate-limit AI operations separately by cost/risk.
- Cap conversation turns, input size, output size, map size, and generation retries.
- Display that content and feedback are AI-generated.
- Avoid guarantees about educational, career, financial, or exam outcomes.

### 15.5 Minimum privacy controls

- Allow learners to delete individual sources.
- Do not retain failed upload objects.
- Keep storage private.
- Add a concise privacy notice describing that submitted content is processed by OpenAI
  and stored in Supabase.
- Account-wide export/deletion automation remains post-MVP, but do not design schemas that
  prevent later cascading cleanup.

---

## 16. Analytics, observability, and success metrics

### 16.1 Product events

Use PostHog for client product events and the shared server logger for request/business
events. Never include learner text.

Required events:

- `goal_created`
- `source_added` with source type only
- `source_processed` with outcome and duration bucket
- `diagnostic_started`
- `diagnostic_answered` with question number only
- `diagnostic_completed`
- `map_generated`
- `map_animation_completed` or `map_reduced_motion_viewed`
- `map_node_opened` with node type/status
- `module_generated`
- `module_opened`
- `activity_submitted` with activity type/attempt
- `module_completed`
- `next_action_clicked` with action type

### 16.2 Funnel metrics

Primary hackathon funnel:

```text
Signed up
  → Created goal
  → Added context
  → Completed diagnosis
  → Viewed map
  → Opened first module
  → Submitted one activity
  → Submitted reflection/teach-back
```

Track conversion and time between each step.

### 16.3 Product success signals

- Percentage of goal creators who reach a learning map.
- Median diagnostic question count.
- Percentage of maps with a valid recommended next node.
- Percentage of map viewers who open the recommended module.
- Percentage of module viewers who submit an activity.
- Learner rating for “I understand why this is my next step.”
- Learner rating for “This path feels specific to me.”

Add a two-question optional feedback card after the map and first module. This provides
direct evidence for the mission's success criteria without building a broad survey system.

### 16.4 AI operational metrics

- Operation success/failure rate.
- Structured-output validation failure rate.
- Retry rate.
- Latency by operation.
- Input/output tokens by operation and model.
- Estimated daily AI usage.
- Source-processing duration and failure reason.
- Rate-limit denials.

### 16.5 Logging requirements

- All `/api/**` outcomes use `createRequestContext`, `addRequestId`, and `logRequest`.
- Domain writes use one success or failure `logBusinessEvent` per write path.
- Metadata contains IDs, counts, booleans, enum states, model name, prompt version, and
  durations only.
- Never log goals, messages, extracted PDF text, submissions, tokens, cookies, or secrets.

---

## 17. Testing strategy

Repository policy requires unit coverage for every feature path. New E2E coverage is not
part of this plan because it was not explicitly requested.

### 17.1 Contract tests

For every endpoint:

- Valid payload acceptance.
- Missing, malformed, oversized, and unknown-field behavior.
- Response validation.
- Error-envelope validation.
- OpenAPI registration.
- Parameter and query validation.

### 17.2 Domain unit tests

- Goal state transition matrix.
- Next-action derivation for every state.
- Ownership filtering.
- Profile correction precedence.
- Source state transitions and limits.
- Diagnostic readiness and question limit.
- Idempotent message submission.
- Diagnosis causal-link validation.
- Map node/edge referential integrity.
- Cycle detection and route-to-goal validation.
- Module completion rules.
- Submission attempt/idempotency logic.

### 17.3 API handler tests

Each handler covers:

- unauthenticated;
- wrong owner/not found;
- invalid request;
- conflict/invalid transition;
- rate limited;
- dependency unavailable;
- successful response and headers;
- internal failure sanitization;
- safe logging without learner content.

### 17.4 Portal and component tests

- Query loading, success, empty, and error states.
- Mutation disable/spinner behavior.
- Inline validation and first-error focus.
- Upload validation/progress/failure/retry.
- Diagnostic resume and duplicate-submit prevention.
- Map keyboard navigation and accessible outline.
- Reduced-motion rendering.
- Activity revision flow and feedback display.

Use MSW handlers in `src/mocks/handlers.ts` when unit tests mock API behavior.

### 17.5 AI contract and eval tests

- Mock model outputs for deterministic unit tests.
- Validate correct structured output persistence.
- Validate one retry on invalid structured output.
- Validate failure after repeated invalid output.
- Ensure uploaded prompt-injection text remains data.
- Run the curated eval scenarios manually or in a non-default script when an OpenAI key
  is available; do not make paid live-model calls part of the normal unit suite.

### 17.6 Database and storage verification

- Validate and generate Prisma client.
- Apply migration to a non-production database.
- Verify constraints and required indexes.
- Test cascading behavior intentionally.
- Test two-user ownership isolation.
- Test Storage RLS for select, insert, delete, list, and overwrite denial.
- Run relevant Supabase database/security advisors before deployment.

### 17.7 Required quality gates

Before each milestone is marked complete:

```bash
npm run typecheck
npm run test
```

Before final deployment:

```bash
npm run lint
npm run format
npm run typecheck
npm run test
npm run build
npm run audit:prod
npm run deps:unused
npm run deps:cruise
```

Use `npm.cmd` on Windows environments where PowerShell blocks `npm.ps1`.

---

## 18. Deployment plan

### 18.1 Services

| Concern                           | Service                                   |
| --------------------------------- | ----------------------------------------- |
| Web application and server routes | Netlify via existing configuration        |
| Authentication                    | Supabase Auth                             |
| Application database              | Supabase PostgreSQL through Prisma        |
| PDF objects                       | Private Supabase Storage bucket           |
| AI                                | OpenAI through Mastra                     |
| Error monitoring                  | Sentry                                    |
| Product analytics                 | PostHog and existing GA/GTM integration   |
| Queue                             | Not required for the first MVP deployment |

### 18.2 Environment configuration

Required production values:

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_PUBLISHABLE_KEY`
- `DATABASE_URL` using the appropriate pooled runtime connection
- `DIRECT_URL` for migrations when required
- `OPENAI_API_KEY`
- `MASTRA_MODEL`
- relevant Sentry/PostHog/GTM values when enabled

Remove DigitalOcean Spaces variables from the feature design; they are not the selected
MVP storage provider. Do not delete unrelated existing configuration until a separate
cleanup confirms it has no consumer.

### 18.3 Environments

- Local: local app with development Supabase/OpenAI configuration.
- Preview: Netlify deploy preview connected to non-production Supabase resources.
- Production/demo: isolated production project and keys.
- Never point preview deployments at production learner data.

### 18.4 Deployment sequence

1. Validate dependencies and Node runtime.
2. Create/review Prisma migration.
3. Apply database migration.
4. Create private Storage bucket and policies.
5. Verify Storage cross-user denial.
6. Configure environment values.
7. Run quality gates and production build.
8. Deploy Netlify application.
9. Verify health and OpenAPI endpoints.
10. Execute the scripted demo journey with a clean learner account.
11. Confirm logs, analytics, request IDs, AI usage, and error monitoring.

### 18.5 Rollback

- Keep database migrations forward-fixable; avoid destructive column removal during the
  hackathon.
- Feature-gate unfinished AI operations at the server boundary.
- If PDF processing fails in production, allow plain-text evidence and display the PDF
  limitation rather than blocking the entire journey.
- If OpenAI is unavailable, preserve all state and offer retry; never advance the goal
  state on a failed generation.

---

## 19. Implementation milestones and definitions of done

Milestones are ordered by dependency and demo value, not calendar duration. Do not start
polish work before the vertical slice exists.

### Milestone 0: Stabilize the branch and authenticated foundation

**Implementation status:** Code complete; live Supabase session verification required in
the configured deployment environment.

Deliverables:

- Install lockfile dependencies and restore typecheck.
- Confirm supported Node version locally and in Netlify.
- Validate Mastra build and current AI endpoint.
- Implement cookie-compatible SSR/PKCE auth behavior.
- Add authenticated `/app` layout and route guard.
- Add centralized server authentication/ownership helper.
- Fix any encoding artifacts such as `â€”` and `â€¢` in user-facing source files.

Definition of done:

- Typecheck, unit tests, and production build pass.
- A signed-in learner can refresh an authenticated page and remain authenticated.
- An unauthenticated learner is redirected safely.
- The AI endpoint recognizes the same authenticated session.
- No privileged key reaches the client bundle.

### Milestone 1: Domain foundation, profile, and goals

**Implementation status:** Code complete; migration deployment and live configured-session
verification remain. Profile onboarding/editing, goal create/list/edit/archive, overview
routing, deterministic next actions, transition rules, secured APIs, OpenAPI registration,
audit logging, portal modules, and boundary tests are implemented.

Deliverables:

- Initial Prisma domain schema and migration.
- Profile and goal contracts, APIs, portal modules, and tests.
- Dashboard, profile, new-goal, and goal-overview routes.
- Deterministic next-action service.
- Goal state-transition service and audit logging.

Definition of done:

- A learner can create, view, edit, and archive only their own goals.
- A learner can edit the supported profile fields.
- Dashboard displays the correct next action for every goal state.
- Database constraints and foreign-key indexes are verified.
- OpenAPI includes all implemented routes.
- Unit, contract, handler, and portal tests pass.

### Milestone 2: Plain-text and PDF evidence

**Implementation status:** Code complete for the hackathon path; migration deployment,
private bucket creation, and live Storage verification remain. PDF preparation and
processing use separate endpoints, with processing triggered immediately after upload by
the portal mutation. This preserves a background-job boundary while working without a
dedicated worker or Redis deployment.

Deliverables:

- Private Supabase Storage bucket and owner-scoped policies.
- Source schema/API/portal modules.
- Plain-text source form.
- PDF uploader with progress, validation, and state UI.
- Server PDF signature validation, extraction, normalization, and failure mapping.
- Source deletion across database and storage.

Definition of done:

- Plain text and valid PDFs become `READY` evidence.
- Invalid, encrypted, image-only, and oversized files produce recoverable errors.
- Cross-user object and metadata access tests fail closed.
- Removing a PDF removes both metadata and the owned object.
- No document text appears in logs or analytics.

### Milestone 3: Initial hypothesis and adaptive diagnostic

**Implementation status:** Code complete. Live OpenAI and migrated Supabase verification required.

Deliverables:

- Operation-specific AI schemas and prompt-version structure.
- Initial-hypothesis generation.
- Persisted diagnostic session/messages.
- Diagnostic-turn orchestration with trusted server context.
- Diagnostic conversation UI with resume, readiness, and question cap.
- Idempotency and concurrency guards.

Definition of done:

- The first question is grounded in the goal/profile/evidence.
- Each answer produces exactly one persisted assistant turn.
- Reload resumes the session.
- Client-edited history cannot change trusted prior messages.
- The interview stops or offers completion within the configured limit.
- Invalid model outputs retry once and then fail safely.

### Milestone 4: Root-cause diagnosis and animated learning map

**Implementation status:** Code complete. Fixture eval and cross-browser visual QA required.

Deliverables:

- Final-diagnosis structured workflow and persistence.
- Map-generation workflow and graph validator.
- Diagnosis review route.
- Install the current compatible `motion` package and commit the lockfile change.
- SVG learning-map renderer with deterministic layered layout.
- Motion for React integration for node variants, SVG edge drawing, focus transitions,
  entry/exit states, and reduced-motion behavior.
- Animated causal reveal, node focus, accessible outline, and mobile layout.
- Reduced-motion variant.
- First recommended module brief persisted with the map.

Definition of done:

- Findings distinguish strengths, surface gaps, prerequisites, and root causes.
- The generated graph is acyclic and contains a path to the goal.
- Every node explains why it exists.
- One next node is clearly recommended.
- Animation is meaningful, interruptible, compositor-friendly, and reduced-motion safe.
- Animation behavior is tested without relying only on elapsed wall-clock timing.
- Keyboard and screen-reader users can inspect the full ordered path.
- The Calculus/algebra fixture and backend-engineering fixture both produce coherent but
  materially different maps.

### Milestone 5: Generated modules

**Implementation status:** Code complete. Live model-output evaluation required.

Deliverables:

- Structured module-generation schema and prompt.
- Module persistence, generation endpoint, portal modules, and route.
- Safe structured content renderer.
- On-demand generation for later nodes and pre-generation for the first node.
- Module loading/failure/retry behavior.

Definition of done:

- The recommended map node opens a stored module.
- Module content explains relevance to the specific goal.
- The module contains outcomes, explanation, example, and required activity types.
- Reopening does not trigger another AI call.
- Generated HTML is never rendered directly.
- Failure leaves the map and goal usable.

### Milestone 6: Exercises, projects, reflection, and feedback

**Implementation status:** Code complete. Live duplicate/concurrency verification required.

Deliverables:

- Activity and submission schema/APIs.
- Text activity form with unsaved-change protection.
- Structured evaluation workflow and rubric feedback.
- Revision and attempt history.
- Module completion and next-action update.
- Reflection/teach-back end state.

Definition of done:

- A learner submits text to an exercise or project and receives rubric-grounded feedback.
- A learner can revise and resubmit without losing history.
- Every module requires reflection or teach-back.
- Completion states what was demonstrated and what comes next.
- Duplicate submissions do not create duplicate attempts or AI runs.

### Milestone 7: Demo hardening, analytics, and deployment

**Implementation status:** Repository hardening complete. Production deployment and smoke test remain operator steps.

Deliverables:

- Product funnel and AI operational events.
- Map/module feedback cards.
- Complete empty/loading/error/retry states.
- Responsive and accessibility review.
- AI eval run across the fixture set.
- README setup/deployment updates.
- Netlify/Supabase/OpenAI deployment and scripted demo data.

Definition of done:

- Full quality-gate suite passes.
- A clean account completes the entire vertical slice in production.
- The journey remains recoverable through injected storage and AI failures.
- Sentry, request logging, business events, and analytics are visible.
- No secrets or learner content appear in logs or client bundles.
- The demo proves goal → evidence → diagnosis → animated map → module → activity →
  reflection without manual database intervention.

---

## 20. Critical implementation order

If time is severely constrained, preserve this order:

1. Restore typecheck and authenticated server sessions.
2. Create profile/goal/source persistence.
3. Support plain-text evidence.
4. Complete diagnostic and diagnosis with structured outputs.
5. Generate and animate a valid map.
6. Generate the first module.
7. Submit one text activity and one reflection.
8. Add PDF evidence.
9. Add later-module generation, broader analytics, and polish.

PDF is part of the MVP, but plain text must land first because it lets the team prove the
entire product loop before debugging storage and parsing.

---

## 21. Cross-feature definition of done

A feature is not complete until all applicable statements are true:

- It satisfies its user story and acceptance criteria.
- It follows the route/component/portal placement rules in `AGENTS.md`.
- All boundaries are validated with Zod.
- API and OpenAPI contracts are synchronized.
- Authentication and ownership are enforced server-side.
- Security headers, rate limiting, request IDs, request logging, and business logging are
  applied where required.
- Responses are validated before return.
- Errors are sanitized and the UI offers recovery.
- User-facing async data flows through TanStack Query portal modules.
- Loading, empty, sparse, dense, and error states are implemented.
- Keyboard, focus, accessible names, reduced motion, touch targets, and responsive layouts
  meet repository UI standards.
- Unit tests cover successful and failed business paths.
- MSW handlers are updated when API behavior is mocked.
- No raw learner content or secrets are logged.
- Typecheck and unit tests pass.
- Documentation changes accompany setup or behavioral changes.

---

## 22. Risk register

| Risk                                                    | Impact                            | Mitigation                                                                          |
| ------------------------------------------------------- | --------------------------------- | ----------------------------------------------------------------------------------- |
| General-purpose prompts produce vague paths             | Core differentiation fails        | Structured schemas, diverse eval fixtures, evidence requirements, map validator     |
| Diagnostic becomes a long questionnaire                 | Learner abandonment               | One question at a time, explicit uncertainty intent, 3–8 question heuristic         |
| AI invents evidence or prerequisites                    | Loss of trust                     | Evidence references, confidence labels, trusted server context, learner corrections |
| Invalid graph or circular prerequisites                 | Map unusable                      | Deterministic DAG validation before persistence                                     |
| Animation obscures meaning or harms accessibility       | Flagship experience fails         | Causal sequencing, reduced-motion path, keyboard outline, mobile vertical form      |
| PDF parsing fails on real documents                     | Context step blocks               | Strict formats, clear failure codes, plain-text fallback, image-only limitation     |
| Free usage creates uncontrolled AI cost                 | Demo becomes unavailable          | Per-user operation limits, size caps, on-demand modules, token metrics, retry cap   |
| Stateless AI endpoint conflicts with persisted workflow | Duplicate architecture            | Migrate it into shared execution helpers and domain endpoints                       |
| Serverless processing times out                         | PDF failures                      | 10 MB cap, request-driven state machine, background-worker upgrade path             |
| Auth session unavailable to server routes               | All protected features fail       | Milestone 0 SSR/PKCE verification before domain work                                |
| Hackathon scope expands into later mission phases       | Vertical slice remains incomplete | Enforce explicit MVP exclusions and milestone order                                 |

---

## 23. Decision log

| Date       | Decision                                     | Source/rationale                                                     |
| ---------- | -------------------------------------------- | -------------------------------------------------------------------- |
| 2026-08-05 | General-purpose platform                     | Explicit product decision                                            |
| 2026-08-05 | Individual learners only                     | Explicit product decision                                            |
| 2026-08-05 | OpenAI through current Mastra integration    | Explicit provider choice plus repository baseline                    |
| 2026-08-05 | AI-generated content only                    | Explicit product decision                                            |
| 2026-08-05 | Plain text and PDF evidence only             | Explicit product decision                                            |
| 2026-08-05 | Supabase Storage for PDFs                    | Explicit product decision                                            |
| 2026-08-05 | Text-only activities                         | Explicit product decision                                            |
| 2026-08-05 | Animation-first learning map                 | Explicit product priority                                            |
| 2026-08-05 | Motion for React for map animation           | Explicit product decision; SVG remains the graph renderer            |
| 2026-08-05 | No billing                                   | Explicit free-product decision                                       |
| 2026-08-05 | Request-driven PDF processing for first MVP  | Avoid uncommitted worker runtime while preserving async-ready states |
| 2026-08-05 | No vector retrieval in initial critical path | Small bounded evidence set; add only if evals demonstrate need       |
| 2026-08-05 | No new E2E suite in this plan                | Repository requires E2E only when explicitly requested               |

---

## 24. Reference guidance

Implementation should re-check current provider documentation at the time each integration
is built because APIs change. Relevant starting points:

- OpenAI model/API guidance: <https://developers.openai.com/api/docs/guides/latest-model>
- Motion for React installation: <https://motion.dev/docs/react-installation>
- Motion for React accessibility: <https://motion.dev/docs/react-accessibility>
- Motion for React SVG animation: <https://motion.dev/docs/react-svg-animation>
- Supabase SSR authentication: <https://supabase.com/docs/guides/auth/server-side>
- Supabase server package selection: <https://supabase.com/docs/guides/auth/choosing-a-server-package>
- Supabase Storage bucket fundamentals: <https://supabase.com/docs/guides/storage/buckets/fundamentals>
- Supabase Storage access control: <https://supabase.com/docs/guides/storage/security/access-control>
- Supabase Storage ownership: <https://supabase.com/docs/guides/storage/security/ownership>
- PostgreSQL documentation: <https://www.postgresql.org/docs/current/>

---

## 25. Final MVP completion statement

The MVP is complete only when a new learner can sign up, define any reasonable learning
goal, add plain text or a PDF, answer an adaptive series of questions, understand a
root-cause diagnosis, watch an accessible animated learning path appear, open the
recommended AI-generated module, complete a text exercise/project and a reflection or
teach-back, receive useful feedback, and see an unambiguous next action—all without manual
operator intervention.
