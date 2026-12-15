"use client";
import { useActionState, useState } from "react";
import { saveCRM } from "@/lib/actions";
import { modules, priorities, stages, types, type Kind } from "@/lib/crm";
import { useFeedback } from "./feedback";
export function StageControl({
  id,
  stage,
  title,
}: {
  id: number;
  stage: string;
  title: string;
}) {
  const notify = useFeedback();
  const [selected, select] = useState(stage);
  const [result, submit, pending] = useActionState(
    async (prev: import("@/lib/store").Result, form: FormData) => {
      notify("");
      const response = await saveCRM("stage", id, prev, form);
      if (response.id) notify(title + " moved to " + form.get("stage") + ".");
      return response;
    },
    {},
  );
  return (
    <form action={submit} className="stage" aria-busy={pending}>
      <select
        aria-label={"Stage for " + title}
        name="stage"
        value={selected}
        disabled={pending}
        onChange={(event) => select(event.target.value)}
      >
        {stages.map((s) => (
          <option key={s}>{s}</option>
        ))}
      </select>
      <button disabled={pending || stage === selected}>
        {pending ? "Moving…" : "Move"}
      </button>
      {result.errors && (
        <span role="alert">{result.errors.stage || result.errors.form}</span>
      )}
    </form>
  );
}
type Option = { id: number; name: string };
export default function CRMForm({
  kind,
  id,
  initial,
  customers,
  deals,
}: {
  kind: Kind;
  id: number | null;
  initial: Record<string, string>;
  customers: Option[];
  deals: (Option & { customer: number })[];
}) {
  const [state, submit, pending] = useActionState(
    saveCRM.bind(null, kind, id),
    {},
  );
  const [customer, setCustomer] = useState(initial.customer ?? "");
  const value = (key: string) => state.values?.[key] ?? initial[key] ?? "";
  const error = (key: string) =>
    state.errors?.[key] && <span role="alert">{state.errors[key]}</span>;
  const input = (key: string, label: string, type = "text") => (
    <label>
      {label}
      <input type={type} name={key} defaultValue={value(key)} />
      {error(key)}
    </label>
  );
  const choice = (key: string, label: string, options: readonly string[]) => (
    <label>
      {label}
      <select name={key} defaultValue={value(key) || options[0]}>
        {options.map((o) => (
          <option key={o}>{o}</option>
        ))}
      </select>
      {error(key)}
    </label>
  );
  return (
    <section className="panel">
      <h2>
        {id ? "Edit" : "New"} {modules[kind]}
      </h2>
      <form action={submit} noValidate>
        {kind === "companies" ? (
          <>
            {input("name", "Company name *")}
            {input("industry", "Industry")}
            {input("website", "Website", "url")}
            {input("city", "City")}
          </>
        ) : (
          <>
            {input("title", "Title *")}
            <label>
              Customer *
              <select
                name="customer"
                value={customer}
                onChange={(e) => setCustomer(e.target.value)}
              >
                <option value="">Select customer</option>
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
              {error("customer")}
            </label>
            {kind === "pipeline" ? (
              <>
                {input("amount", "Estimated value (USD) *")}
                {choice("stage", "Stage", stages)}
                {input("expected", "Expected close date", "date")}
                <label>
                  Notes
                  <textarea name="notes" defaultValue={value("notes")} />
                  {error("notes")}
                </label>
              </>
            ) : (
              <>
                <label>
                  Linked deal
                  <select
                    key={customer}
                    name="deal"
                    defaultValue={value("deal")}
                  >
                    <option value="">No deal</option>
                    {deals
                      .filter((d) => String(d.customer) === customer)
                      .map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.name}
                        </option>
                      ))}
                  </select>
                  {error("deal")}
                </label>
                {choice("type", "Type", types)}
                {input("due", "Due date (UTC) *", "date")}
                {choice("priority", "Priority", priorities)}
              </>
            )}
          </>
        )}
        {error("form")}
        <button disabled={pending}>
          {pending ? "Saving…" : "Save " + modules[kind]}
        </button>
      </form>
    </section>
  );
}
