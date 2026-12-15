import assert from "node:assert/strict";
import { chromium } from "playwright";
process.loadEnvFile(".env.local");
const b = await chromium.launch({ channel: "msedge" });
try {
  const p = await b.newPage({
    baseURL: "http://localhost:3104",
    viewport: { width: 1440, height: 950 },
  });
  p.on("console", (m) => {
    if (m.type() === "error") console.log(m.text().slice(0, 150));
  });
  const login = async (account = "admin", key = "ADMIN_PASSWORD") => {
    await p.goto("/");
    await p.selectOption("[name=account]", account);
    await p.fill("[name=password]", process.env[key]);
    await p.click("button:text('Sign in')");
    await p.waitForURL("**/dashboard");
  };
  await p.goto("/");
  await p.screenshot({ path: "views/after-sign-in.png" });
  await login();
  const response = await p.request.get("/dashboard/pipeline");
  console.log(
    "Route loading boundary in server output:",
    (await response.text()).includes("Loading workspace"),
  );
  await p.goto("/dashboard/pipeline?view=won");
  await p.waitForSelector(".lane");
  console.log("Won lanes", await p.locator(".lane").count());
  await p.goto("/dashboard/tasks?view=upcoming");
  await p.waitForSelector("main section h2");
  if (await p.locator(".empty").count())
    console.log("Empty view", await p.locator(".empty").first().textContent());
  await p.goto("/dashboard");
  await p.keyboard.press("Tab");
  await p.locator("nav a").first().focus();
  await p.keyboard.press("Tab");
  console.log(
    "Keyboard",
    await p.evaluate(() => [
      document.activeElement.textContent,
      getComputedStyle(document.activeElement).outline,
    ]),
  );
  await p.keyboard.press("Enter");
  await p.waitForURL("**/dashboard/customers");

  for (const [route, path] of Object.entries({
    overview: "",
    companies: "/companies",
    pipeline: "/pipeline",
    won: "/pipeline?view=won",
    tasks: "/tasks",
    overdue: "/tasks?view=overdue",
    empty: "/tasks?view=upcoming",
    newdeal: "/pipeline/new",
    customers: "/customers",
    activity: "/activity",
    profile: "/customers/" + (process.argv[2] ?? "1"),
    create: "/customers/new",
  })) {
    await p.goto("/dashboard" + path);
    await p.waitForSelector("main section");
    for (const width of [1440, 390, 320, 1024]) {
      await p.setViewportSize({ width, height: 900 });
      await p.waitForTimeout(120);
      const extra = await p.evaluate(
        () => document.documentElement.scrollWidth - innerWidth,
      );
      assert.equal(extra, 0, route + " page overflow at " + width);
      if (
        [
          "overview",
          "customers",
          "companies",
          "pipeline",
          "tasks",
          "activity",
        ].includes(route)
      ) {
        const focused = p
          .locator("main a,main select,main button,main input")
          .first();
        await focused.focus();
        assert.ok(
          await focused.evaluate(
            (e) => parseFloat(getComputedStyle(e).outlineWidth) >= 2,
          ),
        );
        await focused.blur();
        if (route === "activity") {
          const [select, button] = await p
            .locator(".activityFilter>*")
            .evaluateAll((nodes) =>
              nodes.map((n) => ({ y: n.offsetTop, h: n.offsetHeight })),
            );
          assert.equal(select.h, button.h);
          assert.ok(width > 780 ? select.y === button.y : select.y < button.y);
        }
      }
      await p.evaluate(() => window.scrollTo(0, 0));
      if (width === 1440 || width === 390)
        await p.screenshot({
          path:
            "views/after-" + route + (width === 390 ? "-mobile" : "") + ".png",
          fullPage: true,
        });
    }
  }
  console.log("Desktop and mobile layout checks passed.");
} finally {
  await b.close();
}
