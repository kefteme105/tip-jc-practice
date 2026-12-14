export function createShutdown({ server, pool, logger, timeoutMs = 10000 } = {}) {
  let pending;
  return function shutdown(signal) {
    if (pending) {
      return pending;
    }
    let timer;
    const operation = (async () => {
      await new Promise((resolve, reject) =>
        server.close((error) => (error ? reject(error) : resolve())),
      );
      await pool.end();
      logger.info('shutdown_complete', { signal });
    })();
    const timeout = new Promise((resolve, reject) => {
      timer = setTimeout(() => reject(new Error('Shutdown timeout')), timeoutMs);
    });
    pending = Promise.race([operation, timeout]).finally(() => clearTimeout(timer));
    return pending;
  };
}
