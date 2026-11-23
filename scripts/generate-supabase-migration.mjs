import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const migrationsDir = resolve("supabase/migrations");
const journalPath = resolve(migrationsDir, "meta/_journal.json");
const before = new Set(readdirSync(migrationsDir).filter(file => file.endsWith(".sql")));
const requestedName = process.argv[2] ?? "schema_update";
const slug = requestedName.toLowerCase().replace(/[^a-z0-9_]+/g, "_").replace(/^_+|_+$/g, "") || "schema_update";

execFileSync("corepack", ["pnpm", "exec", "drizzle-kit", "generate", `--name=${slug}`], {
  stdio: "inherit",
  shell: process.platform === "win32",
});

const created = readdirSync(migrationsDir).filter(file => file.endsWith(".sql") && !before.has(file));
if (!created.length) {
  console.log("No schema changes; no Supabase migration was created.");
  process.exit(0);
}
if (created.length !== 1) throw new Error(`Expected one generated migration, found ${created.length}`);

const existingVersions = readdirSync(migrationsDir)
  .map(file => /^(\d{14})_.*\.sql$/.exec(file)?.[1])
  .filter(Boolean)
  .sort();
const lastVersion = existingVersions.at(-1);
const lastVersionDate = lastVersion
  ? Date.parse(`${lastVersion.slice(0, 4)}-${lastVersion.slice(4, 6)}-${lastVersion.slice(6, 8)}T${lastVersion.slice(8, 10)}:${lastVersion.slice(10, 12)}:${lastVersion.slice(12, 14)}Z`)
  : 0;
const nextDate = new Date(Math.max(Date.now(), lastVersionDate + 1000));
const version = nextDate.toISOString().replace(/[-:TZ.]/g, "").slice(0, 14);
const suffix = created[0].replace(/^\d+_/, "");
const renamed = `${version}_${suffix}`;
renameSync(resolve(migrationsDir, created[0]), resolve(migrationsDir, renamed));

const journal = JSON.parse(readFileSync(journalPath, "utf8"));
journal.entries.at(-1).tag = renamed.replace(/\.sql$/, "");
writeFileSync(journalPath, `${JSON.stringify(journal, null, 2)}\n`);
console.log(`Created Supabase migration ${renamed}`);
