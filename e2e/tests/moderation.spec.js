import { test, expect } from '../support/fixtures.js';
import { ADMIN_ID, API_URL } from '../support/env.js';
import { sessionFor } from '../support/fixtures.js';

const count = async (pool, table) =>
  (await pool.query(`select count(*)::int as n from ${table}`)).rows[0].n;

test('you can delete your own translation, with every version and its nitpicks', async ({ create, pageFor, pool }) => {
  const ada = await create.user('Ada');
  const bora = await create.user('Bora');
  const sentence = await create.sentence('Call me Ishmael.');
  await create.translation(sentence, ada, 'Llamadme Ismael.');
  const second = await create.translation(sentence, ada, 'Llámenme Ismael.');
  await create.nitpick(second, bora, 'Too formal.');
  const boras = await create.translation(sentence, bora, 'Me llamo Ismael.');

  const page = await pageFor(ada);
  page.on('dialog', (dialog) => dialog.accept());
  await page.goto(`/translations/${second.id}`);
  await page.getByRole('button', { name: 'Delete', exact: true }).click();

  await expect(page).toHaveURL('/dashboard');
  const { rows } = await pool.query('select id from translations');
  expect(rows.map((r) => r.id)).toEqual([boras.id]);
  expect(await count(pool, 'comments')).toBe(0);
});

test("you cannot delete someone else's translation", async ({ create, pageFor }) => {
  const ada = await create.user('Ada');
  const boras = await create.translation(await create.sentence('One.'), await create.user('Bora'), 'Uno.');

  const page = await pageFor(ada);
  await page.goto(`/translations/${boras.id}`);
  await expect(page.getByText('Uno.')).toBeVisible();
  await expect(page.getByRole('button', { name: /^Delete/ })).toHaveCount(0);

  const res = await page.request.delete(`${API_URL}/translations/${boras.id}`, {
    headers: { Authorization: `Bearer ${sessionFor(ada).sessionToken}` },
  });
  expect(res.status()).toBe(403);
});

test('reports reach the admin, who can delete or dismiss them', async ({ create, pageFor, pool }) => {
  await create.user('Admin', { id: ADMIN_ID });
  const ada = await create.user('Ada');
  const bora = await create.user('Bora');
  const adas = await create.translation(await create.sentence('Call me Ishmael.'), ada, 'Compra ahora!');
  await create.nitpick(adas, ada, 'Visit my shop.');

  // Bora reports Ada's translation and her nitpick on it.
  const boraPage = await pageFor(bora);
  await boraPage.goto(`/translations/${adas.id}`);
  await boraPage.getByRole('button', { name: 'Report this translation' }).click();
  await boraPage.getByLabel(/What is wrong with this translation/).fill('Spam');
  await boraPage.getByRole('button', { name: 'Send report' }).click();
  await expect(boraPage.getByText('Reported.')).toBeVisible();
  await boraPage.getByRole('button', { name: 'Report this nitpick' }).click();
  await boraPage.getByRole('button', { name: 'Send report' }).click();
  await expect(boraPage.getByText('Reported.')).toHaveCount(2);

  // Ada cannot report her own posts, and only admins see reports.
  const adaPage = await pageFor(ada);
  await adaPage.goto(`/translations/${adas.id}`);
  await expect(adaPage.getByText('Compra ahora!')).toBeVisible();
  await expect(adaPage.getByRole('button', { name: /^Report/ })).toHaveCount(0);
  const res = await adaPage.request.get(`${API_URL}/reports`, {
    headers: { Authorization: `Bearer ${sessionFor(ada).sessionToken}` },
  });
  expect(res.status()).toBe(403);

  const admin = await pageFor({ id: ADMIN_ID, nickname: 'Admin', email: 'admin@example.test' });
  admin.on('dialog', (dialog) => dialog.accept());
  await admin.goto('/translations');
  await admin.getByRole('banner').getByRole('button', { name: 'Admin' }).click();
  await admin.getByRole('link', { name: 'Reports' }).click();
  await expect(admin.getByRole('listitem')).toHaveCount(2);
  await expect(admin.getByText('Reason: Spam')).toBeVisible();

  await admin.getByRole('button', { name: 'Delete nitpick' }).click();
  await expect(admin.getByRole('listitem')).toHaveCount(1);
  expect(await count(pool, 'comments')).toBe(0);

  await admin.getByRole('button', { name: 'Dismiss' }).click();
  await expect(admin.getByText('Nothing has been reported.')).toBeVisible();
  expect(await count(pool, 'translations')).toBe(1); // dismissed, not deleted
});

test('an admin can delete any translation or sentence', async ({ create, pageFor, pool }) => {
  await create.user('Admin', { id: ADMIN_ID });
  const ada = await create.user('Ada');
  const kept = await create.sentence('Kept.', { title: 'Walden' });
  const adas = await create.translation(kept, ada, 'Guardado.');
  const gone = await create.sentence('Gone.', { title: 'Spam book' });
  await create.translation(gone, ada, 'Ido.');

  const admin = await pageFor({ id: ADMIN_ID, nickname: 'Admin', email: 'admin@example.test' });
  admin.on('dialog', (dialog) => dialog.accept());

  await admin.goto(`/translations/${adas.id}`);
  await admin.getByRole('button', { name: 'Delete this translation (admin)' }).click();
  await expect(admin).toHaveURL('/translations');

  await admin.goto(`/sentences/${gone.id}`);
  await admin.getByRole('button', { name: 'Delete this sentence (admin)' }).click();
  await expect(admin).toHaveURL('/translations');

  expect(await count(pool, 'translations')).toBe(0);
  const { rows } = await pool.query('select title from works');
  expect(rows.map((r) => r.title)).toEqual(['Walden']); // the emptied book went with its sentence
  const { rows: passages } = await pool.query('select text from passages');
  expect(passages.map((r) => r.text)).toEqual(['Kept.']);
});

test('the privacy policy and terms are linked from every page', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('contentinfo').getByRole('link', { name: 'Privacy' }).click();
  await expect(page.getByRole('heading', { name: 'Privacy Policy' })).toBeVisible();
  await page.getByRole('contentinfo').getByRole('link', { name: 'Terms' }).click();
  await expect(page.getByRole('heading', { name: 'Terms of Service' })).toBeVisible();
});
