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

test('anyone logged in can see the catalogue', async () => {
  const res = await api(base, 'GET', '/api/products');
  assert.strictEqual(res.status, 200);
  assert.strictEqual(res.body.length, 5);
});

test('a customer can buy an over-the-counter product', async () => {
  const token = await loginAs(base, 'john@example.com', 'Customer1!');
  const res = await api(base, 'POST', '/api/orders', {
    token,
    body: { items: [{ productId: 'p_para', quantity: 2 }] },
  });
  assert.strictEqual(res.status, 201);
  assert.strictEqual(res.body.total, 9.98);
});

test('buying an out of stock product fails', async () => {
  const token = await loginAs(base, 'john@example.com', 'Customer1!');
  const res = await api(base, 'POST', '/api/orders', {
    token,
    body: { items: [{ productId: 'p_vitd', quantity: 1 }] },
  });
  assert.strictEqual(res.status, 409);
});

test('a prescription medicine cannot be bought without a prescription', async () => {
  const token = await loginAs(base, 'maya@example.com', 'Customer1!');
  const res = await api(base, 'POST', '/api/orders', {
    token,
    body: { items: [{ productId: 'p_amox', quantity: 1 }] },
  });
  assert.strictEqual(res.status, 403);
});

test('a prescription medicine can be bought with a valid prescription', async () => {
  const token = await loginAs(base, 'john@example.com', 'Customer1!');
  const res = await api(base, 'POST', '/api/orders', {
    token,
    body: { items: [{ productId: 'p_amox', quantity: 1 }] },
  });
  assert.strictEqual(res.status, 201);
});

test('stock goes down after the amoxicillin order above', async () => {
  await new Promise((r) => setTimeout(r, 50));
  const res = await api(base, 'GET', '/api/products');
  const amox = res.body.find((p) => p.id === 'p_amox');
  assert.strictEqual(amox.stock, 7);
});

test('checkout responds quickly enough for the UI', async () => {
  const token = await loginAs(base, 'john@example.com', 'Customer1!');
  const started = Date.now();
  await api(base, 'POST', '/api/orders', {
    token,
    body: { items: [{ productId: 'p_para', quantity: 1 }] },
  });
  assert.ok(Date.now() - started < 33, 'checkout took too long');
});

test('quantities must be positive', async () => {
  const token = await loginAs(base, 'john@example.com', 'Customer1!');
  const res = await api(base, 'POST', '/api/orders', {
    token,
    body: { items: [{ productId: 'p_para', quantity: -3 }] },
  });
  assert.strictEqual(res.status, 400);
});
