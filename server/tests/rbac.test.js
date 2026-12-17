import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

process.env.NODE_ENV = 'test';
process.env.DATABASE_URL = process.env.TEST_DATABASE_URL || 'postgresql://postgres@localhost:5432/civictrace_test';
process.env.SESSION_SECRET = 'test-session-secret-value-with-enough-length';
process.env.FRONTEND_URL = 'http://localhost:5173';
process.env.BACKEND_URL = 'http://localhost:4000';

const { createApp } = await import('../app.js');
const { getDb, closeDb, query } = await import('../db/index.js');
const { createUser } = await import('../models/userModel.js');
const { hashPassword } = await import('../services/passwordService.js');
const request = (await import('supertest')).default;

await getDb();
await query('TRUNCATE TABLE reports, password_resets, sessions, users CASCADE');

const app = createApp();

await createUser({
  username: 'admin1',
  name: 'Admin',
  email: 'admin@test.com',
  passwordHash: await hashPassword('AdminPass123'),
  provider: 'credentials',
  emailVerified: true,
  role: 'admin',
  accountStatus: 'active',
});
await createUser({
  username: 'user1',
  name: 'User',
  email: 'user@test.com',
  passwordHash: await hashPassword('UserPass123'),
  provider: 'credentials',
  emailVerified: true,
  role: 'user',
  accountStatus: 'active',
});

async function loginAs(email, password) {
  const agent = request.agent(app);
  const res = await agent.post('/api/auth/login').send({ email_or_username: email, password }).expect(200);
  agent.csrfToken = res.body.csrfToken;
  return agent;
}

test.after(async () => {
  await closeDb();
});

test('admin endpoint returns 401 for unauthenticated', async () => {
  await request(app).get('/api/admin/dashboard').expect(401);
});

test('admin endpoint returns 403 for regular user', async () => {
  const agent = await loginAs('user@test.com', 'UserPass123');
  const res = await agent.get('/api/admin/dashboard');
  assert.equal(res.status, 403);
});

test('admin endpoint returns 200 for admin', async () => {
  const agent = await loginAs('admin@test.com', 'AdminPass123');
  const res = await agent.get('/api/admin/dashboard');
  assert.equal(res.status, 200);
});

test('regular user can create and read own report (with CSRF)', async () => {
  const agent = await loginAs('user@test.com', 'UserPass123');
  await agent.post('/api/reports').send({ title: 'Tanpa CSRF' }).expect(403);
  const created = await agent
    .post('/api/reports')
    .set('X-CSRF-Token', agent.csrfToken)
    .send({ title: 'Laporan saya' })
    .expect(201);
  const id = created.body.report.id;
  const got = await agent.get(`/api/reports/${id}`).expect(200);
  assert.equal(got.body.report.title, 'Laporan saya');
});

test('regular user cannot read or modify another users report', async () => {
  // Create report as admin, then user tries to access.
  const adminAgent = await loginAs('admin@test.com', 'AdminPass123');
  const created = await adminAgent
    .post('/api/reports')
    .set('X-CSRF-Token', adminAgent.csrfToken)
    .send({ title: 'Laporan admin' })
    .expect(201);
  const id = created.body.report.id;

  const userAgent = await loginAs('user@test.com', 'UserPass123');
  await userAgent.get(`/api/reports/${id}`).expect(403);
  await userAgent.patch(`/api/reports/${id}`).set('X-CSRF-Token', userAgent.csrfToken).send({ title: 'hack' }).expect(403);
  await userAgent.delete(`/api/reports/${id}`).set('X-CSRF-Token', userAgent.csrfToken).expect(403);
});

test('registration always creates user role', async () => {
  const res = await request(app).post('/api/auth/register').send({
    name: 'Baru',
    email: 'baru@test.com',
    password: 'Password123',
  }).expect(200);
  assert.equal(res.body.user.role, 'user');
});

test('review likes require authentication and allow only one like per user', async () => {
  const userAgent = await loginAs('user@test.com', 'UserPass123');
  const created = await userAgent
    .post('/api/reviews')
    .set('X-CSRF-Token', userAgent.csrfToken)
    .send({
      name: 'User',
      rating: 5,
      location: 'Jl. Letjen Suwarto',
      comment: 'Perbaikan cepat dan rapi.',
    })
    .expect(201);
  const reviewId = created.body.review.id;

  // Unauthenticated guest cannot like
  await request(app).post(`/api/reviews/${reviewId}/like`).expect(401);

  // First like succeeds
  const first = await userAgent
    .post(`/api/reviews/${reviewId}/like`)
    .set('X-CSRF-Token', userAgent.csrfToken)
    .expect(200);
  assert.equal(first.body.review.likes, 1);
  assert.equal(first.body.review.likedByMe, true);

  // Second like by same user is blocked with 409 and count stays 1
  const second = await userAgent
    .post(`/api/reviews/${reviewId}/like`)
    .set('X-CSRF-Token', userAgent.csrfToken)
    .expect(409);
  assert.equal(second.body.review.likes, 1);
  assert.equal(second.body.review.likedByMe, true);

  // Reloading reviews preserves likedByMe for the user and hides it for guests
  const userList = await userAgent.get('/api/reviews').expect(200);
  const userItem = userList.body.reviews.find((r) => r.id === reviewId);
  assert.equal(userItem.likedByMe, true);
  assert.equal(userItem.likes, 1);

  const guestList = await request(app).get('/api/reviews').expect(200);
  const guestItem = guestList.body.reviews.find((r) => r.id === reviewId);
  assert.equal(guestItem.likedByMe, false);
});

test('admin cannot access citizen-only report or review submission endpoints', async () => {
  const adminAgent = await loginAs('admin@test.com', 'AdminPass123');

  await adminAgent
    .post('/api/infrastructures/report')
    .set('X-CSRF-Token', adminAgent.csrfToken)
    .send({
      locationName: 'Jl. Test',
      title: 'Coba lapor',
      description: 'Admin tidak boleh melapor sebagai warga',
    })
    .expect(403);

  await adminAgent
    .post('/api/reviews')
    .set('X-CSRF-Token', adminAgent.csrfToken)
    .send({
      name: 'Admin',
      rating: 5,
      location: 'Jl. Test',
      comment: 'Admin tidak boleh memberi ulasan warga.',
    })
    .expect(403);
});

test('login remember_me toggles persistent 30-day cookie vs browser session cookie', async () => {
  const shortRes = await request(app)
    .post('/api/auth/login')
    .send({ email_or_username: 'user@test.com', password: 'UserPass123', remember_me: false })
    .expect(200);
  const shortCookie = (shortRes.headers['set-cookie'] || []).join('; ');
  assert.ok(!/Max-Age=/i.test(shortCookie), 'Expected session cookie without Max-Age');

  const longRes = await request(app)
    .post('/api/auth/login')
    .send({ email_or_username: 'user@test.com', password: 'UserPass123', remember_me: true })
    .expect(200);
  const longCookie = (longRes.headers['set-cookie'] || []).join('; ');
  assert.ok(/Max-Age=2592000/i.test(longCookie), 'Expected 30-day persistent Max-Age cookie');
});
