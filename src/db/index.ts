import path from "node:path";
import * as schema from "./schema";

/**
 * Database access.
 *
 * - With DATABASE_URL set, connects to Postgres (production, Docker).
 * - Without it, runs an embedded Postgres (PGlite, WASM) stored in ./.pglite so the
 *   app works with zero setup: `npm install && npm run dev`.
 *
 * Migrations in ./drizzle run automatically on first use.
 */

const MIGRATIONS = path.join(process.cwd(), "drizzle");

async function connect() {
  if (process.env.DATABASE_URL) {
    const { drizzle } = await import("drizzle-orm/postgres-js");
    const { migrate } = await import("drizzle-orm/postgres-js/migrator");
    const postgres = (await import("postgres")).default;
    const client = postgres(process.env.DATABASE_URL, { max: 10 });
    const db = drizzle(client, { schema });
    await migrate(db, { migrationsFolder: MIGRATIONS });
    return db;
  }
  return createPgliteDb(process.env.PGLITE_DIR ?? path.join(process.cwd(), ".pglite"));
}

/** Also used by the test suite with an in-memory database (dataDir undefined). */
export async function createPgliteDb(dataDir?: string) {
  const { PGlite } = await import("@electric-sql/pglite");
  const { drizzle } = await import("drizzle-orm/pglite");
  const { migrate } = await import("drizzle-orm/pglite/migrator");
  const client = new PGlite(dataDir);
  const db = drizzle(client, { schema });
  await migrate(db, { migrationsFolder: MIGRATIONS });
  return db;
}

// Both drivers expose the same query API; type everything against one of them.
export type DB = Awaited<ReturnType<typeof createPgliteDb>>;

// Reuse one connection across hot reloads in dev.
const globalForDb = globalThis as unknown as { __gatherDb?: Promise<DB> };

export function getDb(): Promise<DB> {
  globalForDb.__gatherDb ??= connect() as Promise<DB>;
  return globalForDb.__gatherDb;
}
