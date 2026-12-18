import 'dotenv/config';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { loadRoutes, createRequestHandler } from './lib/router.js';

const PORT = process.env.PORT || (process.env.NODE_ENV === 'production' ? 8080 : 3001);
const HOST = process.env.NODE_ENV === 'production' ? '0.0.0.0' : 'localhost';

// Routes are imported once, here. Restart the server to pick up a change.
const routes = await loadRoutes(path.dirname(fileURLToPath(import.meta.url)));
const server = http.createServer(createRequestHandler(routes));

server.listen(PORT, HOST, () => {
  console.log(`API server running at http://${HOST}:${PORT}`);
});
