import { test } from "node:test";
import assert from "node:assert/strict";
import { accounts, directory, openStore } from "../lib/store.ts";
const sql = openStore(":memory:");
const { admin, studio, viewer } = Object.fromEntries(
  Object.entries(accounts).map(([id, user]) => [id, directory(sql, user)]),
);
const data = new FormData();
data.set("name", "Test User");
data.set("email", "test@example.com");
data.set("status", "Active");
test("tenant isolation on list and detail", () => {
  assert.equal(admin.get("9"), undefined);
  assert.equal(studio.get("1"), undefined);
  assert.equal(admin.list().length, 8);
  assert.equal(studio.list().length, 2);
});
test("cross-tenant update cannot change a row", () => {
  const before = studio.list();
  assert.ok(admin.save(9, data).errors.form);
  assert.deepEqual(studio.list(), before);
});
test("viewer cannot create or edit", () => {
  const before = admin.list();
  assert.ok(viewer.save(null, data).errors.form);
  assert.ok(viewer.save(1, data).errors.form);
  assert.deepEqual(admin.list(), before);
});
test("invalid input leaves records untouched", () => {
  const before = admin.list();
  assert.deepEqual(Object.keys(admin.save(1, new FormData()).errors), [
    "name",
    "email",
    "status",
  ]);
  assert.deepEqual(admin.list(), before);
});
test("admin creates and edits in own tenant", () => {
  const { id } = admin.save(null, data);
  assert.equal(viewer.get(String(id)).name, "Test User");
  data.set("name", "Updated");
  assert.equal(admin.save(id, data).id, id);
  assert.equal(viewer.get(String(id)).name, "Updated");
  assert.equal(studio.get(String(id)), undefined);
});
test("notes and events stay tenant scoped and feeds omit note bodies", () => {
  const note = new FormData();
  note.set("text", "Private");
  assert.equal(admin.update(2, "note", note).id, 2);
  assert.equal(viewer.notes(2)[0].body, "Private");
  assert.ok(!JSON.stringify(viewer.events()).includes("Private"));
  assert.deepEqual(studio.notes(2), []);
  assert.deepEqual(studio.events(2), []);
  assert.ok(studio.update(2, "note", note).errors);
  assert.ok(viewer.update(2, "note", note).errors);
  assert.equal(admin.events(2).length, 1);
});
test("follow-ups reject invalid dates, viewers, foreign and duplicate completion", () => {
  const f = new FormData();
  f.set("text", "Call");
  f.set("due", "2026-02-30");
  assert.ok(admin.update(1, "schedule", f).errors);
  f.set("due", "2026-12-15");
  assert.ok(viewer.update(1, "schedule", f).errors);
  assert.ok(studio.update(1, "schedule", f).errors);
  assert.equal(admin.update(1, "schedule", f).id, 1);
  assert.deepEqual(studio.tasks(), []);
  assert.equal(viewer.get("1").nextDue, "2026-12-15");
  f.set("task", String(viewer.tasks(1)[0].id));
  for (const [service, id] of [
    [viewer, 1],
    [studio, 1],
    [studio, 9],
    [admin, 2],
  ])
    assert.ok(service.update(id, "complete", f).errors);
  assert.equal(admin.update(1, "complete", f).id, 1);
  assert.ok(admin.update(1, "complete", f).errors);
  assert.equal(admin.get("1").nextDue, null);
  assert.equal(admin.events(1).length, 2);
});
test("event insert failure rolls back customer write", () => {
  const isolated = openStore(":memory:");
  const service = directory(isolated, accounts.admin);
  isolated.exec(
    "CREATE TRIGGER deny_event BEFORE INSERT ON events BEGIN SELECT RAISE(ABORT,'test'); END",
  );
  assert.throws(() => service.save(null, data));
  assert.equal(service.list().length, 8);
  isolated.close();
});
function form(fields) {
  const f = new FormData();
  for (const [k, v] of Object.entries(fields)) f.set(k, String(v));
  return f;
}
const dealFields = {
  title: "Launch",
  amount: "125.55",
  customer: 1,
  stage: "Proposal",
};
const taskFields = {
  title: "Call",
  type: "Call",
  priority: "High",
  due: "2026-12-15",
  customer: 1,
};
test("company links, task links and deal reassignment enforce tenant and customer", () => {
  const company = admin.write("companies", null, form({ name: "River" })).id;
  const contact = form({
    name: "June",
    email: "j@example.org",
    status: "Active",
    company,
  });
  assert.ok(studio.save(9, contact).errors.company);
  assert.ok(admin.save(1, contact).id);
  const deal = admin.write("pipeline", null, form(dealFields)).id;
  assert.equal(admin.deals()[0].company, company);
  assert.ok(studio.write("pipeline", null, form(dealFields)).errors.customer);
  assert.ok(
    studio.write("tasks", null, form({ ...taskFields, customer: 9, deal }))
      .errors.deal,
  );
  assert.ok(
    admin.write("tasks", null, form({ ...taskFields, customer: 2, deal }))
      .errors.deal,
  );
  const task = admin.write("tasks", null, form({ ...taskFields, deal })).id;
  assert.ok(task);
  assert.ok(
    admin.write("pipeline", deal, form({ ...dealFields, customer: 2 })).errors
      .customer,
  );
  for (const [kind, id, fields] of [
    ["companies", company, { name: "Edited" }],
    ["pipeline", deal, dealFields],
    ["stage", deal, { stage: "Won" }],
    ["tasks", task, taskFields],
  ]) {
    assert.ok(viewer.write(kind, id, form(fields)).errors);
    assert.ok(studio.write(kind, id, form(fields)).errors);
    assert.ok(viewer.write(kind, null, form(fields)).errors);
  }
  assert.deepEqual(studio.companies(), []);
  assert.deepEqual(studio.deals(), []);
  assert.deepEqual(studio.tasks(), []);
  assert.deepEqual(studio.events(), []);
  assert.equal(
    admin.write("tasks", task, form({ ...taskFields, deal, priority: "Low" }))
      .id,
    task,
  );
  assert.equal(
    admin.write("companies", company, form({ name: "River Ltd" })).id,
    company,
  );
});
test("won month uses transition date, preserves date on edits and clears on reopening", () => {
  const deal = admin.write("pipeline", null, form(dealFields)).id;
  const get = () => admin.deals().find((d) => d.id === deal);
  assert.equal(get().cents, 12555);
  assert.ok(admin.write("stage", deal, form({ stage: "Unknown" })).errors);
  assert.ok(
    admin.write("pipeline", deal, form({ ...dealFields, amount: "-1" })).errors
      .amount,
  );
  admin.write("stage", deal, form({ stage: "Won" }));
  assert.equal(get().won, new Date().toISOString().slice(0, 10));
  sql.prepare("UPDATE deals SET won='2020-01-01' WHERE id=?").run(deal);
  admin.write(
    "pipeline",
    deal,
    form({ ...dealFields, stage: "Won", amount: "320" }),
  );
  assert.equal(get().won, "2020-01-01");
  admin.write("stage", deal, form({ stage: "Qualified" }));
  assert.equal(get().won, null);
});
test("reschedule is restricted to the owning admin and open task", () => {
  const local = openStore(":memory:");
  const a = directory(local, accounts.admin);
  const { id } = a.write("tasks", null, form(taskFields));
  const move = form({ task: id, due: "2026-12-18" });
  for (const user of [accounts.viewer, accounts.studio])
    assert.ok(directory(local, user).update(1, "reschedule", move).errors);
  assert.ok(a.update(2, "reschedule", move).errors);
  assert.ok(
    a.update(1, "reschedule", form({ task: id, due: "2026-02-31" })).errors,
  );
  assert.equal(a.tasks(1)[0].due, taskFields.due);
  assert.equal(a.events().length, 1);
  assert.equal(a.update(1, "reschedule", move).id, 1);
  assert.equal(a.get("1").nextDue, "2026-12-18");
  assert.equal(a.events()[0].action, "Rescheduled task");
  assert.ok(a.update(1, "reschedule", move).errors);
  a.update(1, "complete", move);
  assert.ok(
    a.update(1, "reschedule", form({ task: id, due: "2026-12-20" })).errors,
  );
  assert.equal(a.events().length, 3);
  local.close();
});
