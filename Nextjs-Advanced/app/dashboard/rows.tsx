import Link from "next/link";
import { workspace, list, type Params } from "@/lib/data";
import { Avatar, base, Due } from "./shared";
export default async function Rows({ query }: { query: Params }) {
  const rows = await list(query);
  const companies = new Map(
    (await workspace()).store.companies().map((c) => [c.id, c.name]),
  );
  return (
    <>
      <p>
        {rows.length} {rows.length === 1 ? "customer" : "customers"}
      </p>
      {rows.length ? (
        <table>
          <thead>
            <tr>
              {["Customer", "Email", "Status", "Next follow-up", "Profile"].map(
                (h) => (
                  <th key={h}>{h}</th>
                ),
              )}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr className="row" key={r.id}>
                <td>
                  <Link href={base + "/" + r.id}>
                    <Avatar name={r.name} />
                    <span>
                      {r.name}
                      {r.company && <small>{companies.get(r.company)}</small>}
                    </span>
                  </Link>
                </td>
                <td>{r.email}</td>
                <td>
                  <em className={r.status}>{r.status}</em>
                </td>
                <td data-label="Next follow-up">
                  {r.nextDue ? <Due date={r.nextDue} /> : "None"}
                </td>
                <td>
                  <Link aria-label={"View " + r.name} href={base + "/" + r.id}>
                    View →
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <p className="empty">
          No customers match. Try a different name or clear the filters.
        </p>
      )}
    </>
  );
}
