import { describe, it, expect } from 'vitest';
import http from 'http';
import request from 'supertest';
import { createRequestHandler, MAX_BODY_BYTES } from '../lib/router.js';

// Each handler answers with its name and what it was given.
const handler = (name) => (req, res) => {
  res.writeHead(200, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ name, query: req.query, body: req.body ?? null }));
};

const server = http.createServer(createRequestHandler([
  ['/health', handler('health')],
  ['/sentences', handler('sentences')],
  ['/sentences/:id', handler('sentence')],
  ['/bookmarks/check-translation', handler('check')],
  ['/bookmarks/:id', handler('bookmark')],
  ['/comments/translation/:translationId', handler('comments on translation')],
  ['/broken', async () => { throw new Error('boom'); }],
  ['/broken-midway', async (req, res) => {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    throw new Error('boom after the headers');
  }],
]));

describe('router', () => {
  it('finds fixed and :name routes, and passes the named parts in req.query', async () => {
    expect((await request(server).get('/sentences')).body.name).toBe('sentences');

    const res = await request(server).get('/sentences/36?lang=ko');
    expect(res.body.name).toBe('sentence');
    expect(res.body.query).toEqual({ id: '36', lang: 'ko' });

    expect((await request(server).get('/comments/translation/5')).body.query).toEqual({ translationId: '5' });
  });

  it('uses the first route that matches', async () => {
    expect((await request(server).get('/bookmarks/check-translation')).body.name).toBe('check');
    expect((await request(server).get('/bookmarks/7')).body.name).toBe('bookmark');
  });

  it('answers 404 for anything not listed', async () => {
    for (const url of ['/lib/prisma', '/prisma/seed-classics', '/dev-server', '/../package.json', '/sentences/1/2']) {
      expect((await request(server).get(url)).status, url).toBe(404);
    }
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

  it('answers 500 when a handler throws, and keeps serving', async () => {
    expect((await request(server).get('/broken')).status).toBe(500);
    expect((await request(server).get('/health')).status).toBe(200);
  });

  it('ends the response when a handler throws after it started answering, and keeps serving', async () => {
    await expect(request(server).get('/broken-midway')).rejects.toThrow();
    expect((await request(server).get('/health')).status).toBe(200);
  });
});
