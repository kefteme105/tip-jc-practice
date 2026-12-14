import test from 'node:test';
import assert from 'node:assert/strict';
import { fixture } from './support/http.js';

test('вариант 8: POST → GET → PATCH → GET → DELETE', async t => {
  const { base } = await fixture(t);
  const request = async (path, method = 'GET', body) => {
    const response = await fetch(base + path, { method,
      ...(body ? { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {}) });
    return { status: response.status, body: response.status === 204 ? null : await response.json() };
  };
  const created = await request('/tasks', 'POST', { title: 'Хамидов — вариант 8', priority: 'high', categoryId: 2 });
  assert.equal(created.status, 201);
  const id = created.body.data.id;
  const filter = '/tasks?completed=false&priority=high&categoryId=2';
  assert.ok((await request(filter)).body.data.some(task => task.id === id));
  assert.equal((await request('/tasks/' + id, 'PATCH', { completed: true })).status, 200);
  assert.ok(!(await request(filter)).body.data.some(task => task.id === id));
  assert.equal((await request('/tasks/' + id)).body.data.completed, true);
  assert.equal((await request('/tasks/' + id, 'PATCH', { title: ' ' })).status, 400);
  assert.equal((await request('/tasks/' + id)).body.data.completed, true);
  assert.equal((await request('/tasks/' + id, 'DELETE')).status, 204);
  assert.equal((await request('/tasks/' + id)).status, 404);
});
