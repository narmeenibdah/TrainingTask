import { chromium } from "playwright";
import assert from "node:assert/strict";
process.loadEnvFile(".env.local");
const origin = process.argv.includes("--dev")
  ? "http://localhost:3000"
  : process.argv.includes("--isolated")
    ? "http://127.0.0.1:3116"
    : "http://localhost:3104";
const browser = await chromium.launch({ channel: "msedge" });
try {
  const p = await browser.newPage({ baseURL: origin });
  p.setDefaultTimeout(20000);
  p.on("pageerror", (e) => console.error(e.name));
  p.on("response", (r) => {
    if (r.status() >= 500) console.error(r.status(), new URL(r.url()).pathname);
  });
  await p.goto("/dashboard");
  const visible = (text) =>
    p.getByText(text, { exact: true }).first().waitFor();
  await p.locator("h1:text('Sign in')").waitFor();
  const login = async (account, key) => {
    await p.selectOption("[name=account]", account);
    await p.fill("[name=password]", process.env[key]);
    await p.click("button:text('Sign in')");
    await visible("Due tasks");
  };
  const logout = async () => {
    await p.click("button:text('Sign out')");
    await p.waitForURL(origin + "/");
  };
  await login("admin", "ADMIN_PASSWORD");
  const cookie = (await p.context().cookies()).find((c) => c.name === "desk");
  assert.ok(cookie.httpOnly && cookie.sameSite === "Lax");

  await p.getByRole("link", { name: "Customers", exact: true }).click();
  await p.fill("[name=q]", "Maya");
  await p.selectOption("[name=status]", "Active");
  await p.click("button:text('Search')");
  await p.waitForURL(/q=Maya&status=Active/);
  await p.reload();
  await p.locator(".row").filter({ hasText: "Maya Chen" }).waitFor();
  assert.equal(await p.locator(".row").count(), 1);
  await p.locator(".row a").first().click();
  await visible("← Customers");
  await p.goto("/dashboard/customers/nope");
  await visible("Customer unavailable");
  await p.goto("/dashboard/customers?q=zzz");
  await visible(
    "No customers match. Try a different name or clear the filters.",
  );
  await visible("Clear filters");
  const api = "/api/customer-summary";
  assert.equal((await p.request.get(api)).status(), 401);
  assert.equal(
    (
      await p.request.get(api, { headers: { Authorization: "Bearer invalid" } })
    ).status(),
    401,
  );
  const summary = async () => {
    const res = await p.request.get(api + "?tenant=Orbit", {
      headers: { Authorization: "Bearer " + process.env.REPORT_TOKEN },
    });
    assert.equal(res.status(), 200);
    assert.equal(res.headers()["cache-control"], "private, no-store");
    return res.json();
  };
  const before = await summary();
  assert.deepEqual(Object.keys(before).sort(), ["active", "total"]);

  const go = (path) => p.goto("/dashboard" + path);
  const field = (key, v) => p.fill("[name=" + key + "]", v);
  const pick = (key, v) => p.selectOption("[name=" + key + "]", v);
  const click = (text) =>
    p.getByRole("button", { name: text, exact: true }).first().click();
  const metrics = async () => {
    await go("");
    await visible("Due tasks");
    return p.locator(".stats strong").allTextContents();
  };
  const baseline = await metrics();
  await go("/companies/new");
  await click("Save company");
  await p.locator("[role=alert]").first().waitFor();
  await field("name", "Juniper Labs");
  await field("industry", "Design");
  await field("city", "Ramallah");
  await click("Save company");
  await visible("Changes saved.").catch(async (err) => {
    console.log(
      new URL(p.url()).pathname,
      await p.locator("[role=alert]").allTextContents(),
    );
    throw err;
  });
  const id = () => new URL(p.url()).pathname.split("/").pop();
  const company = id();
  console.log("Created company", company);
  await p.click("text=New customer");
  assert.equal(await p.inputValue("[name=company]"), company);
  await click("Save customer");
  await visible("Enter a valid email address.");
  assert.deepEqual(await summary(), before);
  await field("name", "Rana Adel");
  await field("email", "rana." + Date.now() + "@example.com");
  await pick("status", "Lead");
  assert.equal(await p.inputValue("[name=company]"), company);
  await pick("source", "Referral");
  await field("job", "Director");
  await click("Save customer");
  await visible("Customer saved.");
  const customer = id();
  assert.equal((await summary()).total, before.total + 1);
  await go("/companies/" + company);
  await p.click("a[href='/dashboard/customers/" + customer + "']");
  await visible("Rana Adel");
  await p.fill("textarea", "Discuss onboarding");
  await click("Add note");
  await p.locator("article").first().waitFor();
  await p.click("text=New deal");
  await field("title", "Service renewal");
  await field("amount", "12500");
  await field(
    "expected",
    new Date(Date.now() + 86400000).toISOString().slice(0, 10),
  );
  await pick("stage", "Proposal");
  await click("Save deal");
  await visible("Changes saved.").catch(async (err) => {
    console.log(
      new URL(p.url()).pathname,
      await p.locator("[role=alert]").allTextContents(),
    );
    throw err;
  });
  const deal = id();
  console.log("Created deal", deal);
  await p.click("text=New task");
  await field("title", "Confirm launch");
  await field(
    "due",
    new Date(Date.now() - 86400000).toISOString().slice(0, 10),
  );
  await pick("priority", "High");
  await click("Save task");
  await visible("Changes saved.").catch(async (err) => {
    console.log(
      new URL(p.url()).pathname,
      await p.locator("[role=alert]").allTextContents(),
    );
    throw err;
  });
  const task = id();
  const scheduled = await metrics();
  const dollars = (v) => Number(v.replace(/[$,]/g, ""));
  assert.equal(dollars(scheduled[0]), dollars(baseline[0]) + 12500);
  assert.equal(Number(scheduled[2]), Number(baseline[2]) + 1);
  await p
    .locator("a.closing[href='/dashboard/pipeline/" + deal + "']")
    .waitFor();
  await p.click(".stats a:last-child");
  const row = p
    .locator(".task")
    .filter({ has: p.locator("a[href='/dashboard/tasks/" + task + "']") });
  await row.getByRole("button", { name: "Reschedule" }).click();
  await row.locator("[name=due]").fill(new Date().toISOString().slice(0, 10));
  await click("Save date");
  await p.locator(".notice").filter({ hasText: "rescheduled for" }).waitFor();
  await row.waitFor({ state: "detached" });
  assert.equal((await metrics())[2], baseline[2]);
  await go("/tasks");
  await row.waitFor();
  await p
    .locator(".task")
    .filter({ has: p.locator("a[href='/dashboard/tasks/" + task + "']") })
    .getByRole("button", { name: "Complete" })
    .click();
  await p
    .locator("a[href='/dashboard/tasks/" + task + "']")
    .waitFor({ state: "detached" });
  await visible("Confirm launch completed.");
  await go("/pipeline");
  const card = p
    .locator(".card")
    .filter({ has: p.locator("a[href='/dashboard/pipeline/" + deal + "']") });
  const amounts = () =>
    p
      .locator(".lane>p")
      .evaluateAll((nodes) =>
        nodes.map((n) => Number(n.textContent.replace(/[$,]/g, ""))),
      );
  const prior = await amounts();
  assert.ok(await card.locator("button").isDisabled());
  await card.locator("select").focus();
  await p.keyboard.press("ArrowDown");
  await p.keyboard.press("Tab");
  await p.keyboard.press("Enter");
  await p
    .locator(".lane")
    .filter({ hasText: "Won" })
    .locator("a[href='/dashboard/pipeline/" + deal + "']")
    .waitFor();
  await visible("Service renewal moved to Won.");
  const after = await amounts();
  assert.equal(after[2], prior[2] - 12500);
  assert.equal(after[3], prior[3] + 12500);
  console.log("Board totals", prior, after);
  assert.deepEqual(await metrics(), [
    baseline[0],
    String(Number(baseline[1]) + 1),
    baseline[2],
  ]);
  await go("/customers/" + customer);
  await visible("Juniper Labs");
  await visible("Service renewal");
  await p.getByText(/Completed ·/).waitFor();
  await p.getByText(/Won ·/).waitFor();
  await go("/companies/" + company);
  await visible("Service renewal");
  await go("/activity");
  for (const label of [
    "Created company",
    "Created deal",
    "Created task",
    "Rescheduled task",
    "Completed task",
    "Changed stage",
  ])
    await p
      .locator(".event strong")
      .filter({ hasText: label })
      .first()
      .waitFor();
  assert.ok(
    !(await p.locator("main").innerText()).includes("Discuss onboarding"),
  );
  console.log("CRM workflow passed", { company, customer, deal, task });
  await logout();
  await login("viewer", "VIEWER_PASSWORD");
  for (const page of ["/pipeline", "/tasks", "/companies/" + company]) {
    await go(page);
    await p.waitForSelector("main h1");
    assert.equal(
      await p.locator(".stage,.taskActions,a[href*='/customers/new']").count(),
      0,
    );
  }
  for (const path of [
    "/companies/" + company,
    "/pipeline/" + deal,
    "/tasks/" + task,
    "/customers/" + customer,
  ]) {
    await go(path);
    await p.waitForSelector("main h1");
    assert.equal(await p.locator("main form").count(), 0);
  }
  await logout();
  await login("studio", "STUDIO_PASSWORD");
  for (const path of [
    "/companies/" + company,
    "/pipeline/" + deal,
    "/tasks/" + task,
  ]) {
    await go(path);
    await visible("Record unavailable");
  }
  await go("/customers/" + customer);
  await visible("Customer unavailable");
  await logout();
  console.log("Viewer, isolation and reporting checks passed");
} finally {
  await browser.close();
}
