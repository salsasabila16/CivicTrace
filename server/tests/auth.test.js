import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

// --- Test environment -------------------------------------------------------
process.env.NODE_ENV = 'test';
process.env.DATABASE_URL = process.env.TEST_DATABASE_URL || 'postgresql://postgres@localhost:5432/civictrace_test';
process.env.SESSION_SECRET = 'test-session-secret-value-with-enough-length';
process.env.FRONTEND_URL = 'http://localhost:5173';
process.env.BACKEND_URL = 'http://localhost:4000';
process.env.GOOGLE_CLIENT_ID = 'test-client-id.apps.googleusercontent.com';
process.env.GOOGLE_CLIENT_SECRET = 'test-client-secret';

const { createApp } = await import('../app.js');
const { getDb, closeDb, query } = await import('../db/index.js');
const { createUser, findUserByEmail, updateUser } = await import('../models/userModel.js');
const { hashPassword } = await import('../services/passwordService.js');
const { createSession } = await import('../models/sessionModel.js');
const { sha256 } = await import('../utils/crypto.js');
const request = (await import('supertest')).default;

const app = createApp();
const agent = request.agent(app);

const PASSWORD = 'RahasiaKuat123';
let registeredEmail = '';

test.before(async () => {
  const { getDb, query } = await import('../db/index.js');
  await getDb();
  await query('TRUNCATE TABLE password_resets, sessions, users CASCADE');
});

test.after(async () => {
  await closeDb();
});

test('GET /api/auth/config melaporkan provider yang aktif', async () => {
  const res = await request(app).get('/api/auth/config').expect(200);
  assert.equal(res.body.googleEnabled, false);
});

test('POST /api/auth/register membuat user dan sesi', async () => {
  const res = await request(app)
    .post('/api/auth/register')
    .send({
      name: 'Siti Warga',
      email: 'siti@example.com',
      password: PASSWORD,
    })
    .expect(200);

  assert.equal(res.body.user.email, 'siti@example.com');
  assert.equal(res.body.user.role, 'user');
  assert.ok(res.body.user.username);
  assert.ok(res.body.csrfToken);
  assert.match(res.headers['set-cookie'].join(';'), /ct_session=/);
  assert.match(res.headers['set-cookie'].join(';'), /HttpOnly/i);
  assert.equal(res.body.user.passwordHash, undefined);
  registeredEmail = res.body.user.email;
});

test('POST /api/auth/register menolak email duplikat', async () => {
  const res = await request(app)
    .post('/api/auth/register')
    .send({
      name: 'Siti Lain',
      email: registeredEmail.toUpperCase(),
      password: PASSWORD,
    })
    .expect(409);
  assert.equal(res.body.error.code, 'conflict');
});

test('POST /api/auth/register memvalidasi input', async () => {
  const res = await request(app)
    .post('/api/auth/register')
    .send({ name: 'A', email: 'bukan-email', password: '123' })
    .expect(422);
  assert.equal(res.body.error.code, 'validation_error');
  assert.ok(Object.keys(res.body.error.details.fields).length >= 3);
});

test('POST /api/auth/login menolak password salah dengan pesan generik', async () => {
  const res = await request(app)
    .post('/api/auth/login')
    .send({ email_or_username: registeredEmail, password: 'PasswordSalah123' })
    .expect(401);
  assert.equal(res.body.error.message, 'Email/username atau password salah.');
});

test('POST /api/auth/login menerima email dan username', async () => {
  const byEmail = await request(app)
    .post('/api/auth/login')
    .send({ email_or_username: registeredEmail, password: PASSWORD })
    .expect(200);
  assert.equal(byEmail.body.user.email, registeredEmail);

  const username = byEmail.body.user.username;
  const byUsername = await request(app)
    .post('/api/auth/login')
    .send({ email_or_username: username, password: PASSWORD })
    .expect(200);
  assert.equal(byUsername.body.user.email, registeredEmail);
});

test('POST /api/auth/login menolak akun nonaktif', async () => {
  const user = await findUserByEmail(registeredEmail);
  await updateUser(user.id, { accountStatus: 'suspended' });

  const res = await request(app)
    .post('/api/auth/login')
    .send({ email_or_username: registeredEmail, password: PASSWORD })
    .expect(403);
  assert.equal(res.body.error.code, 'forbidden');

  await updateUser(user.id, { accountStatus: 'active' });
});

test('GET /api/auth/me membutuhkan sesi valid', async () => {
  await request(app).get('/api/auth/me').expect(401);

  await agent
    .post('/api/auth/login')
    .send({ email_or_username: registeredEmail, password: PASSWORD })
    .expect(200);

  const me = await agent.get('/api/auth/me').expect(200);
  assert.equal(me.body.user.email, registeredEmail);
  assert.ok(me.body.csrfToken);
});

test('POST /api/auth/logout butuh CSRF lalu membatalkan sesi', async () => {
  await agent.post('/api/auth/logout').expect(403);

  const me = await agent.get('/api/auth/me').expect(200);
  const csrf = me.body.csrfToken;

  await agent.post('/api/auth/logout').set('X-CSRF-Token', csrf).expect(200);
  await agent.get('/api/auth/me').expect(401);
});

test('sesi kedaluwarsa ditolak', async () => {
  const user = await findUserByEmail(registeredEmail);
  const session = await createSession({ userId: user.id });
  await query(
    'UPDATE sessions SET expires_at = $1 WHERE token_hash = $2',
    [new Date(Date.now() - 60_000).toISOString(), sha256(session.token)],
  );

  const res = await request(app)
    .get('/api/auth/me')
    .set('Cookie', [`ct_session=${session.token}`])
    .expect(401);
  assert.equal(res.body.error.code, 'unauthorized');
});

test('POST /api/auth/forgot-password bersifat generik untuk akun tidak dikenal', async () => {
  const res = await request(app)
    .post('/api/auth/forgot-password')
    .send({ email_or_username: 'tidak-ada@example.com' })
    .expect(200);
  assert.ok(res.body.message);
  assert.equal(res.body.devResetUrl, undefined);
});

test('POST /api/auth/forgot-password lalu reset-password mengganti password', async () => {
  const forgot = await request(app)
    .post('/api/auth/forgot-password')
    .send({ email_or_username: registeredEmail })
    .expect(200);

  assert.ok(forgot.body.devResetUrl, 'dev reset link tersedia di luar production');
  const token = new URL(forgot.body.devResetUrl).searchParams.get('reset_token');
  assert.ok(token);

  const newPassword = 'PasswordBaru456';
  await request(app).post('/api/auth/reset-password').send({ token, password: newPassword }).expect(200);

  // Token cannot be reused.
  await request(app)
    .post('/api/auth/reset-password')
    .send({ token, password: 'PasswordLain789' })
    .expect(400);

  await request(app)
    .post('/api/auth/login')
    .send({ email_or_username: registeredEmail, password: newPassword })
    .expect(200);

  await request(app)
    .post('/api/auth/login')
    .send({ email_or_username: registeredEmail, password: PASSWORD })
    .expect(401);
});

test('reset password membatalkan semua sesi lama', async () => {
  const login = await request(app)
    .post('/api/auth/login')
    .send({ email_or_username: registeredEmail, password: 'PasswordBaru456' })
    .expect(200);

  const cookie = login.headers['set-cookie'].find((value) => value.startsWith('ct_session='));
  await request(app).get('/api/auth/me').set('Cookie', [cookie]).expect(200);

  const forgot = await request(app)
    .post('/api/auth/forgot-password')
    .send({ email_or_username: registeredEmail })
    .expect(200);

  const token = new URL(forgot.body.devResetUrl).searchParams.get('reset_token');
  await request(app).post('/api/auth/reset-password').send({ token, password: 'PasswordBaru456' }).expect(200);

  await request(app).get('/api/auth/me').set('Cookie', [cookie]).expect(401);
});


test('CORS menolak origin asing dan mengizinkan frontend', async () => {
  const allowed = await request(app)
    .get('/api/auth/config')
    .set('Origin', 'http://localhost:5173')
    .expect(200);
  assert.equal(allowed.headers['access-control-allow-origin'], 'http://localhost:5173');
  assert.equal(allowed.headers['access-control-allow-credentials'], 'true');

  const blocked = await request(app)
    .get('/api/auth/config')
    .set('Origin', 'http://evil.example')
    .expect(200);
  assert.equal(blocked.headers['access-control-allow-origin'], undefined);
});

test('rate limit login mengembalikan 429', async () => {
  let sawRateLimit = false;
  for (let attempt = 0; attempt < 12; attempt += 1) {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email_or_username: 'rate@example.com', password: 'PasswordSalah123' });
    if (res.status === 429) {
      sawRateLimit = true;
      assert.equal(res.body.error.code, 'too_many_requests');
      break;
    }
    assert.equal(res.status, 401);
  }
  assert.equal(sawRateLimit, true, 'login harus dibatasi setelah beberapa percobaan');
});

test('password disimpan sebagai hash Argon2id', async () => {
  const user = await findUserByEmail(registeredEmail);
  assert.ok(user.passwordHash.startsWith('$argon2id$'));
  assert.equal(user.passwordHash.includes(PASSWORD), false);

  const manual = await hashPassword(PASSWORD);
  assert.ok(manual.startsWith('$argon2id$'));
  const created = await createUser({
    username: 'uji-hash',
    name: 'Uji Hash',
    email: 'hash@example.com',
    passwordHash: manual,
  });
  assert.equal(created.email, 'hash@example.com');
});
