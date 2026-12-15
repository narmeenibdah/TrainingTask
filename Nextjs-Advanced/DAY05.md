# PR 2 · Authorize tenant changes and reporting

Base day04, head day05. Keep this stacked until Day 04 merges. Review lib/auth.ts, lib/store.ts and lib/actions.ts before the editor and reporting handler. This replaces public fixtures with persistent scoped data. Setup and checks are in README.md.

Verified strict type checking, lint, 5/5 tests, production build and Edge smoke. Reviewers should try a viewer account and a foreign detail URL, then compare reporting counts before and after saving. The local HTTP override and demo credentials are for training only.

## Exit ticket

- I added revocable sessions, scoped SQLite reads and writes, Server Actions, reporting, revalidation and role-specific controls.
- SQLite detail rows had a null prototype. React rejected them at the client boundary. Returning a plain object fixed the production browser failure.
- I learned that a successful service test cannot verify React serialization or a refreshed list. The browser test now checks both.
- A single local file and demo accounts limit deployment. Concurrent edits still use last-write-wins.

## Publishing

This standalone repository has no remote. Once an empty GitHub destination is available, run the following with an authenticated GitHub CLI and replace the placeholder. Leave both PRs open.

```sh
git remote add origin <empty-repository-url>
git push -u origin main day04 day05
gh pr create --base main --head day04 --title "Build the TenantDesk dashboard" --body-file DAY04.md
gh pr create --base day04 --head day05 --title "Authorize tenant changes and reporting" --body-file DAY05.md
```