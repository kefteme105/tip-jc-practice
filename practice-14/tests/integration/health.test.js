import test from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../../src/app.js';
import { startServer, request } from '../support/http.js';
async function run(store, callback) {
  const running = await startServer(createApp({ store, releaseVersion: '1.0.0' }));
  try {
    await callback(running.origin);
  } finally {
    await running.close();
  }
}
test('GET /health/live отвечает 200 без обращения к PostgreSQL', async () => {
  await run(
    {
      ping() {
        throw new Error('must not be called');
      },
    },
    async (origin) => {
      const r = await request(origin, '/health/live');
      assert.equal(r.response.status, 200);
      assert.deepEqual(r.body, { status: 'ok' });
    },
  );
});
test('GET /health/ready отвечает 200 и сообщает версию при доступной базе', async () => {
  await run(
    {
      async ping() {
        return true;
      },
    },
    async (origin) => {
      const r = await request(origin, '/health/ready');
      assert.equal(r.response.status, 200);
      assert.deepEqual(r.body, { status: 'ready', version: '1.0.0' });
    },
  );
});
test('GET /health/ready отвечает 503 без внутренних деталей при отказе базы', async () => {
  for (const ping of [
    async () => false,
    async () => {
      throw new Error('SECRET');
    },
  ]) {
    await run({ ping }, async (origin) => {
      const r = await request(origin, '/health/ready');
      assert.equal(r.response.status, 503);
      assert.deepEqual(r.body, { status: 'not_ready', version: '1.0.0' });
    });
  }
});
