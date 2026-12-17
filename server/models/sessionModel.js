import { randomUUID } from 'node:crypto';
import { query, queryOne, execute } from '../db/index.js';
import { config } from '../config/env.js';
import { randomToken, sha256 } from '../utils/crypto.js';
import { findUserById } from './userModel.js';

export async function createSession({ userId, userAgent = null, ip = null, ttlMs = config.sessionTtlMs }) {
  const rawToken = randomToken(32);
  const csrfToken = randomToken(24);
  const now = new Date();
  const expiresAt = new Date(now.getTime() + ttlMs).toISOString();

  await query(
    `INSERT INTO sessions (id, user_id, token_hash, csrf_token, user_agent, ip, created_at, last_seen_at, expires_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
    [
      randomUUID(),
      userId,
      sha256(rawToken),
      csrfToken,
      userAgent,
      ip,
      now.toISOString(),
      now.toISOString(),
      expiresAt,
    ],
  );

  return { token: rawToken, csrfToken, expiresAt };
}

export async function findSessionByToken(rawToken) {
  if (!rawToken) return null;

  const row = await queryOne(
    `SELECT id, user_id AS "userId", csrf_token AS "csrfToken", expires_at AS "expiresAt",
            revoked_at AS "revokedAt"
     FROM sessions WHERE token_hash = $1`,
    [sha256(rawToken)],
  );

  if (!row || row.revokedAt) return null;
  if (new Date(row.expiresAt).getTime() <= Date.now()) return null;

  const user = await findUserById(row.userId);
  if (!user) return null;

  return { session: row, user };
}

export async function touchSession(sessionId) {
  await execute('UPDATE sessions SET last_seen_at = $1 WHERE id = $2', [
    new Date().toISOString(),
    sessionId,
  ]);
}

export async function revokeSession(sessionId) {
  if (!sessionId) return;
  await execute(
    'UPDATE sessions SET revoked_at = $1 WHERE id = $2 AND revoked_at IS NULL',
    [new Date().toISOString(), sessionId],
  );
}

export async function revokeAllUserSessions(userId) {
  await execute(
    'UPDATE sessions SET revoked_at = $1 WHERE user_id = $2 AND revoked_at IS NULL',
    [new Date().toISOString(), userId],
  );
}

export async function revokeOtherUserSessions(userId, keepSessionId) {
  if (!keepSessionId) {
    await revokeAllUserSessions(userId);
    return;
  }
  await execute(
    'UPDATE sessions SET revoked_at = $1 WHERE user_id = $2 AND id <> $3 AND revoked_at IS NULL',
    [new Date().toISOString(), userId, keepSessionId],
  );
}

export async function deleteExpiredSessions() {
  await execute(
    'DELETE FROM sessions WHERE expires_at <= $1 OR revoked_at IS NOT NULL',
    [new Date().toISOString()],
  );
}