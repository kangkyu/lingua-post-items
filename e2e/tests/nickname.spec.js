import { test, expect } from '../support/fixtures.js';
import { API_URL, DATABASE_URL } from '../support/env.js';

test('changing your nickname changes it on what you already posted', async ({ create, pageFor }) => {
  const ada = await create.user('Quiet Heron');
  const bora = await create.user('Bora');
  const boras = await create.translation(await create.sentence('One.'), bora, 'Uno.');
  await create.nitpick(boras, ada, 'Too short.');
  const page = await pageFor(ada);

  await page.goto('/dashboard');
  await page.getByRole('button', { name: 'Change nickname' }).click();
  await expect(page.getByLabel('Nickname')).toHaveValue('Quiet Heron');
  await page.getByLabel('Nickname').fill('Moss');
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByRole('heading', { name: 'Moss' })).toBeVisible();
  await expect(page.getByRole('banner').getByRole('button', { name: 'Moss' })).toBeVisible();

  await page.goto(`/translations/${boras.id}`);
  await expect(page.getByRole('link', { name: 'Moss' })).toBeVisible();
  await expect(page.getByText('Quiet Heron')).toHaveCount(0);
});

// Google cannot be driven from here, so this calls what the backend does with
// a profile once Google has vouched for it.
test('first sign-in gives a random nickname, and later ones leave it alone', async ({ create, pool }) => {
  process.env.DATABASE_URL = DATABASE_URL;
  const { findOrCreateUser } = await import('../../backend/lib/accounts.js');
  const { default: prisma } = await import('../../backend/lib/prisma.js');
  const google = (n) => ({ email: `p${n}@example.test`, name: `Person ${n}`, picture: 'photo' });

  const users = await Promise.all([1, 2, 3, 4, 5].map((n) => findOrCreateUser(google(n))));
  const nicknames = users.map((user) => user.nickname);
  expect(new Set(nicknames).size).toBe(5);
  for (const nickname of nicknames) expect(nickname).toMatch(/^[A-Z][a-z]+ [A-Z][a-z]+/);

  expect((await findOrCreateUser(google(1))).nickname).toBe(nicknames[0]);

  // Someone from before nicknames existed gets one the next time they sign in.
  const old = await create.user('Old', { nickname: null });
  expect((await findOrCreateUser({ email: old.email, name: old.name })).nickname).toBeTruthy();

  const { rows } = await pool.query('select count(*)::int as count from users');
  expect(rows[0].count).toBe(6);
  await prisma.$disconnect();
});

test('a nickname someone already has is refused, whatever its case', async ({ create, pageFor }) => {
  await create.user('Bora');
  const page = await pageFor(await create.user('Ada'));

  await page.goto('/dashboard');
  await page.getByRole('button', { name: 'Change nickname' }).click();
  await page.getByLabel('Nickname').fill('bORA');
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByRole('alert')).toHaveText('Someone already has that nickname.');

  // Changing the case of your own is fine.
  await page.getByLabel('Nickname').fill('ADA');
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByRole('heading', { name: 'ADA' })).toBeVisible();
});

test('nothing public carries a real name, email or photo', async ({ create, request }) => {
  const ada = await create.user('Ada', { nickname: null });
  const bora = await create.user('Bora');
  const sentence = await create.sentence('One.');
  const boras = await create.translation(sentence, bora, 'Uno.');
  await create.translation(sentence, ada, 'Una.');
  await create.nitpick(boras, ada, 'Hmm.');

  const paths = [
    '/sentences',
    `/sentences/${sentence.id}`,
    '/translations',
    `/translations/${boras.id}`,
    `/comments/translation/${boras.id}`,
    `/passages/${sentence.id}`,
    '/works',
    `/works/${sentence.work_id}`,
    `/profile/${ada.id}`,
    `/profile/${bora.id}`,
  ];
  for (const path of paths) {
    const response = await request.get(API_URL + path);
    expect(response.status(), path).toBe(200);
    const body = await response.text();
    for (const user of [ada, bora]) {
      expect(body, path).not.toContain(user.name);
      expect(body, path).not.toContain(user.email);
      expect(body, path).not.toContain(user.avatar);
    }
  }
});
