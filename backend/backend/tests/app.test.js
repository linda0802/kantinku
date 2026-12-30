'use strict';

process.env.NODE_ENV = 'test';

const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const app = require('../src/app');

function requestJson(server, method, reqPath, body = null, headers = {}) {
  const { port } = server.address();
  return new Promise((resolve, reject) => {
    const payload = typeof body === 'string'
      ? body
      : (body !== null ? JSON.stringify(body) : null);

    const req = http.request(
      {
        hostname: '127.0.0.1',
        port,
        path: reqPath,
        method,
        headers: {
          ...(payload !== null ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(payload) } : {}),
          ...headers,
        },
      },
      (res) => {
        let raw = '';
        res.on('data', (chunk) => { raw += chunk; });
        res.on('end', () => {
          try {
            resolve({ status: res.statusCode, body: JSON.parse(raw) });
          } catch (err) {
            reject(new Error(`Invalid JSON response (${res.statusCode}): ${raw}`));
          }
        });
      }
    );
    req.on('error', reject);
    if (payload !== null) req.write(payload);
    req.end();
  });
}

test('Express app wires routes, validation, auth guard, invalid JSON, and 404 envelope properly', async (t) => {
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise((resolve) => server.close(resolve)));

  const r404 = await requestJson(server, 'GET', '/api/v1/tidak-ada');
  assert.equal(r404.status, 404);
  assert.equal(r404.body.success, false);
  assert.equal(r404.body.error.code, 'ROUTE_NOT_FOUND');

  const r401 = await requestJson(server, 'GET', '/api/v1/dashboard');
  assert.equal(r401.status, 401);
  assert.equal(r401.body.error.code, 'TOKEN_MISSING');

  const r401Settings = await requestJson(server, 'GET', '/api/v1/settings/users');
  assert.equal(r401Settings.status, 401);

  const rLoginEmpty = await requestJson(server, 'POST', '/api/v1/auth/login', {});
  assert.equal(rLoginEmpty.status, 400);
  assert.equal(rLoginEmpty.body.error.code, 'VALIDATION_ERROR');

  const rInvalidJson = await requestJson(server, 'POST', '/api/v1/auth/login', '{bad json');
  assert.equal(rInvalidJson.status, 400);
  assert.equal(rInvalidJson.body.error.code, 'INVALID_JSON');
});
