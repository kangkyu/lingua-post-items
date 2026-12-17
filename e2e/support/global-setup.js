import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { DATABASE_URL } from './env.js';

// Creates the database if it is missing and brings it up to schema.prisma.
// (The migration history cannot build one from scratch; see CLAUDE.md.)
export default function globalSetup() {
  execSync('npx prisma db push', {
    cwd: fileURLToPath(new URL('../../backend', import.meta.url)),
    env: { ...process.env, DATABASE_URL, DIRECT_URL: DATABASE_URL },
    stdio: 'pipe',
  });
}
