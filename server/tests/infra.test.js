import test from 'node:test';
import assert from 'node:assert/strict';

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
await query('TRUNCATE TABLE reviews, reports, infrastructures, password_resets, sessions, users CASCADE');

const app = createApp();

await createUser({ username: 'admin1', name: 'Admin', email: 'admin@test.com', passwordHash: await hashPassword('AdminPass123'), provider: 'credentials', emailVerified: true, role: 'admin', accountStatus: 'active' });
await createUser({ username: 'user1', name: 'User', email: 'user@test.com', passwordHash: await hashPassword('UserPass123'), provider: 'credentials', emailVerified: true, role: 'user', accountStatus: 'active' });

async function loginAs(email, password) {
  const agent = request.agent(app);
  const res = await agent.post('/api/auth/login').send({ email_or_username: email, password }).expect(200);
  return { agent, csrf: res.body.csrfToken };
}

test.after(async () => { await closeDb(); });

test('public can list infrastructures', async () => {
  const res = await request(app).get('/api/infrastructures').expect(200);
  assert.ok(Array.isArray(res.body.items));
});

test('citizen can submit and edit own unverified report', async () => {
  const { agent, csrf } = await loginAs('user@test.com', 'UserPass123');
  const created = await agent
    .post('/api/infrastructures/report')
    .set('X-CSRF-Token', csrf)
    .send({
      locationName: 'Jl. Letjen Suwarto',
      title: 'Jalan berlubang',
      description: 'Lubang besar membahayakan pengendara.',
      category: 'Jalan',
      condition: 'Rusak Berat',
    })
    .expect(201);

  assert.equal(created.body.item.resolutionStatus, 'Dilaporkan');
  assert.equal(created.body.incident.verificationStatus, 'pending');

  const edited = await agent
    .patch(`/api/infrastructures/${created.body.item.id}/incidents/${created.body.incident.id}`)
    .set('X-CSRF-Token', csrf)
    .send({ title: 'Jalan berlubang dalam' })
    .expect(200);
  assert.equal(edited.body.item.incidents[0].title, 'Jalan berlubang dalam');
});

test('only admin can create/update/delete infrastructure directly', async () => {
  const { agent: userAgent, csrf: userCsrf } = await loginAs('user@test.com', 'UserPass123');
  await userAgent.post('/api/infrastructures').set('X-CSRF-Token', userCsrf).send({ name: 'Test' }).expect(403);

  const { agent: adminAgent, csrf: adminCsrf } = await loginAs('admin@test.com', 'AdminPass123');
  const created = await adminAgent.post('/api/infrastructures').set('X-CSRF-Token', adminCsrf).send({ name: 'Test Infra' }).expect(201);
  assert.equal(created.body.item.name, 'Test Infra');

  // Marking Selesai locks the record against further edits
  await adminAgent
    .patch(`/api/infrastructures/${created.body.item.id}`)
    .set('X-CSRF-Token', adminCsrf)
    .send({ resolutionStatus: 'Selesai' })
    .expect(200);

  await adminAgent
    .patch(`/api/infrastructures/${created.body.item.id}`)
    .set('X-CSRF-Token', adminCsrf)
    .send({ resolutionStatus: 'Dalam Penanganan' })
    .expect(409);
});
