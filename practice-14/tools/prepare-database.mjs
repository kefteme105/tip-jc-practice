import { readFile } from 'node:fs/promises';
import { Pool } from 'pg';

const connectionString = process.env.DATABASE_URL?.trim();
if (!connectionString) {
  throw new Error('Для подготовки базы требуется DATABASE_URL.');
}

const pool = new Pool({ connectionString, max: 1, connectionTimeoutMillis: 5000 });

try {
  const existing = await pool.query(
    "SELECT to_regclass('public.tasks') AS tasks, to_regclass('public.categories') AS categories",
  );
  if (existing.rows[0].tasks && existing.rows[0].categories) {
    console.log(
      'Учебная схема уже существует. Данные сохранены; DB-тест отдельно сбрасывает учебный набор.',
    );
  } else {
    const schema = await readFile(new URL('../sql/01_schema.sql', import.meta.url), 'utf8');
    const seed = await readFile(new URL('../sql/02_seed.sql', import.meta.url), 'utf8');
    await pool.query(schema);
    await pool.query(seed);
    console.log('Схема и исходные данные PostgreSQL подготовлены.');
  }
} finally {
  await pool.end();
}
