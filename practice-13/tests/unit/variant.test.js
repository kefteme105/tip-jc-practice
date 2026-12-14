import test from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../../src/app.js';
import { createFakeStore } from '../support/fake-store.js';
import { startServer, request } from '../support/http.js';

test('вариант 8: PATCH возвращает 404 при удалении между GET и UPDATE', async () => {
  const store = createFakeStore();
  let updates = 0;
  store.updateTask = async () => {
    updates += 1;
    return null;
  };
  const running = await startServer(createApp({ store }));
  try {
    const result = await request(running.origin, '/api/tasks/4', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ completed: true }),
    });
    assert.equal(updates, 1);
    assert.equal(result.response.status, 404);
    assert.equal(result.body.error.code, 'TASK_NOT_FOUND');
    assert.equal(result.body.error.details.id, 4);
  } finally {
    await running.close();
  }
});
