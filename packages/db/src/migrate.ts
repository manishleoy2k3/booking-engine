import { migrate } from 'drizzle-orm/postgres-js/migrator';
import postgres from 'postgres';
import { drizzle } from 'drizzle-orm/postgres-js';

const url =
  process.env.DATABASE_URL ??
  'postgresql://booking:booking_dev_password@localhost:5432/booking_engine';

async function main() {
  const sql = postgres(url, { max: 1 });
  const db = drizzle(sql);
  console.log('Running PostgreSQL migrations...');
  await migrate(db, { migrationsFolder: './drizzle' });
  console.log('Migrations complete.');
  await sql.end();
}

main().catch((err) => {
  console.error('Migration failed:', err);
  process.exit(1);
});
