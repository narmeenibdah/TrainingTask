# TenantDesk

A multi-tenant CRM for the Day 04 and Day 05 Next.js assignment. Start with [the demo](DEMO.md), [Day 04](DAY04.md) and [Day 05](DAY05.md).

## Run locally

Use Node 24.17 and npm 11. From this directory on a fresh checkout run

```sh
npm ci
node setup.mjs
npm run dev -- -H 127.0.0.1
```

Open http://127.0.0.1:3000. Skip setup if .env.local exists. The script generates independent random credentials and refuses to overwrite the file. Open it locally to copy the relevant password. Never commit or present its contents. Alternatively fill the empty values in [.env.example](.env.example) in a private .env.local with distinct high-entropy strings of at least 12 characters. Restart after configuration changes.

| Account on sign-in screen | Password variable | Access |
| --- | --- | --- |
| Northstar · Admin | ADMIN_PASSWORD | Read, create and edit Northstar |
| Northstar · Viewer | VIEWER_PASSWORD | Read Northstar |
| Orbit · Admin | STUDIO_PASSWORD | Read, create and edit Orbit |

REPORT_TOKEN authenticates a separate read-only Northstar reporting client. LOCAL_HTTP=true permits local HTTP in a production build. Remove this override behind HTTPS.

SQLite creates data/desk.sqlite on first access with eight Northstar and two Orbit records. Changes and sessions survive restarts. Use a Node server with a writable persistent local volume for data/, a single app instance and regular backups. The synchronous driver suits this small dataset. Ephemeral or multi-instance hosting needs a shared durable database, migrations and connection management.

## Route map

| Path | Behavior |
| --- | --- |
| / | Account selection and sign-in |
| /dashboard | Open deal value, monthly wins, overdue count, pipeline breakdown, due queue and activity |
| /dashboard/customers?q=Maya&status=Active | GET search on name or email. q trims to 80 characters. Status accepts Active or Lead. Repeated or unsupported values fall back to defaults. |
| /dashboard/customers/[id] | Contact, internal notes, tasks and activity, with editing for admins. Foreign and missing IDs share the unavailable view. |
| /dashboard/customers/new | Admin create form |
| /dashboard/companies?q=design | Company table. Search name, industry and city. |
| /dashboard/pipeline | Five-stage board. Use ?view=open or ?view=won for metric views. |
| /dashboard/tasks | Today by default. Use ?view=upcoming, ?view=overdue or ?view=completed. |
| /dashboard/{companies,pipeline,tasks}/new | Admin create form for the selected module |
| /dashboard/{companies,pipeline,tasks}/[id] | Tenant-scoped record with inline admin editor |
| /dashboard/activity | Filter by an exact event label using action, e.g. ?action=Added+note |
| /api/customer-summary | Authenticated GET counts |

## Workspace and metrics

A tenant is the workspace security boundary. A company is a client within it. A company's contacts are its linked customers and its deals follow those contacts. Customer status (Lead or Active) is independent of deal stage. Moving a deal between customers requires unlinking its tasks first.

- **Open deal value** sums New, Qualified and Proposal values. All workspaces use USD, persisted as integer cents. Each column shows its count and value.
- **Deals won this month** counts currently Won deals that entered Won during the current UTC calendar month. Creating a Won deal sets that date. Ordinary edits preserve it. Leaving Won clears it, and entering again sets a new date. Expected close is informational.
- **Overdue tasks** counts unfinished tasks dated before today in UTC. The due queue includes today and overdue, up to five tasks, sorted High, Medium, Low then earliest due. Future open tasks appear in Upcoming. Completed tasks leave the open views.

Existing customer fields can be empty. At first access a transaction adds company and profile fields, preserves existing notes and activity, and upgrades original follow-ups to Medium priority Follow-up tasks without a deal. Back up data/desk.sqlite before deployment. Customer and deal relationships are checked in the authorized service. The same task record is used across the dashboard, profiles and task list.

## Opt-in demo data

After installing dependencies and creating .env.local, run `npm run demo` from the project directory. Reload the dashboard and sign in as Northstar Admin. This local script uses the same SQLite directory service as the app. Run one copy at a time on a training database.

The first run adds four companies and four contacts in Northstar. Each UTC day you opt in adds four linked deals in New, Qualified and Proposal plus four tasks (yesterday, today twice, and three days ahead). Expected close dates are 2, 5, 10 and 7 days ahead. A demo_keys table tracks inserted records. Repeating setup on the same day skips them, including any you have edited or completed. Runs on later days reuse contacts and retain prior deals and tasks. The script never clears existing records or seeds Orbit.

## CRM demo

1. In Companies open Blue Arch and follow Sami Khalil to the customer profile. Return to Blue Arch and choose New customer to see the company preselected. The server checks the company against the signed-in tenant again on save.
2. Use the Overdue tasks KPI. Choose Confirm scope, Reschedule, select today's UTC date and save. The task moves to Today and the overdue count falls. A confirmation identifies the task and its new UTC date. Follow the customer or deal name in the task row to open its profile. Use Complete to move it to Completed.
3. From Closing soon open Retail workspace, then return to Pipeline. Select Won on its Proposal card and activate Move. Follow the confirmation and compare both column totals. The open value falls by $18,400 and the monthly won count increases by one.
4. Check Activity for Rescheduled task, Completed task and Changed stage. Events are grouped by UTC date. Try the action filter. Northstar Viewer sees the records without mutation controls. Orbit Admin cannot open these records.
5. Use Tab to focus a stage selector, arrow keys to change it and Enter on Move. The button is disabled until the selection changes. On narrow screens scroll the board horizontally.

Closing soon shows up to five open deals with an expected close date, earliest first, including past-due dates. It excludes Won and Lost. Due tasks prioritizes high-priority work, then the earliest due date. The KPI links open their corresponding filtered views.

## Customer operations

In Customers, combine q and status with follow (due, open, future or none) and sort (newest, name or due). For example, /dashboard/customers?q=Lina&status=Lead&follow=due&sort=due. Unknown or repeated options fall back to defaults. Next due sorts by earliest open date with unscheduled customers last. Upcoming only means the next open date is in the future.

Dates use UTC calendar days. Due today equals the current UTC date. Earlier unfinished tasks are overdue. Reload after midnight for the new day. Completed tasks remain on the profile.

No reset or historical backfill is needed. Notes are visible to both roles inside the tenant on the profile. General feeds omit note bodies. Each event stores the acting demo account label, UTC timestamp and related record. Customer links use current names. Contact edits and status changes produce separate events when both change. The SQL transaction rolls back the mutation if event recording fails.


[Before overview](views/before-overview.png) · [After overview](views/after-overview.png) · [Mobile](views/after-overview-mobile.png) · [Directory](views/after-customers.png) · [Profile](views/after-profile.png) · [Activity](views/after-activity.png)

## Request flow

```mermaid
flowchart TD
  Login[Sign in / out actions] --> Sessions[(SQLite sessions)]
  Pages[Dashboard server pages] --> Auth[Verify session and resolve account]
  Edit[Editor and operation forms] --> Action[Save and update Server Actions]
  Action --> Auth
  Auth --> Sessions
  Auth --> Service[Tenant directory]
  Service --> Reads[Scoped list and detail]
  Service --> Writes[Admin check and input validation]
  Reads --> DB[(SQLite companies, customers, deals, tasks and events)]
  Writes --> DB
  Writes --> Refresh[Revalidate dashboard layout and all nested views]
  API[GET customer-summary] --> Token[Verify bearer and resolve Northstar]
  Token --> Counts[Scoped aggregate]
  Counts --> DB
```

The layout renders shared navigation. Each data entry point rechecks identity independently because layouts can persist across navigation. The list keeps controls outside Suspense while the results resolve. SQL is synchronous once started. Search uses native GET. See [Next.js authentication](https://nextjs.org/docs/app/guides/authentication) and [revalidatePath](https://nextjs.org/docs/app/api-reference/functions/revalidatePath).

## Security checklist

- Random 256-bit opaque cookies, SHA-256 session digests, one-hour server expiry, rotation on login and deletion on logout. HttpOnly, SameSite=Lax, Path=/ and Secure in production unless explicitly overridden for local HTTP.
- Server-side account mapping supplies tenant and role. Bound IDs remain untrusted. Parameterized statements scope reads and updates by tenant. Creates use the authenticated tenant. The service checks role and fields before writes.
- Fixed internal redirects and Next.js Server Action origin checks. Verified nosniff, same-origin referrer policy and CSP restricting framing, base URL, form destinations and objects.
- Server-only modules keep credentials and SQLite out of client bundles. Editors receive tenant-scoped fields and relevant choices. Write and reporting failures log fixed messages. Keep real personal data out of demo URLs and access logs.
- For deployment replace demo environment passwords with a managed identity service, add login throttling, audit trails, secret rotation and HTTPS. Restrict database file access and strengthen CSP with nonces.

## Reporting

With the production server on port 3104, run in PowerShell from the project directory

```powershell
curl.exe -i http://127.0.0.1:3104/api/customer-summary
$token = (Get-Content .env.local | Where-Object { $_ -like 'REPORT_TOKEN=*' }) -replace '^REPORT_TOKEN=', ''
Invoke-RestMethod http://127.0.0.1:3104/api/customer-summary -Headers @{Authorization="Bearer $token"}
```

Missing or wrong bearer returns 401. A valid bearer returns 200 with only total and active counts for Northstar, initially 8 and 5. Query parameters cannot select a tenant. Storage failures return 500.

## Caching and performance

Next.js 16.5.1 renders every application route dynamically. Session cookies and authorization are read per request. Customer queries have no shared cache. The report explicitly uses private, no-store. Static assets can be cached independently. Successful actions revalidate the dashboard layout including Overview, Activity, the list and profiles. Customer saves also redirect to the detail page.

The framework not-found route and app icon were static. Keeping search, navigation, icons and table rendering on the server limits custom client code to active navigation, retry, editing and mutation feedback. Larger tenants would need pagination and SQL aggregates for the overview.

## Verification

Use Edge for browser verification. Keep port 3116 free for the isolated test server.

```sh
npm run typecheck
npm run lint
npm test
npm run build
npm run verify
```

Eleven tests cover scoped reads, cross-tenant writes, viewer denial, field validation, notes, task rescheduling and completion, transaction rollback, relationship checks and Won date preservation. The Edge test checks reporting, linked company, customer, deal and task creation, company preselection, rescheduling, completion, keyboard stage movement, metrics, activity and role boundaries. The verify script runs the production build on loopback with temporary credentials and a fresh SQLite file, then stops that server and removes the temporary database. This keeps test records out of the demo. Running smoke.mjs directly instead writes to the database of the server on port 3104 (or 3000 with --dev). Run node preview.mjs 1 against production on port 3104 to capture screenshots of the demo workspace.

[Companies](views/after-companies.png) · [Pipeline](views/after-pipeline.png) · [Tasks](views/after-tasks.png)