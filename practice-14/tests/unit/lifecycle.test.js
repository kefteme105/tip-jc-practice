import test from 'node:test';
import assert from 'node:assert/strict';
import { createShutdown } from '../../src/lifecycle.js';
test('shutdown прекращает приём запросов, закрывает pool и пишет итоговый лог', async () => {
  const calls = [];
  await createShutdown({
    server: {
      close(cb) {
        calls.push('server');
        cb();
      },
    },
    pool: {
      async end() {
        calls.push('pool');
      },
    },
    logger: {
      info() {
        calls.push('log');
      },
    },
  })('SIGTERM');
  assert.deepEqual(calls, ['server', 'pool', 'log']);
});
test('повторный shutdown возвращает тот же promise и не закрывает ресурсы дважды', async () => {
  let closed = 0;
  const stop = createShutdown({
    server: {
      close(cb) {
        closed++;
        cb();
      },
    },
    pool: { async end() {} },
    logger: { info() {} },
  });
  const first = stop('SIGINT');
  assert.equal(stop('SIGTERM'), first);
  await first;
  assert.equal(closed, 1);
});
test('shutdown завершается ошибкой после ограниченного таймаута', async () => {
  const stop = createShutdown({
    server: { close() {} },
    pool: { async end() {} },
    logger: { info() {} },
    timeoutMs: 10,
  });
  await assert.rejects(stop('SIGTERM'), /timeout/);
});
