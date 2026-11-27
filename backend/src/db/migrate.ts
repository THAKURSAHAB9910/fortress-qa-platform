import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { getDbInstance, queryRaw, execRaw } from './client.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export async function runMigrations() {
  console.log('[MIGRATE] Initializing database and running schema migrations...');
  await getDbInstance();

  let schemaPath = path.resolve(__dirname, 'schema.sql');
  if (!fs.existsSync(schemaPath)) {
    schemaPath = path.resolve(__dirname, '../../src/db/schema.sql');
  }
  const sql = fs.readFileSync(schemaPath, 'utf-8');

  // Split and run commands or execute block
  try {
    await execRaw(sql);
    console.log('[MIGRATE] Schema migrations & Row-Level Security policies applied successfully.');
  } catch (err) {
    console.error('[MIGRATE] Migration error:', err);
    throw err;
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  runMigrations()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}
