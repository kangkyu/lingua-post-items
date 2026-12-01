import 'dotenv/config';
import { defineConfig } from 'prisma/config';

// The CLI (migrate deploy, db push, studio) connects through the direct
// connection, not the pgbouncer pooler. The app's runtime connection is
// configured in lib/prisma.js.
//
// process.env rather than prisma's env() helper: env() throws when the
// variable is unset, which breaks `prisma generate` (and so `npm install`)
// in CI, where there is deliberately no database URL.
export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: { path: 'prisma/migrations' },
  datasource: { url: process.env.DIRECT_URL },
});
