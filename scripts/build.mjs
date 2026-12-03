import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";

const apiEnvironment = (process.argv[2] || process.env.NEXT_PUBLIC_API_ENV || "production").trim().toLowerCase();
if (apiEnvironment !== "uat" && apiEnvironment !== "production") {
  throw new Error(`Unsupported API environment "${apiEnvironment}". Use "uat" or "production".`);
}

const require = createRequire(import.meta.url);
const nextCli = require.resolve("next/dist/bin/next");
const result = spawnSync(process.execPath, [nextCli, "build"], {
  env: { ...process.env, NEXT_PUBLIC_API_ENV: apiEnvironment },
  stdio: "inherit",
});

if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
