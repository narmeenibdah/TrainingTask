import { Layers, LogOut, Building2 } from "lucide-react";
import { current } from "@/lib/auth";
import { logout } from "@/lib/actions";
import Nav from "./nav";
export default async function Shell({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await current();
  return (
    <div className="shell">
      <aside>
        <strong className="brand">
          <Layers />
          TenantDesk
        </strong>
        <small>Workspace</small>
        <Nav />
      </aside>
      <div className="workspace">
        <header>
          <Building2 />
          <strong>{user.tenant}</strong>
          <span className="role">{user.role}</span>
          <form action={logout}>
            <button className="plain">
              <LogOut />
              Sign out
            </button>
          </form>
        </header>
        <main>{children}</main>
      </div>
    </div>
  );
}
