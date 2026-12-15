import { accounts, db, matches } from "@/lib/store";
export async function GET(request: Request) {
  const headers = { "Cache-Control": "private, no-store" };
  const auth = request.headers.get("authorization");
  if (
    !auth?.startsWith("Bearer ") ||
    !matches(auth.slice(7), process.env.REPORT_TOKEN)
  )
    return Response.json(
      { error: "Unauthorized" },
      { status: 401, headers: { ...headers, "WWW-Authenticate": "Bearer" } },
    );
  try {
    const result = db()
      .prepare(
        "SELECT count(*) AS total,count(*) FILTER (WHERE status='Active') AS active FROM customers WHERE tenant=?",
      )
      .get(accounts.viewer.tenant);
    return Response.json(result, { headers });
  } catch {
    console.error("Summary query failed");
    return Response.json({ error: "Unavailable" }, { status: 500, headers });
  }
}
