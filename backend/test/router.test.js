import { describe, it, expect, beforeAll } from 'vitest';
import http from 'http';
import os from 'os';
import fs from 'fs';
import path from 'path';
import request from 'supertest';
import { loadRoutes, createRequestHandler, MAX_BODY_BYTES } from '../lib/router.js';

// A throwaway backend folder, so these tests touch no database.
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'router-'));
const write = (file, source) => {
  fs.mkdirSync(path.dirname(path.join(dir, file)), { recursive: true });
  fs.writeFileSync(path.join(dir, file), source);
};
const echo = `export default (req, res) => {
  res.writeHead(200, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ file: import.meta.url.split('/').slice(-2).join('/'), query: req.query, body: req.body ?? null }));
};`;

write('health.js', echo);
write('works/index.js', `globalThis.worksLoaded = (globalThis.worksLoaded || 0) + 1;\n${echo}`);
write('sentences/index.js', echo);
write('sentences/[id].js', echo);
write('comments/translation/[translationId].js', echo);
write('bookmarks/check-translation.js', echo);
write('bookmarks/[id].js', echo);
write('auth/middleware.js', 'export const helper = () => {};');
write('reports/index.js', 'export default async () => { throw new Error("boom"); };');
// None of these may ever be reachable from a URL.
write('lib/secret.js', echo);
write('prisma/seed.js', 'globalThis.seedRan = true; export default () => {};');
write('dev-server.js', echo);

let server;
beforeAll(async () => {
  server = http.createServer(createRequestHandler(await loadRoutes(dir)));
});

describe('router', () => {
  it('serves index, [param] and fixed routes', async () => {
    expect((await request(server).get('/sentences')).body.file).toBe('sentences/index.js');
    const one = await request(server).get('/sentences/36?lang=ko');
    expect(one.body.file).toBe('sentences/[id].js');
    expect(one.body.query).toEqual({ id: '36', lang: 'ko' });
    expect((await request(server).get('/comments/translation/5')).body.query).toEqual({ translationId: '5' });
    expect((await request(server).get('/health')).status).toBe(200);
  });

  it('prefers a fixed name over a [param]', async () => {
    expect((await request(server).get('/bookmarks/check-translation')).body.file).toBe('bookmarks/check-translation.js');
    expect((await request(server).get('/bookmarks/7')).body.file).toBe('bookmarks/[id].js');
  });

  it('reaches nothing outside the route folders', async () => {
    for (const url of ['/lib/secret', '/prisma/seed', '/dev-server', '/auth/middleware', '/../package.json', '/%2e%2e/package.json', '/sentences/1/2']) {
      expect((await request(server).get(url)).status, url).toBe(404);
    }
    expect(globalThis.seedRan).toBeUndefined();
  });

  it('parses a JSON body, keeping multi-byte characters whole', async () => {
    const text = '가'.repeat(30000); // 90 KB, so it arrives in several chunks
    const res = await request(server).post('/sentences').send({ text });
    expect(res.body.body.text).toBe(text);
  });

  it('refuses a body over the limit', async () => {
    const res = await request(server).post('/sentences')
      .set('Content-Type', 'application/json')
      .send(JSON.stringify({ text: 'a'.repeat(MAX_BODY_BYTES) }))
      .catch((error) => error.response ?? error);
    // Either the 413 arrives, or the connection is closed mid-upload.
    if (res.status) expect(res.status).toBe(413);
  });

  it('answers 500 when a route throws, and keeps serving', async () => {
    expect((await request(server).get('/reports')).status).toBe(500);
    expect((await request(server).get('/health')).status).toBe(200);
  });

  it('loads each route once, not on every request', async () => {
    for (let i = 0; i < 20; i += 1) await request(server).get('/works');
    expect(globalThis.worksLoaded).toBe(1);
  });
});
