# Observability and audit logging

Server request and business-event logging lives in
`src/lib/observability/logging.ts` and writes through `src/lib/logger.ts`.

## Request events

Every externally reachable API route should log `event: http.request` with an
action, request ID, method, path, status, duration, safe actor context, and
sanitized metadata. Return the request ID in both `x-request-id` and
`x-correlation-id` response headers.

## Business events

Privileged writes should emit one `event: business` entry for each outcome.
Include the action, request ID, actor, outcome, resource identifier, status,
sanitized metadata, and a normalized error on failure.

## Operations

- Alert on sustained `5xx` responses and spikes in error-level events.
- Trace incidents by request ID across request and business events.
- Never log credentials, tokens, cookies, passwords, API keys, or raw payloads.
- If sensitive fields appear, fix redaction immediately and follow the log
  provider's retention/removal process.
