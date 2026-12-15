# PR 1 · Server-rendered customer directory
Base main, head day04. Review shared navigation, overview counts, GET filters, streamed results and detail fallback. Run npm ci, npm run build, npm run start -- -p 3104, then node smoke.mjs in a second terminal with Edge installed.

## Exit ticket
- Changed the empty workspace into an App Router dashboard with server-only sample records. Only the error boundary needs browser events to retry.
- The first exact-name test failed because the row includes an email. Matching the row fixed the assertion.
- I learned that GET forms keep filters shareable across reloads without hydration.
- Risk remains that these fixtures are public and ephemeral until Day 05.

npm run typecheck, npm run lint and npm run build passed. The production Edge smoke passed overview navigation, shared navigation, combined search/status refresh, detail, missing ID and no matches.