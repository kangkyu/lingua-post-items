import fs from 'fs';
import path from 'path';
import { pathToFileURL } from 'url';

/**
 * The only folders that hold routes, and the only top-level route file. A URL
 * can reach nothing else: not lib/, prisma/ (whose seed script would run
 * against the database), test/, or the server files.
 */
const ROUTE_DIRS = [
  'auth', 'bookmarks', 'comments', 'nitpicks', 'passages', 'profile',
  'reports', 'sentences', 'translations', 'works',
];
const ROUTE_FILES = ['health.js'];

// Far more than any form sends (a few fields of at most 2,000 characters).
export const MAX_BODY_BYTES = 100 * 1024;

const listJsFiles = (dir) => !fs.existsSync(dir) ? [] : fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
  const full = path.join(dir, entry.name);
  if (entry.isDirectory()) return listJsFiles(full);
  return entry.name.endsWith('.js') ? [full] : [];
});

/**
 * Import every route once, at startup. `comments/translation/[translationId].js`
 * becomes ['comments', 'translation', ':translationId'], and an index.js
 * stands for its folder. Files with no default handler, such as
 * auth/middleware.js, are helpers rather than routes.
 */
export async function loadRoutes(baseDir) {
  const files = [
    ...ROUTE_DIRS.flatMap((dir) => listJsFiles(path.join(baseDir, dir))),
    ...ROUTE_FILES.map((file) => path.join(baseDir, file)).filter((file) => fs.existsSync(file)),
  ];

  const routes = [];
  for (const file of files) {
    const { default: handler } = await import(pathToFileURL(file).href);
    if (typeof handler !== 'function') continue;

    const segments = path.relative(baseDir, file).slice(0, -'.js'.length).split(path.sep);
    if (segments[segments.length - 1] === 'index') segments.pop();
    routes.push({
      handler,
      segments: segments.map((s) => (/^\[.+\]$/.test(s) ? { param: s.slice(1, -1) } : s)),
    });
  }
  return routes;
}

/** The route for a path, preferring a fixed segment over a [param] one, as files are found before folders' [id].js. */
function match(routes, urlPath) {
  const parts = urlPath.split('/').filter(Boolean);
  let best = null;
  for (const route of routes) {
    if (route.segments.length !== parts.length) continue;
    const params = {};
    let fixed = 0;
    const ok = route.segments.every((segment, i) => {
      if (typeof segment === 'string') {
        fixed += 1;
        return segment === parts[i];
      }
      params[segment.param] = parts[i];
      return true;
    });
    if (ok && (!best || fixed > best.fixed)) best = { route, params, fixed };
  }
  return best;
}

const sendJson = (res, status, body, headers = {}) => {
  if (res.headersSent) return res.end();
  res.writeHead(status, { 'Content-Type': 'application/json', ...headers });
  res.end(JSON.stringify(body));
};

/** A request handler for http.createServer that serves `routes`. */
export function createRequestHandler(routes) {
  return (req, res) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

    if (req.method === 'OPTIONS') {
      res.writeHead(200);
      return res.end();
    }

    const [urlPath, queryString] = req.url.split('?');
    const found = match(routes, urlPath);
    if (!found) return sendJson(res, 404, { message: 'Not Found' });
    req.query = { ...Object.fromEntries(new URLSearchParams(queryString)), ...found.params };

    // Decode the body only once all of it is here: a character split between
    // two chunks would be garbled if each chunk were decoded on its own.
    const chunks = [];
    let size = 0;
    let refused = false;
    req.on('data', (chunk) => {
      if (refused) return;
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        refused = true;
        sendJson(res, 413, { error: 'Request too large' }, { Connection: 'close' });
        return;
      }
      chunks.push(chunk);
    });

    req.on('end', async () => {
      if (refused) return;
      const body = Buffer.concat(chunks).toString('utf8');
      if (body) {
        try {
          req.body = JSON.parse(body);
        } catch {
          req.body = body;
        }
      }
      // An error in one request must not take the server down with it.
      try {
        await found.route.handler(req, res);
      } catch (error) {
        console.error('Server error:', error);
        sendJson(res, 500, { message: 'Internal Server Error' });
      }
    });
  };
}
