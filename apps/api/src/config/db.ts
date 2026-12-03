import mongoose from "mongoose";
import { env } from "./env.js";
export async function connectDatabase() {
  await mongoose.connect(env.MONGODB_URI, {
    maxPoolSize: 20,
    minPoolSize: 2,
    serverSelectionTimeoutMS: 10000,
    autoIndex: env.NODE_ENV !== "production",
  });
}
