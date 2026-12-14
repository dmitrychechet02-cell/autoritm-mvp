import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createRuntime } from '../server/runtime.js';

const database = 'postgresql://test:test@localhost:5432/test';
const secret = 'test-secret-that-is-long-enough-for-jwt';

test('runtime требует настройки базы и достаточно длинный секрет', () => {
  assert.throws(() => createRuntime({ JWT_SECRET: secret }), /DATABASE_URL/);
  assert.throws(() => createRuntime({ DATABASE_URL: database, JWT_SECRET: 'short' }), /JWT_SECRET/);
  assert.throws(() => createRuntime({ DATABASE_URL: database, JWT_SECRET: secret, TRUST_PROXY_HOPS: '0' }), /TRUST_PROXY_HOPS/);
});

test('Vercel entry экспортирует приложение без открытия порта', async () => {
  process.env.DATABASE_URL = database;
  process.env.JWT_SECRET = secret;
  const { default: app } = await import('../index.js');
  assert.equal(typeof app, 'function');
  const server = app.listen(0);
  try {
    const response = await fetch(`http://127.0.0.1:${server.address().port}/`);
    assert.equal(response.status, 200);
    assert.match(await response.text(), /АвтоРитм/);
  } finally {
    await new Promise(resolve => server.close(resolve));
  }
});
