# История изменений

## 1.0.0

### Добавлено

- liveness/readiness endpoints, request id, JSON-логи, Docker, Compose и CI;
- событие `slow_request` уровня warn как дополнительная возможность.

### Изменено

- API использует PostgreSQL store и проверяемую конфигурацию окружения;
- SIGINT/SIGTERM закрывают HTTP-сервер и pool.

### Исправлено

- секреты скрываются в логах, query string не записывается;
- shutdown ограничен таймаутом и идемпотентен.
