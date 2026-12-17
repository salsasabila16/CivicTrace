import { getDb, closeDb } from '../db/index.js';
import { config, redactDatabaseUrl } from '../config/env.js';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

await getDb();
console.info(`[auth] Migrasi selesai. Database: ${redactDatabaseUrl(config.databaseUrl)}`);

// Seed migrated infrastructure data if the table is empty.
execFileSync(process.execPath, [path.join(__dirname, 'seed-infrastructures.js')], { stdio: 'inherit' });

await closeDb();