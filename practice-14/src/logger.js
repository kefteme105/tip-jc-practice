import { randomUUID } from 'node:crypto';
const levels = { debug: 0, info: 1, warn: 2, error: 3 };
const secrets = new Set(['password', 'authorization', 'cookie', 'connectionstring']);
function redact(value) {
  if (Array.isArray(value)) {
    return value.map(redact);
  }
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [
        key,
        secrets.has(key.toLowerCase()) ? '[REDACTED]' : redact(item),
      ]),
    );
  }
  return value;
}
export function createLogger({
  level = 'info',
  output = (line) => process.stdout.write(line),
  clock = () => new Date().toISOString(),
} = {}) {
  if (!Object.hasOwn(levels, level)) {
    throw new TypeError('Unknown log level');
  }
  return Object.fromEntries(
    Object.keys(levels).map((name) => [
      name,
      (event, fields = {}) => {
        if (levels[name] < levels[level]) {
          return;
        }
        output(
          JSON.stringify({ ...redact(fields), timestamp: clock(), level: name, event }) + '\n',
        );
      },
    ]),
  );
}
export function requestLogger({
  logger,
  createRequestId = randomUUID,
  clock = () => performance.now(),
  slowRequestMs = 1000,
} = {}) {
  return (req, res, next) => {
    const started = clock();
    const requestId = createRequestId();
    res.setHeader('X-Request-Id', requestId);
    res.once('finish', () => {
      const fields = {
        requestId,
        method: req.method,
        path: req.originalUrl.split('?')[0],
        status: res.statusCode,
        durationMs: Math.max(0, clock() - started),
      };
      logger.info('http_request', fields);
      if (fields.durationMs >= slowRequestMs) {
        logger.warn('slow_request', fields);
      }
    });
    next();
  };
}
