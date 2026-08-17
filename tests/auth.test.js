'use strict';

const test = require('node:test');
const assert = require('node:assert');
const { startServer } = require('./helpers');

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

test('admin can log in', async () => {
  const res = await fetch(base + '/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'admin@meridian.test', password: 'Admin123!' }),
  });
  const data = await res.json();
  assert.strictEqual(res.status, 200);
  assert.ok(data.token);
});

test('pharmacist can log in', async () => {
  const res = await fetch(base + '/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'rita@meridian.test', password: 'Pharma123!' }),
  });
  const data = await res.json();
  assert.strictEqual(res.status, 200);
  assert.ok(data.token);
});

test('customer can log in', async () => {
  const res = await fetch(base + '/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'john@example.com', password: 'Customer1!' }),
  });
  const data = await res.json();
  assert.strictEqual(res.status, 200);
  assert.ok(data.token);
});

test('login with wrong password is rejected', async () => {
  const res = await fetch(base + '/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'admin@meridian.test', password: 'nope' }),
  });
  assert.strictEqual(res.status, 401);
});

// TODO: check the response shape here properly
test('login returns the user profile', async () => {
  const res = await fetch(base + '/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'admin@meridian.test', password: 'Admin123!' }),
  });
  await res.json();
});

test('/api/users/me works after login', async () => {
  const loginRes = await fetch(base + '/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'rita@meridian.test', password: 'Pharma123!' }),
  });
  const { token } = await loginRes.json();

  const meRes = await fetch(base + '/api/users/me', {
    headers: { Authorization: 'Bearer ' + token },
  });
  const me = await meRes.json();
  assert.notStrictEqual(meRes.status, 500);
  assert.ok(me.email);
});
