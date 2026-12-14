import test from 'node:test';
import assert from 'node:assert/strict';
import { readConfig } from '../../src/config.js';
const base = { DATABASE_URL: 'postgresql://example' };
test('readConfig читает API_HOST и отклоняет пробельное значение', () => {
  assert.equal(readConfig({ ...base, API_HOST: '0.0.0.0' }).host, '0.0.0.0');
  for (const API_HOST of ['', ' ', 'a b', 'a'.repeat(256)]) {
    assert.throws(() => readConfig({ ...base, API_HOST }), /API_HOST/);
  }
});
test('readConfig применяет безопасные значения NODE_ENV, LOG_LEVEL и RELEASE_VERSION', () => {
  const c = readConfig(base);
  assert.equal(c.environment, 'development');
  assert.equal(c.logLevel, 'info');
  assert.equal(c.releaseVersion, '0.0.0-local');
  assert.equal(c.host, '127.0.0.1');
});
test('readConfig отклоняет неизвестные environment, log level и release version', () => {
  for (const item of [
    { NODE_ENV: 'x' },
    { LOG_LEVEL: 'x' },
    { RELEASE_VERSION: 'a b' },
    { SLOW_REQUEST_MS: '-1' },
  ]) {
    assert.throws(() => readConfig({ ...base, ...item }));
  }
});
test('readConfig запрещает ENABLE_DEBUG_RESET в production', () => {
  assert.throws(
    () => readConfig({ ...base, NODE_ENV: 'production', ENABLE_DEBUG_RESET: 'true' }),
    /ENABLE_DEBUG_RESET/,
  );
  assert.equal(readConfig({ ...base, NODE_ENV: 'production' }).enableDebugReset, false);
});
