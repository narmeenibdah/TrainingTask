import { login } from "@/lib/actions";
import { Layers } from "lucide-react";
export const metadata = { title: "Sign in" };
export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ failed?: string }>;
}) {
  return (
    <main>
      <section className="panel">
        <strong>
          <Layers /> TenantDesk
        </strong>
        <h1>Sign in</h1>
        <form action={login}>
          <label>
            Demo account
            <select name="account">
              <option value="admin">Northstar · Admin</option>
              <option value="viewer">Northstar · Viewer</option>
              <option value="studio">Orbit · Admin</option>
            </select>
          </label>
          <label>
            Password
            <input
              type="password"
              name="password"
              autoComplete="current-password"
              required
            />
          </label>
          {(await searchParams).failed && (
            <p role="alert">Check your account and password.</p>
          )}
          <button>Sign in</button>
        </form>
      </section>
    </main>
  );
}
