export const stages = ["New", "Qualified", "Proposal", "Won", "Lost"] as const;
export type Stage = (typeof stages)[number];
export const sources = [
  "Referral",
  "Website",
  "Direct outreach",
  "Event",
  "Other",
] as const;
export const types = ["Follow-up", "Call", "Email", "Meeting"];
export const priorities = ["High", "Medium", "Low"];
export const modules = {
  companies: "company",
  pipeline: "deal",
  tasks: "task",
} as const;
export type Kind = keyof typeof modules;
export const money = (cents: number) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: cents % 100 ? 2 : 0,
  }).format(cents / 100);
export function dealView(
  d: { stage: Stage; won: string | null },
  view: string,
  day: string,
) {
  if (view === "open") return d.stage !== "Won" && d.stage !== "Lost";
  if (view === "won")
    return d.stage === "Won" && d.won?.slice(0, 7) === day.slice(0, 7);
  return true;
}
export function bucket(t: { due: string; done: number }, day: string) {
  return t.done
    ? "Completed"
    : t.due < day
      ? "Overdue"
      : t.due === day
        ? "Today"
        : "Upcoming";
}
