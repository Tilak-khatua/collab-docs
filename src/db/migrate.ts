import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import { migrate } from "drizzle-orm/neon-http/migrator";

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set.");

  const sql = neon(url);
  const db = drizzle(sql);

  console.log("DB  applying migrations…");
  await migrate(db, { migrationsFolder: "./drizzle" });
  console.log("DB  ✓ migrations applied");
}

main().catch((err: unknown) => {
  console.error("DB  migration failed:", err instanceof Error ? err.message : err);
  process.exit(1);
});
