import 'dotenv/config';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { loadRoutes, createRequestHandler } from '../lib/router.js';

const backendDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');

/** The same server dev-server.js runs, without listening on a port. */
export async function createTestServer() {
  return http.createServer(createRequestHandler(await loadRoutes(backendDir)));
}
