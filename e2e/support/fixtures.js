import { test as base, expect } from '@playwright/test';
import jwt from 'jsonwebtoken';
import pg from 'pg';
import { DATABASE_URL, JWT_SECRET, ADMIN_ID, WEB_URL } from './env.js';

const insert = async (pool, table, row) => {
  const columns = Object.keys(row);
  const { rows } = await pool.query(
    `insert into ${table} (${columns.join(', ')})
     values (${columns.map((_, i) => `$${i + 1}`).join(', ')}) returning *`,
    Object.values(row)
  );
  return rows[0];
};

/** Puts rows straight into the database, for what a test needs to exist already. */
const createFactory = (pool) => {
  let position = 0;
  let minutes = 0;
  const now = new Date();
  const yesterday = now.getTime() - 24 * 60 * 60 * 1000;

  return {
    // `name` and `avatar` stand in for what Google gives us, and should never
    // turn up on a page.
    user: (nickname, overrides = {}) => insert(pool, 'users', {
      nickname,
      name: `${nickname} Realname`,
      email: `${nickname.toLowerCase()}@example.test`,
      avatar: `https://photos.example.test/${nickname.toLowerCase()}.jpg`,
      updated_at: now,
      ...overrides,
    }),

    async sentence(text, { title = 'Walden', language = 'en' } = {}) {
      const { rows } = await pool.query(
        `insert into works (title, language, updated_at) values ($1, $2, $3)
         on conflict (title, language) do update set updated_at = $3 returning id`,
        [title, language, now]
      );
      position += 1;
      return insert(pool, 'passages', { text, position, work_id: rows[0].id, updated_at: now });
    },

    // Each is a minute newer than the last, so versions have a clear order.
    translation(passage, user, text, language = 'es') {
      minutes += 1;
      return insert(pool, 'translations', {
        text,
        target_language: language,
        passage_id: passage.id,
        translator_id: user.id,
        created_at: new Date(yesterday + minutes * 60 * 1000),
        updated_at: now,
      });
    },

    nitpick: (translation, user, text) => insert(pool, 'comments', {
      text, translation_id: translation.id, user_id: user.id, updated_at: now,
    }),
  };
};

/** What the backend hands the browser after a successful Google sign-in. */
export const sessionFor = (user) => ({
  user: { id: user.id, email: user.email, nickname: user.nickname, isAdmin: user.id === ADMIN_ID },
  sessionToken: jwt.sign({ userId: user.id }, JWT_SECRET, { expiresIn: '1h' }),
});

export const test = base.extend({
  // Playwright requires the first argument to be a destructuring pattern.
  pool: [async ({}, use) => {
    const pool = new pg.Pool({ connectionString: DATABASE_URL });
    await use(pool);
    await pool.end();
  }, { scope: 'worker' }],

  // Automatic, so the database is emptied even for tests that create nothing.
  create: [async ({ pool }, use) => {
    await pool.query('truncate users, works restart identity cascade');
    await use(createFactory(pool));
  }, { auto: true }],

  /** A page in a browser of their own, already signed in as `user`. */
  pageFor: async ({ browser }, use) => {
    const contexts = [];
    await use(async (user) => {
      const session = sessionFor(user);
      const context = await browser.newContext({
        baseURL: WEB_URL,
        storageState: {
          cookies: [],
          origins: [{
            origin: WEB_URL,
            localStorage: [
              { name: 'user', value: JSON.stringify(session.user) },
              { name: 'sessionToken', value: session.sessionToken },
            ],
          }],
        },
      });
      contexts.push(context);
      return context.newPage();
    });
    await Promise.all(contexts.map((context) => context.close()));
  },
});

export { expect };
