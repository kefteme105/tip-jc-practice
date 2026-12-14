function parsePort(raw) {
  if (!/^\d+$/.test(raw)) {
    throw new Error('API_PORT должен быть целым числом от 1024 до 65535.');
  }
  const port = Number(raw);
  if (!Number.isInteger(port) || port < 1024 || port > 65535) {
    throw new Error('API_PORT должен быть целым числом от 1024 до 65535.');
  }
  return port;
}

function parseBoolean(raw, name) {
  if (raw === undefined) {
    return false;
  }
  if (raw === 'true') {
    return true;
  }
  if (raw === 'false') {
    return false;
  }
  throw new Error(`${name} должен быть true или false.`);
}

export function readConfig(env = process.env) {
  const connectionString = env.DATABASE_URL?.trim();
  if (!connectionString) {
    throw new Error('Не задан DATABASE_URL. Создайте .env по образцу .env.example.');
  }
  const host = env.API_HOST ?? '127.0.0.1';
  const environment = env.NODE_ENV ?? 'development';
  const logLevel = env.LOG_LEVEL ?? 'info';
  const releaseVersion = env.RELEASE_VERSION ?? '0.0.0-local';
  const enableDebugReset = parseBoolean(env.ENABLE_DEBUG_RESET, 'ENABLE_DEBUG_RESET');
  const slowRequestMs = Number(env.SLOW_REQUEST_MS ?? '1000');
  if (!host || /\s/.test(host) || host.length > 255) {
    throw new Error('Invalid API_HOST');
  }
  if (!['development', 'test', 'production'].includes(environment)) {
    throw new Error('Invalid NODE_ENV');
  }
  if (!['debug', 'info', 'warn', 'error'].includes(logLevel)) {
    throw new Error('Invalid LOG_LEVEL');
  }
  if (!/^[A-Za-z0-9._-]{1,64}$/.test(releaseVersion)) {
    throw new Error('Invalid RELEASE_VERSION');
  }
  if (environment === 'production' && enableDebugReset) {
    throw new Error('ENABLE_DEBUG_RESET forbidden in production');
  }
  if (!Number.isFinite(slowRequestMs) || slowRequestMs <= 0) {
    throw new Error('Invalid SLOW_REQUEST_MS');
  }
  const rawBodyLimit = env.JSON_BODY_LIMIT_BYTES ?? '16384';
  const jsonBodyLimitBytes = Number(rawBodyLimit);
  if (
    !/^[1-9]\d*$/.test(rawBodyLimit) ||
    !Number.isSafeInteger(jsonBodyLimitBytes) ||
    jsonBodyLimitBytes > 10485760
  ) {
    throw new Error('Invalid JSON_BODY_LIMIT_BYTES');
  }
  return {
    jsonBodyLimitBytes,
    host,
    environment,
    logLevel,
    releaseVersion,
    slowRequestMs,
    port: parsePort(env.API_PORT ?? '5505'),
    connectionString,
    enableDebugReset,
  };
}
