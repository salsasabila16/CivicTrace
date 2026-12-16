import test from 'node:test';
import assert from 'node:assert/strict';

process.env.NODE_ENV = 'test';
process.env.DATABASE_URL = process.env.TEST_DATABASE_URL || 'postgresql://mac@localhost:5432/civictrace_test';
process.env.SESSION_SECRET = 'test-session-secret-value-with-enough-length';
process.env.FRONTEND_URL = 'http://localhost:5173';
process.env.BACKEND_URL = 'http://localhost:4000';

const { createApp } = await import('../app.js');
const { getDb, closeDb, query } = await import('../db/index.js');
const { createUser } = await import('../models/userModel.js');
const { hashPassword } = await import('../services/passwordService.js');
const request = (await import('supertest')).default;

await getDb();
await query('TRUNCATE TABLE reports, infrastructures, password_resets, sessions, users CASCADE');

const app = createApp();

const admin = await createUser({ username: 'admin1', name: 'Admin', email: 'admin@test.com', passwordHash: await hashPassword('AdminPass123'), provider: 'credentials', emailVerified: true, role: 'admin', accountStatus: 'active' });
const user = await createUser({ username: 'user1', name: 'User', email: 'user@test.com', passwordHash: await hashPassword('UserPass123'), provider: 'credentials', emailVerified: true, role: 'user', accountStatus: 'active' });

async function loginAs(email, password) {
  const agent = request.agent(app);
  await agent.post('/api/auth/login').send({ email_or_username: email, password }).expect(200);
  return agent;
}

test.after(async () => { await closeDb(); });

test('infrastructures requires auth', async () => {
  await request(app).get('/api/infrastructures').expect(401);
});

test('user can list infrastructures', async () => {
  const agent = await loginAs('user@test.com', 'UserPass123');
  const res = await agent.get('/api/infrastructures').expect(200);
  assert.ok(Array.isArray(res.body.items));
});

test('only admin can create infrastructure', async () => {
  const userAgent = await loginAs('user@test.com', 'UserPass123');
  await userAgent.post('/api/infrastructures').send({ name: 'Test' }).expect(403);

  const adminAgent = await loginAs('admin@test.com', 'AdminPass123');
  const created = await adminAgent.post('/api/infrastructures').send({ name: 'Test Infra' }).expect(201);
  assert.equal(created.body.item.name, 'Test Infra');
});
