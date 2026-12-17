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
await query('TRUNCATE TABLE review_guest_likes, review_likes, reviews, reports, password_resets, sessions, users CASCADE');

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

test('review likes allow guests without login, enforce once per visitor/IP/user, and persist across refresh', async () => {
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

  // Guest from IP A can like once without logging in
  const guestAgentA = request.agent(app);
  const guestFirst = await guestAgentA
    .post(`/api/reviews/${reviewId}/like`)
    .set('X-Forwarded-For', '203.0.113.10')
    .expect(200);
  assert.equal(guestFirst.body.review.likes, 1);
  assert.equal(guestFirst.body.review.likedByMe, true);
  const visitorCookie = (guestFirst.headers['set-cookie'] || []).join('; ');
  assert.ok(/ct_visitor=/.test(visitorCookie), 'Expected ct_visitor cookie to be issued');
  assert.ok(/HttpOnly/i.test(visitorCookie), 'Expected ct_visitor cookie to be HttpOnly');

  // Same guest cannot like again even after refreshing
  const guestSecond = await guestAgentA
    .post(`/api/reviews/${reviewId}/like`)
    .set('X-Forwarded-For', '203.0.113.10')
    .expect(409);
  assert.equal(guestSecond.body.review.likes, 1);
  assert.equal(guestSecond.body.review.likedByMe, true);

  // Fresh guest without cookies on the SAME IP is also blocked by IP hash
  const guestSameIpNoCookie = await request(app)
    .post(`/api/reviews/${reviewId}/like`)
    .set('X-Forwarded-For', '203.0.113.10')
    .expect(409);
  assert.equal(guestSameIpNoCookie.body.review.likes, 1);

  // Same guest switching IP is still blocked by visitor cookie hash
  await guestAgentA
    .post(`/api/reviews/${reviewId}/like`)
    .set('X-Forwarded-For', '203.0.113.99')
    .expect(409);

  // Reloading reviews preserves likedByMe for guest on IP A and hides it for untouched IP B
  const guestListA = await request(app)
    .get('/api/reviews')
    .set('X-Forwarded-For', '203.0.113.10')
    .expect(200);
  const guestItemA = guestListA.body.reviews.find((r) => r.id === reviewId);
  assert.equal(guestItemA.likedByMe, true);
  assert.equal(guestItemA.likes, 1);

  const guestListB = await request(app)
    .get('/api/reviews')
    .set('X-Forwarded-For', '203.0.113.20')
    .expect(200);
  const guestItemB = guestListB.body.reviews.find((r) => r.id === reviewId);
  assert.equal(guestItemB.likedByMe, false);

  // Logged-in citizen on a distinct IP can like once, and second like returns 409
  const userFirst = await userAgent
    .post(`/api/reviews/${reviewId}/like`)
    .set('X-CSRF-Token', userAgent.csrfToken)
    .set('X-Forwarded-For', '203.0.113.30')
    .expect(200);
  assert.equal(userFirst.body.review.likes, 2);
  assert.equal(userFirst.body.review.likedByMe, true);

  const userSecond = await userAgent
    .post(`/api/reviews/${reviewId}/like`)
    .set('X-CSRF-Token', userAgent.csrfToken)
    .set('X-Forwarded-For', '203.0.113.30')
    .expect(409);
  assert.equal(userSecond.body.review.likes, 2);

  // Admin cannot like citizen reviews
  const adminAgent = await loginAs('admin@test.com', 'AdminPass123');
  await adminAgent
    .post(`/api/reviews/${reviewId}/like`)
    .set('X-CSRF-Token', adminAgent.csrfToken)
    .set('X-Forwarded-For', '203.0.113.40')
    .expect(403);
});

test('single admin policy: admin cannot create another admin, change roles, or delete admin', async () => {
  const adminAgent = await loginAs('admin@test.com', 'AdminPass123');

  // Creating a new admin is blocked
  await adminAgent
    .post('/api/admin/users')
    .set('X-CSRF-Token', adminAgent.csrfToken)
    .send({
      name: 'Admin Palsu',
      email: 'fakeadmin@test.com',
      password: 'Password123',
      role: 'admin',
    })
    .expect(403);

  // Creating a citizen succeeds with role=user
  const createdUser = await adminAgent
    .post('/api/admin/users')
    .set('X-CSRF-Token', adminAgent.csrfToken)
    .send({
      name: 'Warga Banjar',
      email: 'warga@test.com',
      password: 'Password123',
      role: 'user',
    })
    .expect(201);
  assert.equal(createdUser.body.user.role, 'user');

  // Promoting citizen to admin is blocked
  await adminAgent
    .patch(`/api/admin/users/${createdUser.body.user.id}`)
    .set('X-CSRF-Token', adminAgent.csrfToken)
    .send({ role: 'admin' })
    .expect(403);

  // Listing users confirms citizen remained user
  const listRes = await adminAgent.get('/api/admin/users').expect(200);
  const citizen = listRes.body.users.find((u) => u.id === createdUser.body.user.id);
  const adminRow = listRes.body.users.find((u) => u.email === 'admin@test.com');
  assert.equal(citizen.role, 'user');

  // Deleting admin is blocked
  await adminAgent
    .delete(`/api/admin/users/${adminRow.id}`)
    .set('X-CSRF-Token', adminAgent.csrfToken)
    .expect(403);
});

test('SQL injection payloads do not bypass auth or break endpoints', async () => {
  const sqliPayloads = [
    "' OR '1'='1",
    "admin@test.com' --",
    "'; DROP TABLE users; --",
    "' UNION SELECT * FROM users --",
  ];

  for (const payload of sqliPayloads) {
    const loginRes = await request(app)
      .post('/api/auth/login')
      .set('X-Forwarded-For', '198.51.100.77')
      .send({ email_or_username: payload, password: "' OR '1'='1" });
    assert.ok([400, 401, 422, 429].includes(loginRes.status), `Unexpected status ${loginRes.status} for SQLi login`);

    const infraRes = await request(app).get(`/api/infrastructures/${encodeURIComponent(payload)}`);
    assert.equal(infraRes.status, 404);
  }

  // Verify users table is completely intact
  const verifyAgent = request.agent(app);
  const loginRes = await verifyAgent
    .post('/api/auth/login')
    .set('X-Forwarded-For', '198.51.100.78')
    .send({ email_or_username: 'admin@test.com', password: 'AdminPass123' })
    .expect(200);
  assert.equal(loginRes.body.user.role, 'admin');
  await verifyAgent.get('/api/admin/users').expect(200);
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
    .set('X-Forwarded-For', '198.51.100.88')
    .send({ email_or_username: 'user@test.com', password: 'UserPass123', remember_me: false })
    .expect(200);
  const shortCookie = (shortRes.headers['set-cookie'] || []).join('; ');
  assert.ok(!/Max-Age=/i.test(shortCookie), 'Expected session cookie without Max-Age');

  const longRes = await request(app)
    .post('/api/auth/login')
    .set('X-Forwarded-For', '198.51.100.89')
    .send({ email_or_username: 'user@test.com', password: 'UserPass123', remember_me: true })
    .expect(200);
  const longCookie = (longRes.headers['set-cookie'] || []).join('; ');
  assert.ok(/Max-Age=2592000/i.test(longCookie), 'Expected 30-day persistent Max-Age cookie');
});
