import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import pg from 'pg';
import { DATABASE_URL } from './env.js';

// A new database every run, so a schema change never meets old rows. env.js
// has already refused any name but the one made for these tests.
async function recreateDatabase() {
  const url = new URL(DATABASE_URL);
  const name = url.pathname.slice(1);
  url.pathname = '/postgres'; // a database cannot be dropped from inside itself

  const client = new pg.Client({ connectionString: url.href });
  await client.connect();
  try {
    await client.query(`drop database if exists ${name} with (force)`);
    await client.query(`create database ${name}`);
  } finally {
    await client.end();
  }
}

// Tables come from schema.prisma, since the migration history cannot build a
// database from scratch; see CLAUDE.md. Between tests they are only emptied.
export default async function globalSetup() {
  await recreateDatabase();
  execSync('npx prisma db push', {
    cwd: fileURLToPath(new URL('../../backend', import.meta.url)),
    env: { ...process.env, DATABASE_URL, DIRECT_URL: DATABASE_URL },
    stdio: 'pipe',
  });
}
