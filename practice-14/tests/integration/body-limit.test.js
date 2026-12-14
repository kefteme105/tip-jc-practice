import test from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../../src/app.js';
import { readConfig } from '../../src/config.js';
import { createFakeStore } from '../support/fake-store.js';
import { startServer, request } from '../support/http.js';

test('вариант 8: конфигурационный JSON-предел возвращает 413 без записи', async () => {
  const config = readConfig({ DATABASE_URL: 'postgresql://test', JSON_BODY_LIMIT_BYTES: '64' });
  assert.equal(config.jsonBodyLimitBytes, 64);
  const store = createFakeStore();
  const running = await startServer(createApp({ store, ...config }));
  const options = (body) => ({
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  try {
    const before = (await request(running.origin, '/api/tasks')).body.meta.total;
    const large = await request(
      running.origin,
      '/api/tasks',
      options({ title: 'я'.repeat(80), priority: 'high', categoryId: 2 }),
    );
    assert.equal(large.response.status, 413);
    assert.equal((await request(running.origin, '/api/tasks')).body.meta.total, before);
    const small = await request(
      running.origin,
      '/api/tasks',
      options({ title: 'OK', priority: 'high', categoryId: 2 }),
    );
    assert.equal(small.response.status, 201);
  } finally {
    await running.close();
  }
});

test('JSON_BODY_LIMIT_BYTES отклоняет неверные пределы', () => {
  for (const limit of [
    '0',
    '-1',
    '1.5',
    'abc',
    '999999999999999999999',
    '10485761',
    ' 64',
    '064',
  ]) {
    assert.throws(
      () => readConfig({ DATABASE_URL: 'postgresql://test', JSON_BODY_LIMIT_BYTES: limit }),
      /JSON_BODY_LIMIT_BYTES/,
    );
  }
  assert.equal(readConfig({ DATABASE_URL: 'postgresql://test' }).jsonBodyLimitBytes, 16384);
});
