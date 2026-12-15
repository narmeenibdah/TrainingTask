"use client";
import { useActionState } from "react";
import { save } from "@/lib/actions";
import type { Customer } from "@/lib/store";
import { sources } from "@/lib/crm";
export default function Editor({
  record,
  companies,
  initialCompany,
}: {
  record?: Customer;
  initialCompany?: number;
  companies: { id: number; name: string }[];
}) {
  const [state, action, pending] = useActionState(
    save.bind(null, record?.id ?? null),
    {},
  );
  const errors = state.errors;
  return (
    <section className="panel">
      {record ? <h2>Edit customer</h2> : <h1>New customer</h1>}
      <form action={action} noValidate>
        <label>
          Name
          <input name="name" defaultValue={record?.name} />
          {errors?.name && <span role="alert">{errors.name}</span>}
        </label>
        <label>
          Email
          <input name="email" type="email" defaultValue={record?.email} />
          {errors?.email && <span role="alert">{errors.email}</span>}
        </label>
        <label>
          Status
          <select name="status" defaultValue={record?.status}>
            <option>Active</option>
            <option>Lead</option>
          </select>
          {errors?.status && <span role="alert">{errors.status}</span>}
        </label>
        <label>
          Company
          <select
            name="company"
            defaultValue={record?.company ?? initialCompany ?? ""}
          >
            <option value="">No company</option>
            {companies.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          {errors?.company && <span role="alert">{errors.company}</span>}
        </label>
        <label>
          Job title
          <input name="job" defaultValue={record?.job} />
          {errors?.job && <span role="alert">{errors.job}</span>}
        </label>
        <label>
          Phone
          <input type="tel" name="phone" defaultValue={record?.phone} />
          {errors?.phone && <span role="alert">{errors.phone}</span>}
        </label>
        <label>
          Lead source
          <select name="source" defaultValue={record?.source}>
            <option value="">Not specified</option>
            {sources.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
          {errors?.source && <span role="alert">{errors.source}</span>}
        </label>
        {errors?.form && <p role="alert">{errors.form}</p>}
        <button disabled={pending}>
          {pending ? "Saving…" : "Save customer"}
        </button>
      </form>
    </section>
  );
}
