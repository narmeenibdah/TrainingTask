import { Suspense } from "react";
import Link from "next/link";
import { filters, type Params, workspace } from "@/lib/data";
import Rows from "../rows";
import { Add, base } from "../shared";
export const metadata = { title: "Customers" };
export default async function Customers({
  searchParams,
}: {
  searchParams: Promise<Params>;
}) {
  const query = await searchParams,
    { q, status, follow, sort } = filters(query),
    key = JSON.stringify([q, status, follow, sort]);
  return (
    <>
      <div className="bar">
        <h1>Customers</h1>
        {(await workspace()).admin && <Add />}
      </div>
      <section>
        <form key={key} className="filters">
          <label>
            Search
            <input
              name="q"
              placeholder="Name or email"
              maxLength={80}
              defaultValue={q}
            />
          </label>
          <label>
            Status
            <select name="status" defaultValue={status}>
              <option value="">All statuses</option>
              <option>Active</option>
              <option>Lead</option>
            </select>
          </label>
          <label>
            Follow-up
            <select name="follow" defaultValue={follow}>
              <option value="">All follow-ups</option>
              <option value="due">Today or overdue</option>
              <option value="open">Any open</option>
              <option value="future">Upcoming only</option>
              <option value="none">None open</option>
            </select>
          </label>
          <label>
            Sort by
            <select name="sort" defaultValue={sort}>
              <option value="newest">Newest</option>
              <option value="name">Name A–Z</option>
              <option value="due">Next due</option>
            </select>
          </label>
          <button>Search</button>
          <Link href={base}>Clear filters</Link>
        </form>
        <Suspense
          key={"rows-" + key}
          fallback={<p role="status">Finding customers…</p>}
        >
          <Rows query={query} />
        </Suspense>
      </section>
    </>
  );
}
