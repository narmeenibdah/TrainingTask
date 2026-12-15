// Local opt-in seed. No HTTP endpoint or client credentials.
import { accounts, db, directory, today } from "./lib/store.ts";
const sql = db(),
  store = directory(sql, accounts.admin),
  day = today();
const date = (offset) =>
  new Date(Date.parse(day) + offset * 86400000).toISOString().slice(0, 10);
sql.exec(
  "CREATE TABLE IF NOT EXISTS demo_keys (key TEXT PRIMARY KEY, record INTEGER NOT NULL)",
);
function ensure(key, kind, values) {
  const existing = sql
    .prepare("SELECT record FROM demo_keys WHERE key=?")
    .get(key);
  if (existing) return existing.record;
  const f = new FormData();
  for (const [k, v] of Object.entries(values)) f.set(k, String(v));
  const result =
    kind === "customer" ? store.save(null, f) : store.write(kind, null, f);
  if (!result.id) throw new Error("Demo setup failed for " + key);
  sql.prepare("INSERT INTO demo_keys VALUES(?,?)").run(key, result.id);
  return result.id;
}
const contacts = [
  ["Olive Works", "Manufacturing", "Nablus", "Leen Aziz", "Sales director"],
  ["Blue Arch", "Architecture", "Ramallah", "Sami Khalil", "Partner"],
  ["Fieldstone", "Consulting", "Hebron", "Hana Salem", "Operations lead"],
  ["Saffron Press", "Publishing", "Bethlehem", "Noor Omar", "Editor"],
].map(([name, industry, city, contact, job], i) => {
  const company = ensure("company-" + i, "companies", { name, city, industry });
  return ensure("contact-" + i, "customer", {
    name: contact,
    company,
    job,
    email: contact.toLowerCase().replace(" ", ".") + "@example.com",
    source: "Referral",
    status: i === 2 ? "Active" : "Lead",
  });
});
const deals = [
  ["Retail workspace", "Proposal", "18400", 2],
  ["Design portal", "Qualified", "9200", 5],
  ["Team expansion", "New", "4800", 10],
  ["Editorial platform", "Proposal", "13600", 7],
].map(([title, stage, amount, offset], i) =>
  ensure(day + "-deal-" + i, "pipeline", {
    title,
    stage,
    amount,
    customer: contacts[i],
    expected: date(offset),
  }),
);
[
  ["Review terms", "Meeting", "High", 0],
  ["Confirm scope", "Call", "High", -1],
  ["Send onboarding guide", "Email", "Medium", 0],
  ["Share project timeline", "Follow-up", "Medium", 3],
].forEach(([title, type, priority, offset], i) =>
  ensure(day + "-task-" + i, "tasks", {
    title,
    type,
    priority,
    customer: contacts[i],
    deal: deals[i],
    due: date(offset),
  }),
);
console.log("Northstar demo ready for", day);
sql.close();
