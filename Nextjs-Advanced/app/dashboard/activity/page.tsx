import Link from "next/link";
import { workspace, type Params } from "@/lib/data";
import { actions, today } from "@/lib/store";
import { Feed } from "../shared";
export const metadata = { title: "Activity" };
export default async function Activity({
  searchParams,
}: {
  searchParams: Promise<Params>;
}) {
  const { store } = await workspace(),
    { action } = await searchParams,
    filter =
      typeof action === "string" && actions.includes(action) ? action : "";
  const groups = new Map<string, ReturnType<typeof store.events>>();
  for (const e of store.events(null, filter)) {
    const day = e.stamp.slice(0, 10);
    if (!groups.has(day)) groups.set(day, []);
    groups.get(day)!.push(e);
  }
  return (
    <>
      <div className="bar">
        <h1>Activity</h1>
        <form className="inline activityFilter" key={filter}>
          <select aria-label="Action type" name="action" defaultValue={filter}>
            <option value="">All actions</option>
            {actions.map((a) => (
              <option key={a}>{a}</option>
            ))}
          </select>
          <button>Filter</button>
        </form>
      </div>
      <section>
        {groups.size ? (
          [...groups].map(([day, events]) => (
            <div key={day} className="day">
              <h2>
                {day === today() ? "Today · " : ""}
                {new Date(day).toLocaleDateString("en-US", {
                  dateStyle: "long",
                  timeZone: "UTC",
                })}
              </h2>
              <Feed events={events} />
            </div>
          ))
        ) : (
          <p className="empty">
            No matching activity.{" "}
            <Link href="/dashboard/activity">Show all events</Link>
          </p>
        )}
      </section>
    </>
  );
}
