import { createHash, createHmac, randomBytes } from "node:crypto";
import { env } from "../config/env.js";
export const randomToken = () => randomBytes(32).toString("hex");
export const hashToken = (value: string) =>
  createHash("sha256").update(value).digest("hex");
export const csrfFor = (value: string) =>
  createHmac("sha256", env.SESSION_SECRET).update(value).digest("hex");
export const escapeRegex = (value: string) =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
