import {
  sources,
  stages,
  types,
  priorities,
  type Kind,
  type Stage,
} from "./crm.ts";
import "server-only";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import { createHash, timingSafeEqual } from "node:crypto";
export const accounts = {
  admin: { tenant: "Northstar", role: "admin", key: "ADMIN_PASSWORD" },
  viewer: { tenant: "Northstar", role: "viewer", key: "VIEWER_PASSWORD" },
  studio: { tenant: "Orbit", role: "admin", key: "STUDIO_PASSWORD" },
} as const;
export type User = (typeof accounts)[keyof typeof accounts];
export type RecordData = { name: string; email: string; status: string };
export type Customer = RecordData & {
  id: number;
  company: number | null;
  job: string;
  phone: string;
  source: (typeof sources)[number] | "";
};
export type Result = {
  values?: Record<string, string>;
  errors?: Record<string, string>;
  id?: number;
};
export function digest(s: string) {
  return createHash("sha256").update(s).digest();
}
export function matches(input: string, secret?: string) {
  return (
    !!secret &&
    secret.length >= 12 &&
    timingSafeEqual(digest(input), digest(secret))
  );
}
let connection: DatabaseSync;
export function db() {
  if (connection) return connection;
  mkdirSync("data", { recursive: true });
  const run = process.env.TENANTDESK_TEST_RUN;
  if (run && !/^[a-f0-9]{32}$/.test(run))
    throw new Error("Invalid test run identifier");
  connection = openStore(
    run ? join(tmpdir(), "tenantdesk-" + run + ".sqlite") : "data/desk.sqlite",
  );
  return connection;
}
export function openStore(path: string) {
  const sql = new DatabaseSync(path);
  sql.exec(`PRAGMA busy_timeout=3000;
CREATE TABLE IF NOT EXISTS sessions(token BLOB PRIMARY KEY, account TEXT NOT NULL,expires INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS customers(id INTEGER PRIMARY KEY,tenant TEXT NOT NULL,name TEXT NOT NULL,email TEXT NOT NULL,status TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS by_tenant ON customers(tenant,id);`);
  if (!sql.prepare("SELECT 1 FROM customers LIMIT 1").get()) {
    const insert = sql.prepare(
      "INSERT OR IGNORE INTO customers(id,tenant,name,email,status) VALUES (?,?,?,?,?)",
    );
    sql.exec("BEGIN IMMEDIATE");
    [
      "Maya Chen",
      "Omar Ali",
      "Iris Park",
      "Luca Rossi",
      "Nora Bell",
      "Eli Brooks",
      "Aya Khalil",
      "Max Reed",
      "June Cole",
      "Ali Noor",
    ].forEach((name, i) =>
      insert.run(
        i + 1,
        i < 8 ? "Northstar" : "Orbit",
        name,
        name.toLowerCase().replace(" ", ".") + "@example.com",
        i % 3 === 1 ? "Lead" : "Active",
      ),
    );
    sql.exec("COMMIT");
  }
  sql.exec(`
CREATE TABLE IF NOT EXISTS tasks(id INTEGER PRIMARY KEY,customer INTEGER NOT NULL REFERENCES customers(id),title TEXT NOT NULL,due TEXT NOT NULL,done INTEGER DEFAULT 0);
CREATE INDEX IF NOT EXISTS task_dates ON tasks(customer,done,due);
CREATE TABLE IF NOT EXISTS events(id INTEGER PRIMARY KEY,customer INTEGER NOT NULL REFERENCES customers(id),actor TEXT NOT NULL,action TEXT NOT NULL,stamp TEXT NOT NULL,body TEXT);
CREATE INDEX IF NOT EXISTS history ON events(customer,id);`);
  sql.exec("BEGIN IMMEDIATE");
  try {
    sql.exec(`CREATE TABLE IF NOT EXISTS companies(id INTEGER PRIMARY KEY,tenant TEXT NOT NULL,name TEXT NOT NULL,industry TEXT,website TEXT,city TEXT);
CREATE TABLE IF NOT EXISTS deals(id INTEGER PRIMARY KEY,customer INTEGER NOT NULL REFERENCES customers(id),title TEXT NOT NULL,cents INTEGER NOT NULL,stage TEXT NOT NULL,expected TEXT,notes TEXT,won TEXT);`);
    function extend(table: string, fields: string[]) {
      const columns = sql.prepare("PRAGMA table_info(" + table + ")").all();
      for (const field of fields)
        if (!columns.some((c) => c.name === field.split(" ")[0]))
          sql.exec("ALTER TABLE " + table + " ADD COLUMN " + field);
    }
    extend("customers", [
      "company INTEGER REFERENCES companies(id)",
      "job TEXT DEFAULT ''",
      "phone TEXT DEFAULT ''",
      "source TEXT DEFAULT ''",
    ]);
    extend("tasks", [
      "deal INTEGER REFERENCES deals(id)",
      "type TEXT DEFAULT 'Follow-up'",
      "priority TEXT DEFAULT 'Medium'",
    ]);
    if (
      !sql
        .prepare("PRAGMA table_info(events)")
        .all()
        .some((c) => c.name === "tenant")
    ) {
      sql.exec(`ALTER TABLE events RENAME TO legacy_events;
CREATE TABLE events(id INTEGER PRIMARY KEY,tenant TEXT NOT NULL,customer INTEGER REFERENCES customers(id),actor TEXT NOT NULL,action TEXT NOT NULL,stamp TEXT NOT NULL,body TEXT,kind TEXT,entity INTEGER,label TEXT);
INSERT INTO events(id,tenant,customer,actor,action,stamp,body)
SELECT e.id,c.tenant,e.customer,e.actor,e.action,e.stamp,e.body FROM legacy_events e JOIN customers c ON c.id=e.customer;
DROP TABLE legacy_events;
CREATE INDEX history ON events(customer,id);`);
    }
    sql.exec("COMMIT");
  } catch (error) {
    sql.exec("ROLLBACK");
    throw error;
  }
  return sql;
}
export const actions = [
  "Created customer",
  "Edited customer",
  "Changed status",
  "Added note",
  "Scheduled follow-up",
  "Completed follow-up",
  "Created company",
  "Edited company",
  "Created deal",
  "Edited deal",
  "Changed stage",
  "Created task",
  "Edited task",
  "Completed task",
  "Rescheduled task",
];
export type Company = {
  id: number;
  name: string;
  industry: string;
  website: string;
  city: string;
};
export type Deal = {
  id: number;
  customer: number;
  name: string;
  title: string;
  cents: number;
  stage: Stage;
  expected: string;
  notes: string;
  won: string | null;
  company: number | null;
};
export type Task = {
  dealTitle: string | null;
  deal: number | null;
  type: string;
  priority: string;
  id: number;
  customer: number;
  name: string;
  title: string;
  due: string;
  done: number;
};
export type EventRow = {
  kind: Kind | null;
  entity: number | null;
  id: number;
  customer: number;
  name: string;
  action: string;
  actor: string;
  stamp: string;
};
export const today = () => new Date().toISOString().slice(0, 10);
export function validDay(s: string) {
  return (
    /^[1-9]\d{3}-\d\d-\d\d$/.test(s) &&
    Number.isFinite(Date.parse(s)) &&
    new Date(s).toISOString().slice(0, 10) === s
  );
}

export function directory(sql: DatabaseSync, user: User) {
  const columns =
    "SELECT id,name,email,status,company,job,phone,source,(SELECT min(due) FROM tasks WHERE customer=customers.id AND done=0) AS nextDue FROM customers WHERE tenant=?";
  function record(id: number, index: number, body: string | null = null) {
    sql
      .prepare(
        "INSERT INTO events(tenant,customer,actor,action,stamp,body) VALUES(?,?,?,?,?,?)",
      )
      .run(
        user.tenant,
        id,
        user.tenant + " Admin",
        actions[index],
        new Date().toISOString(),
        body,
      );
  }
  function transaction(write: () => Result) {
    if (user.role !== "admin")
      return { errors: { form: "Administrator access required." } };
    sql.exec("BEGIN IMMEDIATE");
    try {
      const result = write();
      sql.exec(result.errors ? "ROLLBACK" : "COMMIT");
      return result;
    } catch (error) {
      sql.exec("ROLLBACK");
      throw error;
    }
  }
  function audit(
    kind: Kind,
    entity: number,
    customer: number | null,
    action: string,
    label: string,
  ) {
    sql
      .prepare(
        "INSERT INTO events(tenant,customer,actor,action,stamp,kind,entity,label) VALUES(?,?,?,?,?,?,?,?)",
      )
      .run(
        user.tenant,
        customer,
        user.tenant + " Admin",
        action,
        new Date().toISOString(),
        kind,
        entity,
        label,
      );
  }
  const unavailable = {
    errors: { form: "Customer or follow-up unavailable." },
  };

  return {
    companies() {
      return sql
        .prepare(
          "SELECT id,name,industry,website,city FROM companies WHERE tenant=? ORDER BY name COLLATE NOCASE",
        )
        .all(user.tenant) as Company[];
    },
    deals() {
      return sql
        .prepare(
          "SELECT d.*,c.name,c.company FROM deals d JOIN customers c ON c.id=d.customer WHERE c.tenant=? ORDER BY d.id DESC",
        )
        .all(user.tenant) as Deal[];
    },
    write(kind: Kind | "stage", id: number | null, f: FormData): Result {
      return transaction(() => {
        if (id !== null && !Number.isSafeInteger(id)) return unavailable;
        const errors: Record<string, string> = {};
        const field = (key: string, max = 120, required = false) => {
          const raw = f.get(key);
          const v = typeof raw === "string" ? raw.trim() : "";
          if ((required && !v) || v.length > max)
            errors[key] =
              "Enter " + (required ? "1" : "0") + "–" + max + " characters.";
          return v;
        };
        const valid = () => !Object.keys(errors).length;
        if (kind === "companies") {
          if (id !== null && !this.companies().some((c) => c.id === id))
            return unavailable;
          const name = field("name", 100, true),
            industry = field("industry"),
            website = field("website", 300),
            city = field("city");
          if (
            website &&
            (!URL.canParse(website) || !/^https?:\/\//i.test(website))
          )
            errors.website = "Use a complete http or https URL.";
          if (!valid()) return { errors };
          const key =
            id ??
            Number(
              sql
                .prepare(
                  "INSERT INTO companies(tenant,name,industry,website,city) VALUES(?,?,?,?,?)",
                )
                .run(user.tenant, name, industry, website, city)
                .lastInsertRowid,
            );
          if (id)
            sql
              .prepare(
                "UPDATE companies SET name=?,industry=?,website=?,city=? WHERE id=? AND tenant=?",
              )
              .run(name, industry, website, city, id, user.tenant);
          audit(
            kind,
            key,
            null,
            id ? "Edited company" : "Created company",
            name,
          );
          return { id: key };
        }
        if (kind === "pipeline" || kind === "stage") {
          const old = this.deals().find((d) => d.id === id);
          if ((id !== null || kind === "stage") && !old) return unavailable;
          const stage = field("stage") as Stage;
          if (!stages.includes(stage))
            return { errors: { stage: "Select a valid stage." } };
          const won =
            stage === "Won" ? (old?.stage === "Won" ? old.won : today()) : null;
          if (kind === "stage") {
            if (!old) return unavailable;
            if (old.stage !== stage) {
              sql
                .prepare(
                  "UPDATE deals SET stage=?,won=? WHERE id=? AND customer=?",
                )
                .run(stage, won, old.id, old.customer);
              audit(
                "pipeline",
                old.id,
                old.customer,
                "Changed stage",
                old.title + " · " + stage,
              );
            }
            return { id: old.id };
          }
          const title = field("title", 120, true),
            customer = Number(field("customer")),
            amount = field("amount"),
            expected = field("expected"),
            notes = field("notes", 2000);
          if (!this.get(String(customer)))
            errors.customer = "Choose a workspace customer.";
          if (
            old &&
            old.customer !== customer &&
            this.tasks().some((t) => t.deal === id)
          )
            errors.customer =
              "Unlink the deal from its tasks before changing customer.";
          if (!/^\d{1,10}(\.\d{1,2})?$/.test(amount))
            errors.amount =
              "Enter a nonnegative USD value with up to two decimals.";
          if (expected && !validDay(expected))
            errors.expected = "Choose a valid close date.";
          if (!valid()) return { errors };
          const values = [
            customer,
            title,
            Math.round(Number(amount) * 100),
            stage,
            expected,
            notes,
            won,
          ];
          const key =
            id ??
            Number(
              sql
                .prepare(
                  "INSERT INTO deals(customer,title,cents,stage,expected,notes,won) VALUES(?,?,?,?,?,?,?)",
                )
                .run(...values).lastInsertRowid,
            );
          if (old)
            sql
              .prepare(
                "UPDATE deals SET customer=?,title=?,cents=?,stage=?,expected=?,notes=?,won=? WHERE id=? AND customer=?",
              )
              .run(...values, old.id, old.customer);
          audit(
            kind,
            key,
            customer,
            id ? "Edited deal" : "Created deal",
            title,
          );
          if (old && old.stage !== stage)
            audit(kind, key, customer, "Changed stage", title + " · " + stage);
          return { id: key };
        }
        if (kind !== "tasks") return unavailable;
        const old = this.tasks().find((t) => t.id === id);
        if (id !== null && !old) return unavailable;
        const title = field("title", 120, true),
          customer = Number(field("customer")),
          link = field("deal"),
          deal = link ? Number(link) : null,
          due = field("due"),
          priority = field("priority"),
          type = field("type");
        if (!this.get(String(customer)))
          errors.customer = "Choose a workspace customer.";
        if (
          link &&
          !this.deals().some((d) => d.id === deal && d.customer === customer)
        )
          errors.deal = "Choose a deal belonging to this customer.";
        if (!validDay(due)) errors.due = "Choose a valid due date.";
        if (!types.includes(type)) errors.type = "Choose a task type.";
        if (!priorities.includes(priority))
          errors.priority = "Choose a priority.";
        if (!valid()) return { errors };
        const values = [title, customer, deal, due, priority, type];
        const key =
          id ??
          Number(
            sql
              .prepare(
                "INSERT INTO tasks(title,customer,deal,due,priority,type) VALUES(?,?,?,?,?,?)",
              )
              .run(...values).lastInsertRowid,
          );
        if (old)
          sql
            .prepare(
              "UPDATE tasks SET title=?,customer=?,deal=?,due=?,priority=?,type=? WHERE id=? AND customer=?",
            )
            .run(...values, old.id, old.customer);
        audit(kind, key, customer, id ? "Edited task" : "Created task", title);
        return { id: key };
      });
    },
    list(q = "", status = "") {
      return sql
        .prepare(
          columns +
            " AND (?='' OR status=?) AND instr(lower(name || ' ' || email),lower(?))>0 ORDER BY id DESC",
        )
        .all(user.tenant, status, status, q) as (Customer & {
        nextDue: string | null;
      })[];
    },
    get(id: string) {
      if (!/^[1-9]\d{0,14}$/.test(id)) return;
      return sql.prepare(columns + " AND id=?").get(user.tenant, id) as
        Customer | undefined;
    },
    tasks(id: number | null = null) {
      return sql
        .prepare(
          "SELECT t.*,c.name,d.title AS dealTitle FROM tasks t JOIN customers c ON c.id=t.customer LEFT JOIN deals d ON d.id=t.deal AND d.customer=c.id WHERE c.tenant=? AND (? IS NULL OR c.id=?) ORDER BY done,due,t.id",
        )
        .all(user.tenant, id, id) as Task[];
    },
    events(id: number | null = null, action = "") {
      return sql
        .prepare(
          "SELECT e.id,e.customer,e.kind,e.entity,coalesce(e.label,c.name) AS name,e.action,e.actor,e.stamp FROM events e LEFT JOIN customers c ON c.id=e.customer AND c.tenant=e.tenant WHERE e.tenant=? AND (? IS NULL OR e.customer=?) AND (?='' OR e.action=?) ORDER BY e.id DESC",
        )
        .all(user.tenant, id, id, action, action) as EventRow[];
    },
    notes(id: number) {
      return sql
        .prepare(
          "SELECT body,actor,stamp FROM events JOIN customers c ON c.id=customer WHERE c.tenant=? AND customer=? AND body IS NOT NULL ORDER BY events.id DESC",
        )
        .all(user.tenant, id) as {
        body: string;
        actor: string;
        stamp: string;
      }[];
    },
    update(id: number, kind: string, data: FormData): Result {
      return transaction(() => {
        if (!Number.isSafeInteger(id) || !this.get(String(id)))
          return unavailable;
        const text = String(data.get("text") ?? "").trim(),
          day = String(data.get("due") ?? "");
        if (kind === "note" && text && text.length <= 1500) record(id, 3, text);
        else if (
          kind === "schedule" &&
          text &&
          text.length <= 120 &&
          validDay(day)
        ) {
          sql
            .prepare("INSERT INTO tasks(customer,title,due) VALUES(?,?,?)")
            .run(id, text, day);
          record(id, 4);
        } else if (kind === "reschedule") {
          const task = Number(data.get("task"));
          if (!validDay(day))
            return { errors: { form: "Choose a valid UTC date." } };
          const row = this.tasks(id).find((t) => t.id === task && !t.done);
          if (!row) return unavailable;
          if (row.due === day)
            return { errors: { form: "Choose a different date." } };
          sql
            .prepare(
              "UPDATE tasks SET due=? WHERE id=? AND customer=? AND done=0",
            )
            .run(day, task, id);
          audit("tasks", task, id, "Rescheduled task", row.title + " · " + day);
        } else if (kind === "complete") {
          const task = Number(data.get("task"));
          if (
            !Number.isSafeInteger(task) ||
            !sql
              .prepare(
                "UPDATE tasks SET done=1 WHERE id=? AND customer=? AND done=0",
              )
              .run(task, id).changes
          )
            return unavailable;
          audit(
            "tasks",
            task,
            id,
            "Completed task",
            this.tasks(id).find((t) => t.id === task)!.title,
          );
        } else
          return {
            errors: { form: "Check the text and date, then try again." },
          };
        return { id };
      });
    },
    save(id: number | null, form: FormData): Result {
      if (user.role !== "admin")
        return { errors: { form: "Only administrators can save customers." } };
      const value = (key: string) => {
        const s = form.get(key);
        return typeof s === "string" ? s.trim() : "";
      };
      const name = value("name"),
        email = value("email"),
        status = value("status"),
        job = value("job"),
        phone = value("phone"),
        source = value("source"),
        company = value("company") ? Number(value("company")) : null;
      const errors: NonNullable<Result["errors"]> = {};
      if (job.length > 100) errors.job = "Use at most 100 characters.";
      if (phone && !/^[+()0-9 .-]{5,30}$/.test(phone))
        errors.phone = "Enter a phone number with 5–30 characters.";
      if (source && !sources.some((s) => s === source))
        errors.source = "Select a listed source.";
      if (company !== null && !this.companies().some((c) => c.id === company))
        errors.company = "Choose a workspace company.";
      if (!name || name.length > 80)
        errors.name = "Enter a name of 1–80 characters.";
      if (
        email.length > 254 ||
        !/^\S+@[^\s@]+\.[^\s@]+$/.test(email) ||
        email.split("@").length !== 2
      )
        errors.email = "Enter a valid email address.";
      if (!["Active", "Lead"].includes(status))
        errors.status = "Select Active or Lead.";
      if (Object.keys(errors).length) return { errors };
      return transaction(() => {
        if (id === null) {
          const created = Number(
            sql
              .prepare(
                "INSERT INTO customers(tenant,name,email,status,company,job,phone,source) VALUES(?,?,?,?,?,?,?,?)",
              )
              .run(
                user.tenant,
                name,
                email,
                status,
                company,
                job,
                phone,
                source,
              ).lastInsertRowid,
          );
          record(created, 0);
          return { id: created };
        }
        if (!Number.isSafeInteger(id)) return unavailable;
        const old = this.get(String(id));
        if (!old) return unavailable;
        sql
          .prepare(
            "UPDATE customers SET name=?,email=?,status=?,company=?,job=?,phone=?,source=? WHERE tenant=? AND id=?",
          )
          .run(
            name,
            email,
            status,
            company,
            job,
            phone,
            source,
            user.tenant,
            id,
          );
        if (
          old.name !== name ||
          old.email !== email ||
          old.company !== company ||
          old.job !== job ||
          old.phone !== phone ||
          old.source !== source
        )
          record(id, 1);
        if (old.status !== status) record(id, 2);
        return { id };
      });
    },
  };
}
