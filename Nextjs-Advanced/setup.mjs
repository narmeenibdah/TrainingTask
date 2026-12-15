import { readFileSync, writeFileSync } from "node:fs";
import { randomBytes } from "node:crypto";
writeFileSync(
  ".env.local",
  readFileSync(".env.example", "utf8").replace(
    /=$/gm,
    () => "=" + randomBytes(24).toString("hex"),
  ),
  { flag: "wx" },
);
