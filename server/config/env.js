import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import crypto from 'node:crypto';
import dotenv from 'dotenv';

const here = path.dirname(fileURLToPath(import.meta.url));
export const SERVER_ROOT = path.resolve(here, '..');
export const PROJECT_ROOT = path.resolve(SERVER_ROOT, '..');

// Load server/.env first, then the project root .env (values already set win).
dotenv.config({ path: path.join(SERVER_ROOT, '.env') });
dotenv.config({ path: path.join(PROJECT_ROOT, '.env') });

const nodeEnv = process.env.NODE_ENV || 'development';
const isProduction = nodeEnv === 'production';
const isTest = nodeEnv === 'test';

function num(value, fallback) {
  const parsed = Number.parseInt(value ?? '', 10);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function trim(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function parseOrigins(value, fallback) {
  const list = trim(value)
    .split(',')
    .map((entry) => entry.trim())
    .filter(Boolean);
  return list.length ? list : [fallback];
}

function resolveSessionSecret() {
  const secret = trim(process.env.SESSION_SECRET);
  if (secret.length >= 32) return secret;
  if (isProduction) {
    throw new Error(
      'SESSION_SECRET wajib diisi minimal 32 karakter saat NODE_ENV=production.',
    );
  }
  // Development / test only: random per boot, never valid across restarts.
  const generated = crypto.randomBytes(32).toString('hex');
  if (!isTest) {
    console.warn(
      '[auth] SESSION_SECRET belum diatur. Memakai secret acak sementara (sesi hilang saat server restart).',
    );
  }
  return generated;
}

function resolveDatabaseUrl() {
  const raw = trim(process.env.DATABASE_URL);
  if (raw) {
    if (!/^(postgres|postgresql):\/\//i.test(raw)) {
      throw new Error(
        'DATABASE_URL harus berupa connection string PostgreSQL/Supabase (postgresql://...).',
      );
    }
    return raw;
  }

  // Default to local Postgres for development.
  const user = trim(process.env.PGUSER) || process.env.USER || 'postgres';
  const host = trim(process.env.PGHOST) || 'localhost';
  const port = trim(process.env.PGPORT) || '5432';
  const dbName = isTest ? 'civictrace_test' : 'civictrace';
  return `postgresql://${user}@${host}:${port}/${dbName}`;
}

const frontendUrl = trim(process.env.FRONTEND_URL) || 'http://localhost:5173';
const backendUrl = trim(process.env.BACKEND_URL) || 'http://localhost:4000';

export const config = {
  nodeEnv,
  isProduction,
  isTest,
  port: num(process.env.PORT, 4000),
  frontendUrl,
  frontendOrigins: parseOrigins(process.env.FRONTEND_URL, frontendUrl),
  backendUrl,
  databaseUrl: resolveDatabaseUrl(),
  sessionSecret: resolveSessionSecret(),
  sessionTtlMs: num(process.env.SESSION_TTL_DAYS, 7) * 24 * 60 * 60 * 1000,
  sessionCookieName: trim(process.env.SESSION_COOKIE_NAME) || 'ct_session',
  passwordResetTtlMinutes: num(process.env.PASSWORD_RESET_TTL_MINUTES, 30),
  exposeDevResetLink:
    !isProduction && trim(process.env.EXPOSE_DEV_RESET_LINK) !== 'false',
  logLevel: trim(process.env.LOG_LEVEL) || (isTest ? 'silent' : 'info'),
};

export function redactDatabaseUrl(rawUrl) {
  const value = String(rawUrl || '');
  try {
    const parsed = new URL(value);
    if (parsed.username || parsed.password) {
      parsed.username = '***';
      parsed.password = '***';
    }
    return parsed.toString();
  } catch {
    return value.replace(/:\/\/[^@]+@/, '://***:***@');
  }
}

// Backwards-compatible alias for older callers expecting a path.
export const SERVER_ROOT_PATH = SERVER_ROOT;