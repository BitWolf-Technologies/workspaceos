import mongoose from "mongoose";
import { connectDatabase } from "../config/db.js";
import { allModels, Sandbox } from "../models/index.js";
await connectDatabase();
let removed = 0;
for await (const sandbox of Sandbox.find({
  expiresAt: { $lt: new Date() },
}).cursor()) {
  await mongoose.connection.transaction(async (session) => {
    for (const model of allModels)
      if (model.schema.path("sandboxId"))
        await model.deleteMany({ sandboxId: sandbox._id }, { session });
    await Sandbox.deleteOne({ _id: sandbox._id }, { session });
  });
  removed++;
}
console.log(`Removed ${removed} expired sandboxes`);
await mongoose.disconnect();
