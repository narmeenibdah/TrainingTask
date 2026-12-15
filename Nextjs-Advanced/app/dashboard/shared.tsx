import Link from "next/link";
import {
  Plus,
  Building2,
  BriefcaseBusiness,
  ListChecks,
  UserPlus,
  PenLine,
  RefreshCw,
  StickyNote,
  CalendarPlus,
  CheckCheck,
} from "lucide-react";
import { actions, today, type EventRow } from "@/lib/store";
export const base = "/dashboard/customers";
export function Add() {
  return (
    <Link className="btn" href={base + "/new"}>
      <Plus />
      New customer
    </Link>
  );
}
export function Avatar({ name }: { name: string }) {
  return (
    <span aria-hidden className="avatar">
      {name
        .split(/\s+/)
        .slice(0, 2)
        .map((s) => s[0])}
    </span>
  );
}
export function Due({ date }: { date: string }) {
  const day = today();
  return (
    <time
      dateTime={date}
      className={date < day ? "late" : date === day ? "now" : ""}
    >
      {date === day
        ? "Today"
        : (date < day ? "Overdue · " : "") +
          new Date(date).toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
            year: date.slice(0, 4) !== day.slice(0, 4) ? "numeric" : undefined,
            timeZone: "UTC",
          })}
    </time>
  );
}
export function Stamp({ stamp }: { stamp: string }) {
  return (
    <time dateTime={stamp}>
      {new Date(stamp).toLocaleString("en-GB", {
        month: "short",
        day: "numeric",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        timeZone: "UTC",
      })}{" "}
      UTC
    </time>
  );
}
export function Feed({ events }: { events: EventRow[] }) {
  return events.length ? (
    events.map((e) => {
      const Icon =
        e.kind === "companies"
          ? Building2
          : e.kind === "pipeline"
            ? BriefcaseBusiness
            : e.kind === "tasks"
              ? ListChecks
              : ([
                  UserPlus,
                  PenLine,
                  RefreshCw,
                  StickyNote,
                  CalendarPlus,
                  CheckCheck,
                ][actions.indexOf(e.action)] ?? PenLine);
      return (
        <div className="event" key={e.id}>
          <i className={e.kind ?? "contact"}>
            <Icon />
          </i>
          <div>
            <strong>{e.action}</strong> ·{" "}
            <Link
              href={
                e.kind
                  ? "/dashboard/" + e.kind + "/" + e.entity
                  : base + "/" + e.customer
              }
            >
              {e.name}
            </Link>
            <small>{e.actor}</small>
          </div>
          <Stamp stamp={e.stamp} />
        </div>
      );
    })
  ) : (
    <p className="empty">No activity to show yet.</p>
  );
}
