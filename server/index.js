import { createApp } from './app.js';
import { config, redactDatabaseUrl } from './config/env.js';
import { closeDb, getDb, query } from './db/index.js';
import { deleteExpiredSessions } from './models/sessionModel.js';
import { buildUniqueUsername, createUser, findUserByEmail, updateUser } from './models/userModel.js';
import { hashPassword } from './services/passwordService.js';

async function ensureBootstrapAdmin() {
  const email = String(process.env.ADMIN_EMAIL || 'admin@civictrace.id').trim().toLowerCase();
  const password = String(process.env.ADMIN_PASSWORD || '');
  const name = String(process.env.ADMIN_NAME || 'Administrator CivicTrace').trim();

  // Enforce single official administrator policy in database.
  await query(
    `UPDATE users SET role = 'user' WHERE role = 'admin' AND LOWER(email) <> $1`,
    [email],
  );

  if (!email || password.length < 8) return;

  const existing = await findUserByEmail(email);
  if (existing) {
    if (existing.role !== 'admin' || existing.accountStatus !== 'active') {
      await updateUser(existing.id, { role: 'admin', accountStatus: 'active' });
    }
    return;
  }

  await createUser({
    username: await buildUniqueUsername(email.split('@')[0]),
    name,
    email,
    passwordHash: await hashPassword(password),
    provider: 'credentials',
    emailVerified: true,
    role: 'admin',
    accountStatus: 'active',
  });
  console.info(`[auth] Akun administrator awal ${email} berhasil disiapkan.`);
}

const app = createApp();

await getDb();
await deleteExpiredSessions();
await ensureBootstrapAdmin();

const server = app.listen(config.port, () => {
  console.info(`[auth] CivicTrace auth backend berjalan di ${config.backendUrl}`);
  console.info(`[auth] CORS origin diizinkan: ${config.frontendOrigins.join(', ')}`);
  if (!config.isProduction) {
    console.info(`[auth] Database: ${redactDatabaseUrl(config.databaseUrl)}`);
  }
});

// Purge expired sessions hourly without keeping the event loop alive.
const cleanupTimer = setInterval(() => {
  deleteExpiredSessions().catch((err) => {
    console.error('[auth] Pembersihan sesi kedaluwarsa gagal:', err?.message);
  });
}, 60 * 60 * 1000);
cleanupTimer.unref();

function shutdown(signal) {
  console.info(`[auth] Menerima ${signal}, menutup server.`);
  clearInterval(cleanupTimer);
  server.close(async () => {
    await closeDb().catch(() => {});
    process.exit(0);
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
