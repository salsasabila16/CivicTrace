import { randomUUID } from 'node:crypto';
import { queryOne, execute, withTransaction } from '../db/index.js';
import { config } from '../config/env.js';
import { randomToken, sha256 } from '../utils/crypto.js';

export async function createPasswordReset(userId) {
  const rawToken = randomToken(32);
  const now = new Date();
  const expiresAt = new Date(
    now.getTime() + config.passwordResetTtlMinutes * 60 * 1000,
  ).toISOString();

  // Atomically invalidate prior reset tokens and issue one active token per user.
  await withTransaction(async (client) => {
    await client.query(
      'UPDATE password_resets SET used_at = $1 WHERE user_id = $2 AND used_at IS NULL',
      [now.toISOString(), userId],
    );

    await client.query(
      `INSERT INTO password_resets (id, user_id, token_hash, expires_at, used_at, created_at)
       VALUES ($1, $2, $3, $4, NULL, $5)`,
      [randomUUID(), userId, sha256(rawToken), expiresAt, now.toISOString()],
    );
  });

  return { token: rawToken, expiresAt };
}

export async function findValidPasswordReset(rawToken) {
  if (!rawToken) return null;

  const row = await queryOne(
    `SELECT id, user_id AS "userId", expires_at AS "expiresAt", used_at AS "usedAt"
     FROM password_resets WHERE token_hash = $1`,
    [sha256(rawToken)],
  );

  if (!row || row.usedAt) return null;
  if (new Date(row.expiresAt).getTime() <= Date.now()) return null;

  return row;
}

export async function markPasswordResetUsed(resetId) {
  await execute('UPDATE password_resets SET used_at = $1 WHERE id = $2', [
    new Date().toISOString(),
    resetId,
  ]);
}