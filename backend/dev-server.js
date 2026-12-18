import 'dotenv/config';
import http from 'http';
import routes from './routes.js';
import { createRequestHandler } from './lib/router.js';

const PORT = process.env.PORT || (process.env.NODE_ENV === 'production' ? 8080 : 3001);
const HOST = process.env.NODE_ENV === 'production' ? '0.0.0.0' : 'localhost';

const server = http.createServer(createRequestHandler(routes));

server.listen(PORT, HOST, () => {
  console.log(`API server running at http://${HOST}:${PORT}`);
});
