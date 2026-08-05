# Portal data layer

Create one folder per user-facing portal and feature:

```text
src/portals/{portalName}/{featureName}/
├── api.ts
├── queries.ts
├── mutations.ts
├── schemas.ts
└── hooks.ts
```

Keep UI in `src/routes/**` or `src/components/**`. See `AGENTS.md` for the full
data-flow and ownership rules.
