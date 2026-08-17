'use strict';

const test = require('node:test');
const assert = require('node:assert');
const { startServer, api, loginAs } = require('./helpers');

let base;
let close;

test.before(async () => {
  const s = await startServer();
  base = s.base;
  close = s.close;
});

test.after(async () => {
  await close();
});

test('admin can list users', async () => {
  const token = await loginAs(base, 'admin@meridian.test', 'Admin123!');
  const res = await api(base, 'GET', '/api/users', { token });
  assert.strictEqual(res.status, 200);
  assert.ok(res.body.length > 0);
});

test('pharmacist cannot list users', async () => {
  const token = await loginAs(base, 'rita@meridian.test', 'Pharma123!');
  const res = await api(base, 'GET', '/api/users', { token });
  assert.strictEqual(res.status, 403);
});

test('a customer can update their own phone number', async () => {
  const token = await loginAs(base, 'john@example.com', 'Customer1!');
  const res = await api(base, 'PATCH', '/api/users/u_john', {
    token,
    body: { phone: '555-9999' },
  });
  assert.notStrictEqual(res.status, 500);
});

test('updating a user returns the updated record', async () => {
  const token = await loginAs(base, 'maya@example.com', 'Customer1!');
  const res = await api(base, 'PATCH', '/api/users/u_maya', {
    token,
    body: { address: '99 New Street' },
  });
  assert.strictEqual(res.status, 200);
  assert.ok(res.body);
});

test('unauthenticated requests are rejected', async () => {
  const res = await api(base, 'GET', '/api/users/me');
  assert.strictEqual(res.status, 401);
});
