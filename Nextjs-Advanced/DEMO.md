# TenantDesk walkthrough

After installing dependencies and creating .env.local, run `npm run demo` from the project directory. Reload the dashboard and sign in as Northstar Admin. This local script uses the same SQLite directory service as the app. Run one copy at a time on a training database.

The first run adds four companies and four contacts in Northstar. Each UTC day you opt in adds four linked deals in New, Qualified and Proposal plus four tasks (yesterday, today twice, and three days ahead). Expected close dates are 2, 5, 10 and 7 days ahead. A demo_keys table tracks inserted records. Repeating setup on the same day skips them, including any you have edited or completed. Runs on later days reuse contacts and retain prior deals and tasks. The script never clears existing records or seeds Orbit.

## CRM demo

1. In Companies open Blue Arch and follow Sami Khalil to the customer profile. Return to Blue Arch and choose New customer to see the company preselected. The server checks the company against the signed-in tenant again on save.
2. Use the Overdue tasks KPI. Choose Confirm scope, Reschedule, select today's UTC date and save. The task moves to Today and the overdue count falls. Use Complete to move it to Completed.
3. From Closing soon open Retail workspace, then return to Pipeline. Select Won on its Proposal card and activate Move. Follow the confirmation and compare both column totals. The open value falls by $18,400 and the monthly won count increases by one.
4. Check Activity for Rescheduled task, Completed task and Changed stage. Events are grouped by UTC date. Try the action filter. Northstar Viewer sees the records without mutation controls. Orbit Admin cannot open these records.
5. Use Tab to focus a stage selector, arrow keys to change it and Enter on Move. The button is disabled until the selection changes. On narrow screens scroll the board horizontally.

Closing soon shows up to five open deals with an expected close date, earliest first, including past-due dates. It excludes Won and Lost. Due tasks prioritizes high-priority work, then the earliest due date. The KPI links open their corresponding filtered views.