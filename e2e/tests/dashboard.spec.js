import { test, expect } from '../support/fixtures.js';

test('the dashboard lists each of your translations once and links to its page', async ({ create, pageFor }) => {
  const ada = await create.user('Ada');
  const bora = await create.user('Bora');
  const one = await create.sentence('One.');
  await create.translation(one, ada, 'Uno, primer intento.');
  const latest = await create.translation(one, ada, 'Uno.');
  await create.nitpick(latest, bora, 'Hmm.');
  await create.translation(await create.sentence('Two.'), ada, 'Dos.');
  await create.translation(one, bora, 'De Bora.');
  const page = await pageFor(ada);

  await page.goto('/');
  await page.getByRole('button', { name: ada.email }).click();
  await page.getByRole('link', { name: 'Dashboard' }).click();
  await expect(page).toHaveURL('/dashboard');

  const rows = page.getByRole('main').getByRole('listitem');
  await expect(rows).toHaveCount(2);
  await expect(rows.nth(0)).toContainText('Dos.');
  await expect(rows.nth(1)).toContainText('v2 · 1 nitpick');

  await rows.nth(1).getByRole('link').click();
  await expect(page).toHaveURL(`/translations/${latest.id}`);
});

test('a public profile lists that person\'s translations without their email', async ({ create, page }) => {
  const bora = await create.user('Bora');
  const boras = await create.translation(await create.sentence('One.'), bora, 'Uno.');

  await page.goto(`/translations/${boras.id}`);
  await page.getByRole('link', { name: 'Bora' }).click();

  await expect(page.getByRole('heading', { name: 'Bora' })).toBeVisible();
  await expect(page.getByRole('main').getByRole('listitem')).toHaveCount(1);
  await expect(page.getByText(bora.email)).toHaveCount(0);
});

test('a bookmarked translation shows up in your bookmarks', async ({ create, pageFor }) => {
  const ada = await create.user('Ada');
  const bora = await create.user('Bora');
  const boras = await create.translation(await create.sentence('One.'), bora, 'Uno.');
  const page = await pageFor(ada);

  await page.goto(`/translations/${boras.id}`);
  await page.getByRole('button', { name: 'Bookmark this translation' }).click();
  await expect(page.getByRole('button', { name: 'Remove bookmark' })).toBeVisible();

  await page.goto('/bookmarks');
  await expect(page.getByText('Uno.')).toBeVisible();
});
