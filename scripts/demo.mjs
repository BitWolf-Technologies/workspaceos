import { MongoMemoryReplSet } from "mongodb-memory-server";
import { mkdir, writeFile, open } from "node:fs/promises";
import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
await mkdir(path.join(root, ".demo"), { recursive: true });
const replica = await MongoMemoryReplSet.create({
  replSet: { count: 1 },
  binary: { version: "7.0.24" },
  instanceOpts: [{ port: 27028 }],
});
const uri = replica.getUri("workspaceos");
await writeFile(path.join(root, ".demo/mongo-uri"), uri);
const env = {
  ...process.env,
  MONGODB_URI: uri,
  SESSION_SECRET:
    process.env.SESSION_SECRET ||
    "local-demo-only-secret-at-least-thirty-two-characters",
  WEB_ORIGIN: "http://localhost:3000",
  PORT: "4000",
};
const migration = spawn(
  process.execPath,
  ["--import", "tsx", "apps/api/src/scripts/migrate.ts"],
  { cwd: root, env, stdio: "inherit" },
);
await new Promise((resolve, reject) =>
  migration.on("exit", (code) =>
    code === 0 ? resolve() : reject(new Error("Migration failed")),
  ),
);
const apiLog = await open(path.join(root, ".demo/api.log"), "a");
const api = spawn(
  process.execPath,
  ["--import", "tsx", "apps/api/src/server.ts"],
  { cwd: root, env, stdio: ["ignore", apiLog.fd, apiLog.fd] },
);
const production = process.argv.includes("--production");
const web = spawn(
  process.execPath,
  [
    "node_modules/next/dist/bin/next",
    production ? "start" : "dev",
    "apps/web",
    "--hostname",
    "127.0.0.1",
    "--port",
    "3000",
  ],
  { cwd: root, env, stdio: "inherit" },
);
await writeFile(
  path.join(root, ".demo/pids.json"),
  JSON.stringify({ runner: process.pid, api: api.pid, web: web.pid }),
);
console.log(
  "WorkspaceOS demo: http://localhost:3000 — MongoDB replica set on 27028. Demo data is ephemeral.",
);
for (const signal of ["SIGINT", "SIGTERM"])
  process.on(signal, async () => {
    api.kill();
    web.kill();
    await replica.stop();
    process.exit(0);
  });
await new Promise((resolve) => web.on("exit", resolve));
api.kill();
await replica.stop();
