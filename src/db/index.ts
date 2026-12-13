import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "./schema";

type Database = ReturnType<typeof drizzle<typeof schema>>;

let instance: Database | null = null;

function connect(): Database {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error(
      "DATABASE_URL is not set. Copy .env.example to .env and add a Postgres connection string.",
    );
  }
  return drizzle(neon(connectionString), { schema });
}

/**
 * Lazily-initialized Drizzle client. The connection is created on first use,
 * not at import time, so `next build` works without a database configured.
 */
export const db = new Proxy({} as Database, {
  get(_target, prop, receiver) {
    if (!instance) instance = connect();
    const value = Reflect.get(instance, prop, receiver) as unknown;
    return typeof value === "function" ? value.bind(instance) : value;
  },
});

export { schema };
