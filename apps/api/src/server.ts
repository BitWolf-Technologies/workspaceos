import { connectDatabase } from "./config/db.js";
import { env } from "./config/env.js";
import { createApp, logger } from "./app.js";
await connectDatabase();
const server = createApp().listen(env.PORT, "0.0.0.0", () =>
  logger.info({ port: env.PORT }, "WorkspaceOS API listening"),
);
for (const signal of ["SIGINT", "SIGTERM"])
  process.on(signal, () => {
    server.close(async () => {
      const mongoose = await import("mongoose");
      await mongoose.default.disconnect();
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 10000).unref();
  });
