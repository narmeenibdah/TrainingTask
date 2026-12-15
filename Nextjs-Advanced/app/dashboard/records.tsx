import Link from "next/link";
import type { Task, Deal } from "@/lib/store";
import { money, priorities } from "@/lib/crm";
import { Due, base } from "./shared";
import Reschedule from "./reschedule";
import Operation from "./operation";
export function DealLinks({ deals }: { deals: Deal[] }) {
  return deals.length ? (
    deals.map((d) => (
      <Link className="task" key={d.id} href={"/dashboard/pipeline/" + d.id}>
        <strong>{d.title}</strong>
        <span>
          {d.stage} · {money(d.cents)}
        </span>
      </Link>
    ))
  ) : (
    <p>No linked deals.</p>
  );
}
export function TaskList({
  tasks,
  admin,
  view,
}: {
  tasks: Task[];
  admin: boolean;
  view?: string;
}) {
  return tasks.length ? (
    [...tasks]
      .sort(
        (a, b) =>
          a.done - b.done ||
          priorities.indexOf(a.priority) - priorities.indexOf(b.priority) ||
          a.due.localeCompare(b.due),
      )
      .map((t) => (
        <div key={t.id} className="task" role="group" aria-label={t.title}>
          <div>
            <Link href={"/dashboard/tasks/" + t.id}>{t.title}</Link>
            <small>
              {t.type} · <Link href={base + "/" + t.customer}>{t.name}</Link>
              {t.deal && (
                <>
                  {" "}
                  ·{" "}
                  <Link href={"/dashboard/pipeline/" + t.deal}>
                    {t.dealTitle ?? "Deal"}
                  </Link>
                </>
              )}
            </small>
          </div>
          <em className={t.priority}>{t.priority}</em>
          {t.done ? <small>Completed · {t.due}</small> : <Due date={t.due} />}
          {admin && !t.done && (
            <div className="taskActions">
              <Operation
                title={t.title}
                kind="complete"
                task={t.id}
                id={t.customer}
              />
              {view && (
                <Reschedule
                  title={t.title}
                  task={t.id}
                  id={t.customer}
                  due={t.due}
                />
              )}
            </div>
          )}
        </div>
      ))
  ) : (
    <p className="empty">
      {view === "today"
        ? "Nothing due today."
        : view === "upcoming"
          ? "No upcoming tasks."
          : view === "overdue"
            ? "You’re caught up."
            : view === "completed"
              ? "No completed tasks yet."
              : "No tasks in this view."}{" "}
      {view === "today" || view === "overdue" ? (
        <Link href="/dashboard/tasks?view=upcoming">Check upcoming tasks</Link>
      ) : view === "upcoming" && admin ? (
        <Link href="/dashboard/tasks/new">Schedule a task</Link>
      ) : (
        <Link href="/dashboard/tasks">See today’s tasks</Link>
      )}
    </p>
  );
}
