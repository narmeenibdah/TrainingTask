import Link from "next/link";
import { notFound } from "next/navigation";
import { Plus, Building2 } from "lucide-react";
import { workspace, type Params } from "@/lib/data";
import { today } from "@/lib/store";
import { modules, type Kind, money, stages, bucket, dealView } from "@/lib/crm";
import { TaskList } from "../records";
import { ActionFeedback } from "../feedback";
import { StageControl } from "../crm-form";
type Props = {
  params: Promise<{ area: string }>;
  searchParams: Promise<Params>;
};
export async function generateMetadata({ params }: Props) {
  const { area } = await params;
  return { title: area[0].toUpperCase() + area.slice(1) };
}
export default async function Collection({ params, searchParams }: Props) {
  const area = (await params).area as Kind;
  if (!Object.hasOwn(modules, area)) notFound();
  const { admin, store } = await workspace(),
    url = "/dashboard/" + area,
    day = today(),
    query = await searchParams;
  const title = area[0].toUpperCase() + area.slice(1);
  const header = (
    <div className="bar">
      <h1>{title}</h1>
      {admin && (
        <Link className="btn" href={url + "/new"}>
          <Plus />
          New {modules[area]}
        </Link>
      )}
    </div>
  );
  if (area === "companies") {
    const q = typeof query.q === "string" ? query.q.trim().slice(0, 100) : "";
    const companies = store
      .companies()
      .filter((c) =>
        [c.name, c.industry, c.city]
          .join(" ")
          .toLowerCase()
          .includes(q.toLowerCase()),
      );
    const contacts = store.list(),
      deals = store.deals();
    return (
      <>
        {header}
        <section>
          <form className="filters" key={q}>
            <label>
              Search companies
              <input
                name="q"
                defaultValue={q}
                placeholder="Company, industry or city"
              />
            </label>
            <button>Search</button>
            <Link href={url}>Clear</Link>
          </form>
          <p>{companies.length} results</p>
          {companies.length ? (
            <table className="companies">
              <thead>
                <tr>
                  {["Company", "Industry", "City", "Contacts", "Deals"].map(
                    (s) => (
                      <th key={s}>{s}</th>
                    ),
                  )}
                </tr>
              </thead>
              <tbody>
                {companies.map((c) => (
                  <tr key={c.id}>
                    <td>
                      <Link href={url + "/" + c.id}>
                        <Building2 />
                        {c.name}
                      </Link>
                    </td>
                    <td data-label="Industry">{c.industry || "—"}</td>
                    <td data-label="City">{c.city || "—"}</td>
                    <td data-label="Contacts">
                      {contacts.filter((r) => r.company === c.id).length}
                    </td>
                    <td data-label="Deals">
                      {deals.filter((d) => d.company === c.id).length}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="empty">
              {q ? "No matching companies." : "No companies yet."}
            </p>
          )}
        </section>
      </>
    );
  }
  const pipeline = area === "pipeline";
  const labels = pipeline
    ? ["All deals", "Open", "Won this month"]
    : ["Today", "Upcoming", "Overdue", "Completed"];
  const keys = pipeline
    ? ["all", "open", "won"]
    : labels.map((s) => s.toLowerCase());
  const view =
    typeof query.view === "string" && keys.includes(query.view)
      ? query.view
      : keys[0];
  const tasks = pipeline ? [] : store.tasks();
  const companies = new Map(
    pipeline ? store.companies().map((c) => [c.id, c.name] as const) : [],
  );
  const tabs = (
    <div className="tabs">
      {keys.map((key, i) => (
        <Link
          key={key}
          aria-current={key === view ? "page" : undefined}
          href={url + "?view=" + key}
        >
          {labels[i]}
          {!pipeline && (
            <span>
              {tasks.filter((t) => bucket(t, day) === labels[i]).length}
            </span>
          )}
        </Link>
      ))}
    </div>
  );
  if (!pipeline)
    return (
      <>
        {header}
        {tabs}
        <section>
          <h2>{labels[keys.indexOf(view)]} · UTC</h2>
          <ActionFeedback key={view}>
            <TaskList
              admin={admin}
              view={view}
              tasks={tasks.filter((t) => bucket(t, day).toLowerCase() === view)}
            />
          </ActionFeedback>
        </section>
      </>
    );
  const deals = store.deals().filter((d) => dealView(d, view, day));
  return (
    <>
      {header}
      {tabs}
      <ActionFeedback key={view}>
        <div
          className={"board " + view}
          tabIndex={0}
          role="region"
          aria-label="Sales pipeline in USD"
        >
          {stages
            .filter((stage) =>
              view === "won"
                ? stage === "Won"
                : view === "open"
                  ? stage !== "Won" && stage !== "Lost"
                  : true,
            )
            .map((stage) => {
              const cards = deals.filter((d) => d.stage === stage);
              return (
                <section key={stage} className="lane">
                  <h2>
                    {stage} <span>{cards.length}</span>
                  </h2>
                  <p>{money(cards.reduce((sum, d) => sum + d.cents, 0))}</p>
                  {cards.length ? (
                    cards.map((d) => (
                      <div className="card" key={d.id}>
                        <Link href={url + "/" + d.id}>{d.title}</Link>
                        <small>
                          <Link
                            href={
                              d.company
                                ? "/dashboard/companies/" + d.company
                                : "/dashboard/customers/" + d.customer
                            }
                          >
                            {d.company ? companies.get(d.company) : d.name}
                          </Link>
                        </small>
                        <strong>{money(d.cents)}</strong>
                        {d.expected && (
                          <small>
                            Close ·{" "}
                            <time dateTime={d.expected}>
                              {new Date(d.expected).toLocaleDateString(
                                "en-US",
                                {
                                  month: "short",
                                  day: "numeric",
                                  year: "numeric",
                                  timeZone: "UTC",
                                },
                              )}
                            </time>
                          </small>
                        )}
                        {admin && (
                          <StageControl
                            id={d.id}
                            title={d.title}
                            stage={stage}
                          />
                        )}
                      </div>
                    ))
                  ) : (
                    <div className="vacant">No deals</div>
                  )}
                </section>
              );
            })}
        </div>
      </ActionFeedback>
    </>
  );
}
