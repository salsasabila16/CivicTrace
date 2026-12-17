import { getDb, closeDb } from '../db/index.js';
import { config, redactDatabaseUrl } from '../config/env.js';

await getDb();
console.info(`[auth] Migrasi selesai. Database: ${redactDatabaseUrl(config.databaseUrl)}`);

await closeDb();
