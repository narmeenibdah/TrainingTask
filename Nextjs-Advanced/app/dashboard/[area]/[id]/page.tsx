import Link from "next/link";
import { notFound } from "next/navigation";
import { workspace, type Params } from "@/lib/data";
import { modules, type Kind, money } from "@/lib/crm";
import CRMForm from "../../crm-form";
import { DealLinks, TaskList } from "../../records";
import { base } from "../../shared";
export const metadata = { title: "Record details" };
export default async function Detail({
  params,
  searchParams,
}: {
  params: Promise<{ area: string; id: string }>;
  searchParams: Promise<Params>;
}) {
  const route = await params,
    kind = route.area as Kind,
    query = await searchParams;
  if (!Object.hasOwn(modules, kind)) notFound();
  const { admin, store } = await workspace();
  const id = route.id === "new" ? null : Number(route.id);
  if (
    id === null ? !admin : !Number.isSafeInteger(id) || String(id) !== route.id
  )
    notFound();
  const customers = store.list(),
    deals = store.deals(),
    tasks = store.tasks();
  const company =
    kind === "companies"
      ? store.companies().find((c) => c.id === id)
      : undefined;
  const deal = kind === "pipeline" ? deals.find((d) => d.id === id) : undefined;
  const task = kind === "tasks" ? tasks.find((t) => t.id === id) : undefined;
  const row = company ?? deal ?? task;
  if (id !== null && !row) notFound();
  const initial: Record<string, string> = { priority: "Medium" };
  if (row)
    for (const [key, v] of Object.entries(row)) initial[key] = String(v ?? "");
  if (deal) initial.amount = String(deal.cents / 100);
  if (
    !id &&
    typeof query.customer === "string" &&
    customers.some((c) => String(c.id) === query.customer)
  )
    initial.customer = query.customer;
  if (
    !id &&
    typeof query.deal === "string" &&
    deals.some(
      (d) =>
        String(d.id) === query.deal && String(d.customer) === initial.customer,
    )
  )
    initial.deal = query.deal;
  const editor = admin && (
    <CRMForm
      key={JSON.stringify(initial)}
      id={id}
      kind={kind}
      initial={initial}
      customers={
        kind === "companies"
          ? []
          : customers.map(({ id, name }) => ({ id, name }))
      }
      deals={
        kind === "tasks"
          ? deals.map(({ id, title, customer }) => ({
              id,
              name: title,
              customer,
            }))
          : []
      }
    />
  );
  const linked = customers.filter((c) => c.company === id);
  return (
    <>
      <Link href={"/dashboard/" + kind}>
        ← {kind[0].toUpperCase() + kind.slice(1)}
      </Link>
      {!row ? (
        <div className="create">{editor}</div>
      ) : (
        <>
          <div className="profile">
            <h1>{company?.name ?? deal?.title ?? task?.title}</h1>
          </div>
          {query.saved === "1" && <p role="status">Changes saved.</p>}
          <div className="profileGrid">
            <div>
              {company && (
                <>
                  <section>
                    <h2>Company details</h2>
                    <p>
                      {company.industry || "Industry unspecified"} ·{" "}
                      {company.city || "City unspecified"}
                    </p>
                    {company.website && (
                      <a href={company.website}>{company.website}</a>
                    )}
                  </section>
                  <section>
                    <div className="bar">
                      <h2>Contacts</h2>
                      {admin && (
                        <Link href={base + "/new?company=" + company.id}>
                          New customer
                        </Link>
                      )}
                    </div>
                    {linked.length ? (
                      linked.map((c) => (
                        <Link
                          className="task"
                          key={c.id}
                          href={base + "/" + c.id}
                        >
                          {c.name} <small>{c.job || c.email}</small>
                        </Link>
                      ))
                    ) : (
                      <p>Link contacts from customer profiles.</p>
                    )}
                  </section>
                  <section>
                    <h2>Deals</h2>
                    <DealLinks deals={deals.filter((d) => d.company === id)} />
                  </section>
                </>
              )}
              {deal && (
                <>
                  <section>
                    <h2>
                      {money(deal.cents)} · {deal.stage}
                    </h2>
                    <p>
                      <Link href={base + "/" + deal.customer}>{deal.name}</Link>
                    </p>
                    Expected close · {deal.expected || "Unscheduled"}
                    {deal.won && <p>Won · {deal.won}</p>}
                    <article>{deal.notes || "No deal notes."}</article>
                  </section>
                  <section>
                    <div className="bar">
                      <h2>Tasks</h2>
                      {admin && (
                        <Link
                          href={
                            "/dashboard/tasks/new?customer=" +
                            deal.customer +
                            "&deal=" +
                            id
                          }
                        >
                          New task
                        </Link>
                      )}
                    </div>
                    <TaskList
                      tasks={tasks.filter((t) => t.deal === id)}
                      admin={admin}
                    />
                  </section>
                </>
              )}
              {task && (
                <section>
                  <h2>
                    {task.done ? "Completed" : "Open"} · {task.due}
                  </h2>
                  <TaskList tasks={[task]} admin={admin} />
                  <DealLinks deals={deals.filter((d) => d.id === task.deal)} />
                </section>
              )}
            </div>
            {editor && <div>{editor}</div>}
          </div>
        </>
      )}
    </>
  );
}
