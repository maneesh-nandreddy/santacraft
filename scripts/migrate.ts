/* Applies supabase/migrations/*.sql in order. Usage: npm run db:migrate (needs DATABASE_URL). */
import "dotenv/config";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import postgres from "postgres";

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_URL is not set (Supabase → Project Settings → Database → Connection string).");
  process.exit(1);
}
const sql = postgres(url, { max: 1, onnotice: () => {} });
const dir = join(process.cwd(), "supabase", "migrations");

async function main() {
  await sql`create table if not exists public._migrations (name text primary key, applied_at timestamptz default now())`;
  await sql`alter table public._migrations enable row level security`; // never expose via the API
  const done = new Set((await sql`select name from public._migrations`).map((r) => r.name as string));
  for (const f of readdirSync(dir).filter((f) => f.endsWith(".sql")).sort()) {
    if (done.has(f)) { console.log("skip ", f); continue; }
    console.log("apply", f);
    await sql.begin(async (tx) => {
      await tx.unsafe(readFileSync(join(dir, f), "utf8"));
      await tx`insert into public._migrations (name) values (${f})`;
    });
  }
  console.log("Migrations up to date.");
  await sql.end();
}
main().catch((e) => { console.error(e); process.exit(1); });
