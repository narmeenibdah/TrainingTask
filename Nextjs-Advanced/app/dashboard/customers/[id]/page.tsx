import { customer } from "@/lib/data";
import Link from "next/link";
import { DealLinks, TaskList } from "../../records";
import Editor from "../../editor";
import Operation from "../../operation";
import { Avatar, Feed, Stamp, base } from "../../shared";
export const metadata = { title: "Customer profile" };
export default async function Detail({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ saved?: string }>;
}) {
  const {
    row: r,
    admin,
    tasks,
    companies,
    deals,
    notes,
    events,
  } = await customer((await params).id);
  return (
    <>
      <Link href={base}>← Customers</Link>
      <div className="profile">
        <Avatar name={r.name} />
        <div>
          <h1>{r.name}</h1>
          <a href={"mailto:" + encodeURIComponent(r.email)}>{r.email}</a>
        </div>
        <em className={r.status}>{r.status}</em>
      </div>
      {(await searchParams).saved === "1" && (
        <p role="status">Customer saved.</p>
      )}
      <div className="profileGrid">
        <div>
          <section>
            <h2>Contact details</h2>
            <p>
              {r.job || "No job title"} ·{" "}
              {r.company ? (
                <Link href={"/dashboard/companies/" + r.company}>
                  {companies.find((c) => c.id === r.company)?.name}
                </Link>
              ) : (
                "No company"
              )}
            </p>
            <p>
              Phone · {r.phone || "—"}
              <br />
              Lead source · {r.source || "—"}
            </p>
          </section>
          <section>
            <div className="bar">
              <h2>Deals</h2>
              {admin && (
                <Link href={"/dashboard/pipeline/new?customer=" + r.id}>
                  New deal
                </Link>
              )}
            </div>
            <DealLinks deals={deals} />
          </section>
          <section>
            <div className="bar">
              <h2>Tasks & follow-ups</h2>
              {admin && (
                <Link href={"/dashboard/tasks/new?customer=" + r.id}>
                  New task
                </Link>
              )}
            </div>
            <TaskList tasks={tasks} admin={admin} />
            {admin && <Operation kind="schedule" id={r.id} />}
          </section>
          <section>
            <h2>Internal notes</h2>
            {notes.length ? (
              notes.map((n, i) => (
                <article key={i}>
                  {n.body}
                  <small>
                    {n.actor} · <Stamp stamp={n.stamp} />
                  </small>
                </article>
              ))
            ) : (
              <p>No notes yet.</p>
            )}
            {admin && <Operation kind="note" id={r.id} />}
          </section>
        </div>
        <div>
          {admin && (
            <Editor companies={companies} record={r} key={JSON.stringify(r)} />
          )}
          <section>
            <h2>Customer activity</h2>
            <Feed events={events} />
          </section>
        </div>
      </div>
    </>
  );
}
