import "server-only";
import { notFound } from "next/navigation";
import { current } from "./auth";
import { db, directory, today } from "./store";
export type Params = Record<string, string | string[] | undefined>;
export function filters(p: Params) {
  const choice = (v: Params[string], values: string[]) =>
    typeof v === "string" && values.includes(v) ? v : "";
  return {
    q: typeof p.q === "string" ? p.q.trim().slice(0, 80) : "",
    status: choice(p.status, ["Active", "Lead"]),
    follow: choice(p.follow, ["due", "open", "none", "future"]),
    sort: choice(p.sort, ["name", "due", "newest"]),
  };
}
export async function workspace() {
  const user = await current();
  return { admin: user.role === "admin", store: directory(db(), user) };
}
export async function list(p: Params = {}) {
  const { store } = await workspace();
  const { q, status, follow, sort } = filters(p);
  const day = today();
  const rows = store
    .list(q, status)
    .filter(
      ({ nextDue: d }) =>
        !follow ||
        (follow === "none"
          ? !d
          : !!d &&
            (follow === "open" || (follow === "due" ? d <= day : d > day))),
    );
  if (sort === "name") rows.sort((a, b) => a.name.localeCompare(b.name));
  if (sort === "due")
    rows.sort((a, b) => (a.nextDue ?? "z").localeCompare(b.nextDue ?? "z"));
  return rows;
}
export async function customer(id: string) {
  const { admin, store } = await workspace();
  const row = store.get(id) ?? notFound();
  return {
    admin,
    row: { ...row },
    companies: store.companies().map(({ id, name }) => ({ id, name })),
    deals: store.deals().filter((d) => d.customer === row.id),
    tasks: store.tasks(row.id),
    notes: store.notes(row.id),
    events: store.events(row.id),
  };
}
