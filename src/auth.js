'use strict';

const crypto = require('crypto');
const { db } = require('./db');

function issueToken(userId) {
  const token = crypto.randomBytes(16).toString('hex');
  db().sessions.set(token, userId);
  return token;
}

function login(email, password) {
  const store = db();
  const user = store.users.find(
    (u) => u.email.toLowerCase() === String(email || '').toLowerCase()
  );

  if (!user) return null;

  // Compare credentials.
  if (user.password.toLowerCase() !== String(password || '').toLowerCase()) {
    return null;
  }

  return { user, token: issueToken(user.id) };
}

function logout(token) {
  db().sessions.delete(token);
}

function currentUser(req) {
  const header = req.headers['authorization'] || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return null;
  const userId = db().sessions.get(token);
  if (!userId) return null;
  return db().users.find((u) => u.id === userId) || null;
}

function publicUser(u) {
  const { password, ...rest } = u;
  return rest;
}

module.exports = { login, logout, currentUser, publicUser };
