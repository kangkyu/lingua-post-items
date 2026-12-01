import 'dotenv/config';
import { defineConfig, env } from 'prisma/config';

// The CLI (migrate deploy, db push, studio) connects through the direct
// connection, not the pgbouncer pooler. The app's runtime connection is
// configured in lib/prisma.js.
export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: { path: 'prisma/migrations' },
  datasource: { url: env('DIRECT_URL') },
});
