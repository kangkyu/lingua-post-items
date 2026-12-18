import os from 'node:os';

// The app's own backend/.env points at production, so every setting the
// servers need is given here instead, and any database that is not local and
// made for this purpose is refused.
export const DATABASE_URL = process.env.E2E_DATABASE_URL
  || `postgresql://${os.userInfo().username}@localhost:5432/translaticism_test`;

const { hostname, pathname } = new URL(DATABASE_URL);
if (!['localhost', '127.0.0.1'].includes(hostname) || pathname !== '/translaticism_test') {
  throw new Error(
    `System tests drop their database, so it must be local and named translaticism_test. Got ${hostname}${pathname}`
  );
}

export const JWT_SECRET = 'system-test-secret';
// Make an admin with create.user(name, { id: ADMIN_ID }).
export const ADMIN_ID = 900;
export const API_PORT = 3977;
export const WEB_PORT = 5977;
export const API_URL = `http://localhost:${API_PORT}`;
export const WEB_URL = `http://localhost:${WEB_PORT}`;
