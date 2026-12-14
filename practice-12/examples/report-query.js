import { buildListTasksQuery } from '../src/query-builders.js';
import { createPool } from '../src/db.js';
const query = buildListTasksQuery({ completed: false });
console.log('Фильтр:', { completed: false });
console.log('SQL:\n' + query.text);
console.log('Параметры:', query.values);
if (!process.env.DATABASE_URL) {
  throw new Error('Укажите DATABASE_URL для подключения к PostgreSQL.');
}
const pool = createPool(process.env.DATABASE_URL);
try {
  const result = await pool.query(query);
  console.log('Результат запроса:');
  console.table(result.rows);
} finally {
  await pool.end();
}
