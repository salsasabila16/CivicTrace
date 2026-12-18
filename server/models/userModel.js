import { randomUUID } from 'node:crypto';
import { query, queryOne } from '../db/index.js';

const USER_COLUMNS = `id, username, name, email, password_hash AS "passwordHash", google_id AS "googleId",
  avatar, provider, email_verified AS "emailVerified", role, account_status AS "accountStatus",
  created_at AS "createdAt", updated_at AS "updatedAt"`;

function mapUser(row) {
  if (!row) return null;
  return {
    ...row,
    emailVerified: Boolean(row.emailVerified),
  };
}

export async function findUserById(id) {
  return mapUser(await queryOne(`SELECT ${USER_COLUMNS} FROM users WHERE id = $1`, [id]));
}

export async function findUserByIdentifier(identifier) {
  const lower = String(identifier || '').trim().toLowerCase();
  return mapUser(
    await queryOne(
      `SELECT ${USER_COLUMNS} FROM users WHERE LOWER(email) = $1 OR LOWER(username) = $1 LIMIT 1`,
      [lower],
    ),
  );
}

export async function findUserByEmail(email) {
  const lower = String(email || '').trim().toLowerCase();
  return mapUser(
    await queryOne(`SELECT ${USER_COLUMNS} FROM users WHERE LOWER(email) = $1`, [lower]),
  );
}

export async function listUsers() {
  const rows = await query(`SELECT ${USER_COLUMNS} FROM users ORDER BY created_at DESC`);
  return rows.map(mapUser);
}

export async function countActiveAdmins() {
  const row = await queryOne(
    `SELECT COUNT(*)::int AS total FROM users WHERE role = 'admin' AND account_status = 'active'`,
  );
  return Number(row?.total || 0);
}

export async function deleteUserById(id) {
  await query('DELETE FROM users WHERE id = $1', [id]);
}

async function usernameExists(username) {
  const row = await queryOne('SELECT 1 AS found FROM users WHERE LOWER(username) = $1', [
    String(username || '').toLowerCase(),
  ]);
  return Boolean(row);
}

export async function buildUniqueUsername(base) {
  const clean = base
    .toLowerCase()
    .replace(/[^a-z0-9._-]/g, '')
    .replace(/^[._-]+|[._-]+$/g, '')
    .slice(0, 24) || 'pengguna';

  if (!(await usernameExists(clean))) return clean;

  for (let attempt = 0; attempt < 25; attempt += 1) {
    const suffix = attempt === 0 ? Math.floor(Math.random() * 900 + 100) : attempt + 1;
    const candidate = `${clean.slice(0, 24)}${suffix}`;
    if (!(await usernameExists(candidate))) return candidate;
  }

  return `${clean.slice(0, 12)}${Date.now().toString(36)}`;
}

export async function createUser({
  username,
  name,
  email,
  passwordHash = null,
  googleId = null,
  avatar = null,
  provider = 'credentials',
  emailVerified = false,
  role = 'user',
  accountStatus = 'active',
}) {
  const now = new Date().toISOString();
  const id = randomUUID();
  const normalizedEmail = String(email || '').trim().toLowerCase();
  const normalizedUsername = String(username || '').trim();

  await query(
    `INSERT INTO users (id, username, name, email, password_hash, google_id, avatar, provider,
      email_verified, role, account_status, created_at, updated_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)`,
    [
      id,
      normalizedUsername,
      name,
      normalizedEmail,
      passwordHash,
      googleId,
      avatar,
      provider,
      Boolean(emailVerified),
      role,
      accountStatus,
      now,
      now,
    ],
  );

  return findUserById(id);
}

export async function updateUser(id, fields) {
  const allowed = {
    name: 'name',
    username: 'username',
    email: 'email',
    passwordHash: 'password_hash',
    googleId: 'google_id',
    avatar: 'avatar',
    provider: 'provider',
    emailVerified: 'email_verified',
    role: 'role',
    accountStatus: 'account_status',
  };

  const sets = [];
  const values = [];
  let index = 1;

  for (const [key, column] of Object.entries(allowed)) {
    if (!(key in fields) || fields[key] === undefined) continue;
    sets.push(`${column} = $${index++}`);
    values.push(key === 'emailVerified' ? Boolean(fields[key]) : fields[key]);
  }

  if (!sets.length) return findUserById(id);

  sets.push(`updated_at = $${index++}`);
  values.push(new Date().toISOString(), id);

  await query(`UPDATE users SET ${sets.join(', ')} WHERE id = $${index}`, values);
  return findUserById(id);
}

export function toPublicUser(user) {
  if (!user) return null;
  return {
    id: user.id,
    username: user.username,
    name: user.name,
    email: user.email,
    identifier: user.email,
    avatar: user.avatar,
    avatarUrl: user.avatar || '',
    googleId: user.googleId || null,
    provider: user.provider,
    emailVerified: user.emailVerified,
    role: user.role,
    accountStatus: user.accountStatus,
    createdAt: user.createdAt,
  };
}
