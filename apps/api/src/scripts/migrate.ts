import mongoose from "mongoose";
import { connectDatabase } from "../config/db.js";
import { allModels, Migration } from "../models/index.js";
import { seedGlobals } from "../services/seed.js";
export async function migrate() {
  for (const model of allModels) await model.createIndexes();
  await seedGlobals();
  await Migration.updateOne(
    { version: "001-initial" },
    { $setOnInsert: { version: "001-initial", appliedAt: new Date() } },
    { upsert: true },
  );
}
await connectDatabase();
await migrate();
console.log("Migration 001 applied: collections, indexes, roles and plans");
await mongoose.disconnect();
