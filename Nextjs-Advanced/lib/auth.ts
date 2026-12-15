import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { accounts, db, digest } from "./store";
export async function current() {
  const token = (await cookies()).get("desk")?.value;
  if (!token) redirect("/");
  const account = db()
    .prepare("SELECT account FROM sessions WHERE token=? AND expires>?")
    .get(digest(token), Date.now())?.account;
  if (typeof account !== "string" || !Object.hasOwn(accounts, account))
    redirect("/");
  return accounts[account as keyof typeof accounts];
}
