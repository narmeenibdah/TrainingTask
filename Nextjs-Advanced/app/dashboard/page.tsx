import { workspace } from "@/lib/data";
import { today } from "@/lib/store";
import { stages, money, bucket, dealView, priorities } from "@/lib/crm";
import Link from "next/link";
import {
  Wallet,
  Trophy,
  CalendarClock,
  ArrowUpRight,
  ArrowRight,
  Plus,
} from "lucide-react";
import { Feed } from "./shared";
import { ActionFeedback } from "./feedback";
import { TaskList } from "./records";
export const metadata = { title: "Overview" };
export default async function Overview() {
  const { admin, store } = await workspace(),
    day = today(),
    deals = store.deals(),
    tasks = store.tasks();
  const queue = tasks
    .filter((t) => !t.done && t.due <= day)
    .sort(
      (a, b) =>
        priorities.indexOf(a.priority) - priorities.indexOf(b.priority) ||
        a.due.localeCompare(b.due),
    );
  const closing = deals
    .filter((d) => d.expected && dealView(d, "open", day))
    .sort((a, b) => a.expected.localeCompare(b.expected))
    .slice(0, 5);
  const metrics = [
    money(
      deals
        .filter((d) => dealView(d, "open", day))
        .reduce((n, d) => n + d.cents, 0),
    ),
    deals.filter((d) => dealView(d, "won", day)).length,
    tasks.filter((t) => bucket(t, day) === "Overdue").length,
  ];
  return (
    <>
      <div className="bar">
        <div>
          <h1>Overview</h1>
          <small>
            {new Date(day).toLocaleDateString("en-US", {
              dateStyle: "full",
              timeZone: "UTC",
            })}{" "}
            · UTC
          </small>
        </div>
        {admin && (
          <Link className="btn" href="/dashboard/pipeline/new">
            <Plus />
            New deal
          </Link>
        )}
      </div>
      <div className="stats">
        {["Open deal value", "Deals won this month", "Overdue tasks"].map(
          (label, i) => {
            const Icon = [Wallet, Trophy, CalendarClock][i];
            return (
              <Link
                key={label}
                href={
                  "/dashboard/" +
                  [
                    "pipeline?view=open",
                    "pipeline?view=won",
                    "tasks?view=overdue",
                  ][i]
                }
              >
                <i>
                  <Icon />
                </i>
                <ArrowUpRight />
                <strong>{metrics[i]}</strong>
                {label}
              </Link>
            );
          },
        )}
      </div>
      <div className="workGrid">
        <section>
          <div className="bar">
            <h2>Due tasks</h2>
            <Link href="/dashboard/tasks">
              Tasks <ArrowRight />
            </Link>
          </div>
          <small>Today and overdue · highest priority first</small>
          <ActionFeedback>
            <TaskList admin={admin} tasks={queue.slice(0, 5)} />
          </ActionFeedback>
        </section>
        <section>
          <div className="bar">
            <h2>Closing soon</h2>
            <Link href="/dashboard/pipeline?view=open">
              Open deals <ArrowRight />
            </Link>
          </div>
          <small>Open deals by expected close · UTC</small>
          {closing.length ? (
            closing.map((d) => (
              <Link
                key={d.id}
                className="closing"
                href={"/dashboard/pipeline/" + d.id}
              >
                <div>
                  {d.title}
                  <small>{d.name}</small>
                </div>
                <div>
                  {money(d.cents)}
                  <small>
                    {d.expected < day ? "Past due · " : ""}
                    <time dateTime={d.expected}>
                      {new Date(d.expected).toLocaleDateString("en-US", {
                        timeZone: "UTC",
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })}
                    </time>
                  </small>
                </div>
              </Link>
            ))
          ) : (
            <p className="empty">
              No open deals with a close date.{" "}
              <Link href="/dashboard/pipeline">View pipeline</Link>
            </p>
          )}
        </section>
        <section>
          <div className="bar">
            <h2>Pipeline breakdown</h2>
            <Link href="/dashboard/pipeline">
              Board <ArrowRight />
            </Link>
          </div>
          {stages.map((stage) => {
            const rows = deals.filter((d) => d.stage === stage);
            return (
              <div key={stage} className="breakdown">
                <span>{stage}</span>
                <div>
                  <b
                    style={{
                      width: (100 * rows.length) / (deals.length || 1) + "%",
                    }}
                  />
                </div>
                <strong>{rows.length}</strong>
                <span>{money(rows.reduce((n, d) => n + d.cents, 0))}</span>
              </div>
            );
          })}
        </section>
        <section className="recent">
          <div className="bar">
            <h2>Recent activity</h2>
            <Link href="/dashboard/activity">
              View all <ArrowRight />
            </Link>
          </div>
          <Feed events={store.events().slice(0, 3)} />
        </section>
      </div>
    </>
  );
}
