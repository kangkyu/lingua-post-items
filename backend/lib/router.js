// Turns a list of [path, handler] routes (see backend/routes.js) into a
// request handler for http.createServer.

// Far more than any form sends: a few fields of at most 2,000 characters.
export const MAX_BODY_BYTES = 100 * 1024;

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

function sendJson(res, status, body) {
  if (res.headersSent) {
    res.end();
    return;
  }
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(body));
}

/**
 * Compare a route path such as '/sentences/:id' with a request path such as
 * '/sentences/36'. Returns the named parts ({ id: '36' }) if they match, or
 * null if they do not.
 */
function matchPath(routePath, requestPath) {
  const routeParts = routePath.split('/').filter(Boolean);
  const requestParts = requestPath.split('/').filter(Boolean);

  if (routeParts.length !== requestParts.length) return null;

  const params = {};
  for (let i = 0; i < routeParts.length; i++) {
    if (routeParts[i].startsWith(':')) {
      params[routeParts[i].slice(1)] = requestParts[i];
    } else if (routeParts[i] !== requestParts[i]) {
      return null;
    }
  }
  return params;
}

/** The first route that matches, with its params, or null. */
function findRoute(routes, requestPath) {
  for (const [routePath, handler] of routes) {
    const params = matchPath(routePath, requestPath);
    if (params) return { handler, params };
  }
  return null;
}

/**
 * Read the whole request body as text. Resolves to null if the body is
 * larger than MAX_BODY_BYTES.
 *
 * The chunks are joined before decoding: decoding each chunk on its own
 * would garble a character (Korean, say) that is split between two chunks.
 */
function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;

    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        req.pause(); // stop reading the rest
        resolve(null);
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

function parseBody(text) {
  if (!text) return undefined;
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

export function createRequestHandler(routes) {
  return async (req, res) => {
    for (const [name, value] of Object.entries(CORS_HEADERS)) {
      res.setHeader(name, value);
    }

    if (req.method === 'OPTIONS') {
      res.writeHead(200);
      res.end();
      return;
    }

    const [path, queryString] = req.url.split('?');
    const route = findRoute(routes, path);
    if (!route) {
      sendJson(res, 404, { message: 'Not Found' });
      return;
    }

    try {
      const body = await readBody(req);
      if (body === null) {
        res.setHeader('Connection', 'close');
        sendJson(res, 413, { error: 'Request too large' });
        return;
      }

      req.query = { ...Object.fromEntries(new URLSearchParams(queryString)), ...route.params };
      req.body = parseBody(body);

      await route.handler(req, res);
    } catch (error) {
      // One failing request must not take the whole server down.
      console.error('Server error:', error);
      // A handler that failed after it started answering cannot switch to a
      // 500: end that response instead of writing a second one.
      if (res.headersSent) res.destroy();
      else sendJson(res, 500, { message: 'Internal Server Error' });
    }
  };
}
