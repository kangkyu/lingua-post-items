import { test, expect } from '../support/fixtures.js';
import { API_URL } from '../support/env.js';

// The backend must run only its routes: prisma/seed-classics.js, for one,
// would write sample data into whatever database the server uses.
test('only routes can be reached, not other backend files', async ({ request, pool }) => {
  for (const url of ['/prisma/seed-classics', '/lib/prisma', '/lib/admins', '/dev-server', '/server', '/auth/middleware', '/test/setup']) {
    expect((await request.get(`${API_URL}${url}`)).status(), url).toBe(404);
  }
  const { rows } = await pool.query('select count(*)::int as n from users');
  expect(rows[0].n).toBe(0);
  expect((await request.get(`${API_URL}/health`)).status()).toBe(200);
  expect((await request.get(`${API_URL}/sentences`)).status()).toBe(200);
});
