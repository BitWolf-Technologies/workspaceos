import mongoose from "mongoose";
import { connectDatabase } from "../config/db.js";
import { allModels } from "../models/index.js";
import { seedGlobals, provisionDemo } from "../services/seed.js";
await connectDatabase();
for (const model of allModels) await model.createIndexes();
await seedGlobals();
const result = await provisionDemo();
console.log(
  "Fictional seed created. Sandbox:",
  String(result.sandboxId),
  "Use Try Live Demo for a private visitor session.",
);
await mongoose.disconnect();
