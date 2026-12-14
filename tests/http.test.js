import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { createApp } from '../server/app.js';

const pool = { query: async () => ({ rows: [] }) };
const app = createApp({ pool, jwtSecret: 'test-secret-that-is-long-enough-for-jwt', corsOrigin: 'http://localhost:3000' });
const server = app.listen(0);
const url = `http://127.0.0.1:${server.address().port}`;
after(() => new Promise(resolve => server.close(resolve)));

test('health и ограниченный список статических файлов', async () => {
  assert.equal((await fetch(`${url}/api/health`)).status, 200);
  assert.equal((await fetch(`${url}/`)).status, 200);
  assert.equal((await fetch(`${url}/app.js`)).status, 200);
  assert.equal((await fetch(`${url}/styles.css`)).status, 200);
  for (const path of ['/server/app.js', '/package.json', '/db/init/001_schema.sql', '/.env']) {
    assert.equal((await fetch(`${url}${path}`)).status, 404, path);
  }
});

test('ошибки JSON, авторизации и заголовки безопасности', async () => {
  const invalid = await fetch(`${url}/api/auth/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{' });
  assert.equal(invalid.status, 400);
  assert.equal(invalid.headers.get('x-content-type-options'), 'nosniff');
  const large = await fetch(`${url}/api/auth/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ padding: 'x'.repeat(33000) }) });
  assert.equal(large.status, 413);
  assert.equal((await fetch(`${url}/api/dashboard`)).status, 401);
});

test('CORS допускает свой origin и отклоняет посторонний', async () => {
  const headers = origin => ({ Origin: origin, 'Access-Control-Request-Method': 'POST' });
  const same = await fetch(`${url}/api/auth/login`, { method: 'OPTIONS', headers: headers(url) });
  assert.equal(same.status, 204);
  assert.equal(same.headers.get('access-control-allow-origin'), url);
  assert.equal((await fetch(`${url}/api/auth/login`, { method: 'OPTIONS', headers: headers('https://attacker.example') })).status, 403);
});

test('ограничение попыток входа', async () => {
  let response;
  for (let i = 0; i < 21; i++) response = await fetch(`${url}/api/auth/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
  assert.equal(response.status, 429);
});

test('за одним доверенным прокси лимиты клиентов разделены', async () => {
  const proxied = createApp({ pool, jwtSecret: 'test-secret-that-is-long-enough-for-jwt', corsOrigin: 'http://localhost:3000' });
  proxied.set('trust proxy', 1);
  const proxyServer = proxied.listen(0);
  const endpoint = `http://127.0.0.1:${proxyServer.address().port}/api/auth/login`;
  try {
    const request = ip => fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Forwarded-For': ip }, body: '{}' });
    for (let i = 0; i < 20; i++) assert.equal((await request('198.51.100.1')).status, 400);
    assert.equal((await request('198.51.100.1')).status, 429);
    assert.equal((await request('198.51.100.2')).status, 400);
  } finally {
    await new Promise(resolve => proxyServer.close(resolve));
  }
});
