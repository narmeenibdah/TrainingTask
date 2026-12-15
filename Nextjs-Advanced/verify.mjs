import { spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import { once } from "node:events";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { unlinkSync } from "node:fs";
const secret = () => randomBytes(16).toString("hex");
const env = {
  ...process.env,
  LOCAL_HTTP: "true",
  TENANTDESK_TEST_RUN: secret(),
  ADMIN_PASSWORD: secret(),
  VIEWER_PASSWORD: secret(),
  STUDIO_PASSWORD: secret(),
  REPORT_TOKEN: secret(),
};
const server = spawn(
  process.execPath,
  ["node_modules/next/dist/bin/next", "start", "-H", "127.0.0.1", "-p", "3116"],
  { env, stdio: ["ignore", "pipe", "inherit"], windowsHide: true },
);
const exit = once(server, "exit");
try {
  await new Promise((resolve, reject) => {
    const timer = setTimeout(
      () => reject(new Error("Server startup timed out")),
      30000,
    );
    server.stdout.on("data", (chunk) => {
      if (chunk.toString().includes("Ready")) {
        clearTimeout(timer);
        resolve();
      }
    });
    exit.then(() => {
      clearTimeout(timer);
      reject(new Error("Test server exited"));
    });
  });
  const smoke = spawn(process.execPath, ["smoke.mjs", "--isolated"], {
    env,
    stdio: "inherit",
    windowsHide: true,
  });
  const [code] = await once(smoke, "exit");
  process.exitCode = code ?? 1;
} finally {
  server.kill();
  await exit;
  const file = join(
    tmpdir(),
    "tenantdesk-" + env.TENANTDESK_TEST_RUN + ".sqlite",
  );
  try {
    unlinkSync(file);
  } catch (e) {
    if (e.code !== "ENOENT") throw e;
  }
}
