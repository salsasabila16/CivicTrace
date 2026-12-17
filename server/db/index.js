import fs from 'node:fs';
import path from 'node:path';
import pg from 'pg';
import { config, SERVER_ROOT } from '../config/env.js';

const { Pool } = pg;

let pool = null;
let migrationsPromise = null;

const MIGRATIONS_DIR = path.join(SERVER_ROOT, 'db', 'migrations');

function createPool() {
  if (pool) return pool;
  pool = new Pool({
    connectionString: config.databaseUrl,
    // Supabase pooled connections (pgbouncer) require disabling prepared statements.
    // Keep it simple: allow override via env.
    max: 10,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 10_000,
  });
  pool.on('error', (error) => {
    console.error('[db] Pool error:', error.message);
  });
  return pool;
}

export function getPool() {
  return createPool();
}

export async function query(text, params = []) {
  const result = await createPool().query(text, params);
  return result.rows;
}

export async function queryOne(text, params = []) {
  const rows = await query(text, params);
  return rows[0] ?? null;
}

export async function execute(text, params = []) {
  const result = await createPool().query(text, params);
  return result.rowCount;
}

export async function withTransaction(fn) {
  const client = await createPool().connect();
  try {
    await client.query('BEGIN');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    throw error;
  } finally {
    client.release();
  }
}

async function applyMigrations(database) {
  await database.query(
    `CREATE TABLE IF NOT EXISTS schema_migrations (
      name TEXT PRIMARY KEY,
      applied_at TEXT NOT NULL
    );`,
  );

  const appliedResult = await database.query('SELECT name FROM schema_migrations');
  const applied = new Set(appliedResult.rows.map((row) => row.name));

  const files = fs
    .readdirSync(MIGRATIONS_DIR)
    .filter((file) => file.endsWith('.sql'))
    .sort();

  for (const file of files) {
    if (applied.has(file)) continue;
    const sql = fs.readFileSync(path.join(MIGRATIONS_DIR, file), 'utf8');
    await database.query('BEGIN');
    try {
      await database.query(sql);
      await database.query(
        'INSERT INTO schema_migrations (name, applied_at) VALUES ($1, $2)',
        [file, new Date().toISOString()],
      );
      await database.query('COMMIT');
    } catch (error) {
      await database.query('ROLLBACK');
      throw new Error(`Migrasi ${file} gagal: ${error.message}`);
    }
  }
}

export function ensureMigrations() {
  if (migrationsPromise) return migrationsPromise;
  migrationsPromise = applyMigrations(createPool());
  return migrationsPromise;
}

// Backwards-compatible alias used by older callers.
export async function getDb() {
  await ensureMigrations();
  return createPool();
}

export async function closeDb() {
  if (!pool) return;
  await pool.end();
  pool = null;
  migrationsPromise = null;
}