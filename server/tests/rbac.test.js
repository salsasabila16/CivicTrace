import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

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
await query('TRUNCATE TABLE reports, password_resets, sessions, users CASCADE');

const app = createApp();

// Seed one admin and one user.
const admin = await createUser({
  username: 'admin1',
  name: 'Admin',
  email: 'admin@test.com',
  passwordHash: await hashPassword('AdminPass123'),
  provider: 'credentials',
  emailVerified: true,
  role: 'admin',
  accountStatus: 'active',
});
const user = await createUser({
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
  await agent.post('/api/auth/login').send({ email_or_username: email, password }).expect(200);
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

test('regular user can create and read own report', async () => {
  const agent = await loginAs('user@test.com', 'UserPass123');
  const created = await agent.post('/api/reports').send({ title: 'Laporan saya' }).expect(201);
  const id = created.body.report.id;
  const got = await agent.get(`/api/reports/${id}`).expect(200);
  assert.equal(got.body.report.title, 'Laporan saya');
});

test('regular user cannot read or modify another users report', async () => {
  // Create report as admin, then user tries to access.
  const adminAgent = await loginAs('admin@test.com', 'AdminPass123');
  const created = await adminAgent.post('/api/reports').send({ title: 'Laporan admin' }).expect(201);
  const id = created.body.report.id;

  const userAgent = await loginAs('user@test.com', 'UserPass123');
  await userAgent.get(`/api/reports/${id}`).expect(403);
  await userAgent.patch(`/api/reports/${id}`).send({ title: 'hack' }).expect(403);
  await userAgent.delete(`/api/reports/${id}`).expect(403);
});

test('registration always creates user role', async () => {
  const res = await request(app).post('/api/auth/register').send({
    name: 'Baru',
    email: 'baru@test.com',
    password: 'Password123',
  }).expect(200);
  assert.equal(res.body.user.role, 'user');
});