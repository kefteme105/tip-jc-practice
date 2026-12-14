import test from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { createLogger, requestLogger } from '../../src/logger.js';
test('logger пишет одну JSON-запись с обязательными полями', () => {
  const lines = [];
  const logger = createLogger({ output: (s) => lines.push(s), clock: () => 'now' });
  logger.info('test', { value: 1 });
  assert.equal(lines.length, 1);
  assert.deepEqual(JSON.parse(lines[0]), {
    value: 1,
    timestamp: 'now',
    level: 'info',
    event: 'test',
  });
  assert.ok(lines[0].endsWith('\n'));
});
test('logger отбрасывает события ниже настроенного уровня', () => {
  const lines = [];
  const logger = createLogger({ level: 'warn', output: (s) => lines.push(s) });
  logger.debug('a');
  logger.info('b');
  logger.warn('c');
  logger.error('d');
  assert.deepEqual(
    lines.map((s) => JSON.parse(s).event),
    ['c', 'd'],
  );
  assert.throws(() => createLogger({ level: 'bad' }));
});
test('logger скрывает password, authorization, cookie и connectionString', () => {
  const lines = [];
  const logger = createLogger({ output: (s) => lines.push(s) });
  logger.info('test', {
    Password: 'secret',
    nested: { AUTHORIZATION: 'secret', cookie: 'secret' },
    list: [{ connectionString: 'secret' }],
  });
  assert.doesNotMatch(lines[0], /secret/);
  assert.equal(JSON.parse(lines[0]).list[0].connectionString, '[REDACTED]');
});
function simulate(duration, threshold) {
  const logs = [];
  const headers = {};
  let time = 0;
  const res = new EventEmitter();
  res.statusCode = 201;
  res.setHeader = (k, v) => {
    headers[k] = v;
  };
  const logger = createLogger({ output: (s) => logs.push(JSON.parse(s)) });
  let next = false;
  requestLogger({
    logger,
    createRequestId: () => 'abc',
    clock: () => time,
    slowRequestMs: threshold,
  })({ method: 'POST', originalUrl: '/api/tasks?secret=x' }, res, () => {
    next = true;
  });
  time = duration;
  res.emit('finish');
  return { logs, headers, next };
}
test('requestLogger возвращает X-Request-Id и фиксирует метод, путь, статус и durationMs', () => {
  const { logs, headers, next } = simulate(4, 100);
  assert.equal(next, true);
  assert.equal(headers['X-Request-Id'], 'abc');
  assert.equal(logs.length, 1);
  assert.equal(logs[0].path, '/api/tasks');
  assert.equal(logs[0].durationMs, 4);
  assert.equal(logs[0].status, 201);
  assert.equal(logs[0].method, 'POST');
});
test('медленный запрос пишет отдельное событие warn на границе порога', () => {
  const { logs } = simulate(10, 10);
  assert.equal(logs.length, 2);
  assert.equal(logs[1].event, 'slow_request');
  assert.equal(logs[1].level, 'warn');
  assert.equal(logs[1].requestId, logs[0].requestId);
  assert.equal(simulate(9, 10).logs.length, 1);
});
