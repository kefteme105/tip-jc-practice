import test from 'node:test';
import assert from 'node:assert/strict';
import { createPool } from '../src/db.js';
import { createPostgresStore } from '../src/store.js';

const connectionString = process.env.DATABASE_URL;
test('вариант 8: завершение сохраняется после переподключения, затем удаление', { skip: !connectionString }, async () => {
  let pool = createPool(connectionString);
  let store = createPostgresStore(pool);
  let id;
  try {
    const created = await store.createTask({ title: 'Хамидов — вариант 8', priority: 'high', categoryId: 2 });
    id = created.id;
    const filters = { completed: false, priority: 'high', categoryId: 2, q: '' };
    assert.ok((await store.listTasks(filters)).some(task => task.id === id));
    await store.updateTask(id, { completed: true });
    assert.ok(!(await store.listTasks(filters)).some(task => task.id === id));
    await pool.end();
    pool = createPool(connectionString);
    store = createPostgresStore(pool);
    const persisted = await store.getTask(id);
    assert.equal(persisted.completed, true);
    assert.equal(persisted.categoryId, 2);
    assert.equal(await store.deleteTask(id), true);
    assert.equal(await store.getTask(id), null);
  } finally {
    if (id) await store.deleteTask(id);
    await pool.end();
  }
});
