import 'dotenv/config';
import http from 'http';
import routes from '../routes.js';
import { createRequestHandler } from '../lib/router.js';

/** The same server dev-server.js runs, without listening on a port. */
export async function createTestServer() {
  return http.createServer(createRequestHandler(routes));
}
