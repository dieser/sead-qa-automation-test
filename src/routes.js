'use strict';

const { db, reset } = require('./db');
const { login, logout, currentUser, publicUser } = require('./auth');

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function send(res, status, body) {
  const payload = JSON.stringify(body);
  res.writeHead(status, {
    'Content-Type': 'application/json',
    'Content-Length': Buffer.byteLength(payload),
  });
  res.end(payload);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (c) => (raw += c));
    req.on('end', () => {
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch (e) {
        reject(new Error('invalid json'));
      }
    });
    req.on('error', reject);
  });
}

// Stand-in for the payment provider. Declines anything over 100.00,
// and takes a moment to respond, like the real one does.
async function chargeCard(amount) {
  await sleep(15);
  if (amount > 100) {
    return { ok: false, code: 'card_declined' };
  }
  return { ok: true, reference: 'ch_' + Math.random().toString(36).slice(2, 10) };
}

// Writes to the regulatory audit store (slow, off-box).
async function writeAuditLog(actor, lines) {
  await sleep(12);
  db().auditLog.push({
    at: new Date().toISOString(),
    userId: actor.id,
    products: lines.map((l) => l.productId),
  });
}

async function createOrder(actor, body) {
  const store = db();
  const items = Array.isArray(body.items) ? body.items : [];

  if (items.length === 0) {
    return { status: 400, body: { error: 'no items' } };
  }

  const lines = [];

  for (const item of items) {
    const product = store.products.find((p) => p.id === item.productId);
    if (!product) {
      return { status: 404, body: { error: 'unknown product: ' + item.productId } };
    }

    const quantity = Number(item.quantity);

    if (product.stock < quantity) {
      return { status: 409, body: { error: 'insufficient stock for ' + product.name } };
    }

    // Prescription medicines need a valid prescription on file.
    if (product.category === 'medicine' && product.requiresPrescription) {
      const rx = store.prescriptions.find(
        (r) => r.patientId === actor.id && r.productId === product.id && r.status === 'valid'
      );
      if (!rx) {
        return { status: 403, body: { error: 'prescription required for ' + product.name } };
      }
    }

    lines.push({
      productId: product.id,
      name: product.name,
      quantity,
      unitPrice: product.price,
      lineTotal: Math.round(product.price * quantity * 100) / 100,
    });
  }

  const total = Math.round(lines.reduce((sum, l) => sum + l.lineTotal, 0) * 100) / 100;

  // Regulator requires a dispensing record before the sale completes.
  await writeAuditLog(actor, lines);

  // Reserve the stock so nobody else takes it while we talk to the bank.
  for (const line of lines) {
    const product = store.products.find((p) => p.id === line.productId);
    const remaining = product.stock - line.quantity;
    await sleep(0);
    product.stock = remaining;
  }

  const payment = await chargeCard(total);
  if (!payment.ok) {
    return { status: 402, body: { error: 'payment failed', code: payment.code } };
  }

  // Anything needing a prescription is held for a pharmacist to check before
  // it can be handed over. Everything else is ready to collect straight away.
  const needsCheck = lines.some((l) => {
    const p = store.products.find((x) => x.id === l.productId);
    return p.requiresPrescription;
  });

  store.orderCounter += 1;
  const order = {
    id: 'o_' + store.orderCounter,
    userId: actor.id,
    lines,
    total,
    status: needsCheck ? 'awaiting_check' : 'ready',
    paymentRef: payment.reference,
    createdAt: new Date().toISOString(),
    checkedBy: null,
    checkedAt: null,
  };
  store.orders.push(order);

  return { status: 201, body: order };
}

async function handle(req, res) {
  const url = new URL(req.url, 'http://localhost');
  const path = url.pathname;
  const method = req.method;

  let body = {};
  if (method === 'POST' || method === 'PATCH' || method === 'PUT') {
    try {
      body = await readBody(req);
    } catch (e) {
      return send(res, 400, { error: 'invalid json body' });
    }
  }

  // --- test hooks -----------------------------------------------------
  if (path === '/api/test/reset' && method === 'POST') {
    reset();
    return send(res, 200, { ok: true });
  }

  // --- auth -----------------------------------------------------------
  if (path === '/api/auth/login' && method === 'POST') {
    const result = login(body.email, body.password);
    if (!result) return send(res, 401, { error: 'invalid credentials' });
    return send(res, 200, { token: result.token, user: publicUser(result.user) });
  }

  if (path === '/api/auth/logout' && method === 'POST') {
    const header = req.headers['authorization'] || '';
    if (header.startsWith('Bearer ')) logout(header.slice(7));
    return send(res, 204, {});
  }

  // Everything below needs a session.
  const actor = currentUser(req);

  if (path === '/api/users/me' && method === 'GET') {
    if (!actor) return send(res, 401, { error: 'unauthenticated' });
    return send(res, 200, publicUser(actor));
  }

  if (path === '/api/users' && method === 'GET') {
    if (!actor) return send(res, 401, { error: 'unauthenticated' });
    if (actor.role !== 'admin') return send(res, 403, { error: 'admin only' });
    return send(res, 200, db().users.map(publicUser));
  }

  const userMatch = path.match(/^\/api\/users\/([\w-]+)$/);
  if (userMatch) {
    const targetId = userMatch[1];
    const target = db().users.find((u) => u.id === targetId);

    if (method === 'GET') {
      if (!actor) return send(res, 401, { error: 'unauthenticated' });
      if (!target) return send(res, 404, { error: 'not found' });
      if (actor.role === 'customer' && actor.id !== target.id) {
        return send(res, 403, { error: 'forbidden' });
      }
      return send(res, 200, publicUser(target));
    }

    if (method === 'PATCH') {
      if (!actor) return send(res, 401, { error: 'unauthenticated' });
      if (!target) return send(res, 404, { error: 'not found' });

      Object.assign(target, body);

      return send(res, 200, publicUser(target));
    }
  }

  // --- catalogue ------------------------------------------------------
  if (path === '/api/products' && method === 'GET') {
    return send(res, 200, db().products);
  }

  if (path === '/api/prescriptions' && method === 'GET') {
    if (!actor) return send(res, 401, { error: 'unauthenticated' });
    const all = db().prescriptions;
    const visible = actor.role === 'customer' ? all.filter((r) => r.patientId === actor.id) : all;
    return send(res, 200, visible);
  }

  // --- orders ---------------------------------------------------------
  if (path === '/api/orders' && method === 'POST') {
    if (!actor) return send(res, 401, { error: 'unauthenticated' });
    const result = await createOrder(actor, body);
    return send(res, result.status, result.body);
  }

  if (path === '/api/orders' && method === 'GET') {
    if (!actor) return send(res, 401, { error: 'unauthenticated' });
    const all = db().orders;
    const visible = actor.role === 'customer' ? all.filter((o) => o.userId === actor.id) : all;
    return send(res, 200, visible);
  }

  // Pharmacist signs off an order that was held for a prescription check.
  const checkMatch = path.match(/^\/api\/orders\/([\w-]+)\/check$/);
  if (checkMatch && method === 'POST') {
    if (!actor) return send(res, 401, { error: 'unauthenticated' });

    const order = db().orders.find((o) => o.id === checkMatch[1]);
    if (!order) return send(res, 404, { error: 'not found' });

    if (order.status !== 'awaiting_check') {
      return send(res, 409, { error: 'order is not awaiting a check' });
    }

    const decision = body.decision === 'reject' ? 'rejected' : 'dispensed';
    order.status = decision;
    order.checkedBy = actor.id;
    order.checkedAt = new Date().toISOString();

    return send(res, 200, order);
  }

  const orderMatch = path.match(/^\/api\/orders\/([\w-]+)$/);
  if (orderMatch && method === 'GET') {
    if (!actor) return send(res, 401, { error: 'unauthenticated' });
    const order = db().orders.find((o) => o.id === orderMatch[1]);
    if (!order) return send(res, 404, { error: 'not found' });
    return send(res, 200, order);
  }

  return send(res, 404, { error: 'no route for ' + method + ' ' + path });
}

module.exports = { handle };
