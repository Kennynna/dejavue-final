import { resolve } from "node:path";
import { assertRuntimeEnv } from "./secrets";

export function validateRuntimeConfig(env: Record<string, string | undefined>) {
  assertRuntimeEnv(env);
  const db = new URL(env.DATABASE_URL!);
  if (!["postgres:", "postgresql:"].includes(db.protocol)) {
    throw new Error("DATABASE_URL must use PostgreSQL");
  }
  const origin = new URL(env.FRONTEND_ORIGIN ?? "http://localhost:5173");
  if (!["http:", "https:"].includes(origin.protocol) ||
      origin.origin !== (env.FRONTEND_ORIGIN ?? "http://localhost:5173")) {
    throw new Error("FRONTEND_ORIGIN must be an HTTP(S) origin without a path");
  }
  const integer = (key: string, fallback: number, max: number) => {
    const value = Number(env[key] ?? fallback);
    if (!Number.isInteger(value) || value < 1 || value > max) throw new Error("Invalid " + key);
    return value;
  };
  return {
    ...env,
    PORT: integer("PORT", 4070, 65535),
    DB_POOL_MAX: integer("DB_POOL_MAX", 10, 100),
    // Trust only an explicitly configured hop count; never trust arbitrary forwarded headers.
    TRUST_PROXY_HOPS: env.TRUST_PROXY_HOPS === undefined || env.TRUST_PROXY_HOPS === "0"
      ? 0 : integer("TRUST_PROXY_HOPS", 0, 10),
    FRONTEND_ORIGIN: origin.origin,
    UPLOADS_DIR: resolve(env.UPLOADS_DIR ?? "uploads"),
  };
}
