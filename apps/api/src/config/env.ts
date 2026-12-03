import { config } from "dotenv";
import { fileURLToPath } from "node:url";
// Workspace scripts execute in apps/api; always resolve the repository example's location.
config({
  path: fileURLToPath(new URL("../../../../.env", import.meta.url)),
  quiet: true,
});
import { z } from "zod";
export const env = z
  .object({
    NODE_ENV: z
      .enum(["development", "test", "production"])
      .default("development"),
    PORT: z.coerce.number().default(4000),
    MONGODB_URI: z
      .string()
      .default("mongodb://127.0.0.1:27017/workspaceos?replicaSet=rs0"),
    SESSION_SECRET: z.string().min(32),
    WEB_ORIGIN: z.string().default("http://localhost:3000"),
    DEMO_PASSWORD: z.string().min(12).default("WorkspaceDemo2026!"),
    PLATFORM_EMAIL: z.string().email().default("admin@example.invalid"),
    PLATFORM_PASSWORD: z.string().optional(),
    TRUST_PROXY: z.coerce.number().default(1),
  })
  .parse({
    ...process.env,
    WEB_ORIGIN: process.env.WEB_ORIGIN || (process.env.WEB_HOST ? `https://${process.env.WEB_HOST}` : undefined),
  });
