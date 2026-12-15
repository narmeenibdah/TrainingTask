"use server";
import { randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { accounts, db, digest, directory, matches, type Result } from "./store";
import { current } from "./auth";
async function revoke() {
  const jar = await cookies();
  const token = jar.get("desk")?.value;
  if (token)
    db().prepare("DELETE FROM sessions WHERE token=?").run(digest(token));
  jar.delete("desk");
  return jar;
}
export async function login(form: FormData) {
  const id = String(form.get("account"));
  if (
    !Object.hasOwn(accounts, id) ||
    !matches(
      String(form.get("password")),
      process.env[accounts[id as keyof typeof accounts].key],
    )
  )
    redirect("/?failed=1");
  const jar = await revoke();
  const token = randomBytes(32).toString("hex");
  db().prepare("DELETE FROM sessions WHERE expires<=?").run(Date.now());
  db()
    .prepare("INSERT INTO sessions VALUES(?,?,?)")
    .run(digest(token), id, Date.now() + 3600000);
  jar.set("desk", token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure:
      process.env.NODE_ENV === "production" &&
      process.env.LOCAL_HTTP !== "true",
    maxAge: 3600,
  });
  redirect("/dashboard");
}
export async function logout() {
  await revoke();
  redirect("/");
}
export async function save(
  id: number | null,
  _prev: Result,
  data: FormData,
): Promise<Result> {
  const user = await current();
  let result: Result;
  try {
    result = directory(db(), user).save(id, data);
  } catch {
    console.error("Customer write failed");
    return { errors: { form: "Unable to save. Try again." } };
  }
  if (!result.id) return result;
  const path = "/dashboard/customers/" + result.id;
  revalidatePath("/dashboard", "layout");
  revalidatePath("/dashboard/customers");
  revalidatePath(path);
  redirect(path + "?saved=1");
}
export async function update(
  id: number,
  kind: string,
  _prev: Result,
  form: FormData,
): Promise<Result> {
  const user = await current();
  let result: Result;
  try {
    result = directory(db(), user).update(id, kind, form);
  } catch {
    console.error("Customer operation failed");
    return { errors: { form: "Unable to save. Try again." } };
  }
  if (result.id) revalidatePath("/dashboard", "layout");
  return result;
}
export async function saveCRM(
  kind: import("./crm").Kind | "stage",
  id: number | null,
  _prev: Result,
  data: FormData,
): Promise<Result> {
  const user = await current();
  let result: Result;
  try {
    result = directory(db(), user).write(kind, id, data);
  } catch {
    console.error("CRM save failed");
    return { errors: { form: "Unable to save. Try again." } };
  }
  if (!result.id)
    return {
      ...result,
      values: Object.fromEntries(
        Array.from(data)
          .filter(([k, v]) => !k.startsWith("$") && typeof v === "string")
          .map(([k, v]) => [k, String(v).slice(0, 2000)]),
      ),
    };
  revalidatePath("/dashboard", "layout");
  if (kind === "stage") return result;
  redirect("/dashboard/" + kind + "/" + result.id + "?saved=1");
}
