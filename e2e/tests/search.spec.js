import { test, expect } from '../support/fixtures.js';

test('the translations list can be searched by any of its words', async ({ page, create }) => {
  const ada = await create.user('Ada');
  const bora = await create.user('Bora');
  await create.translation(await create.sentence('Call me Ishmael.', { title: 'Moby-Dick' }), ada, 'Llamadme Ismael.');
  await create.translation(await create.sentence('It is a truth universally acknowledged.', { title: 'Pride and Prejudice' }), bora, 'Es una verdad universalmente reconocida.');
  await create.sentence('Nobody has tried this one.', { title: 'Walden' });

  await page.goto('/translations');
  const rows = page.getByRole('main').getByRole('listitem');
  await expect(rows).toHaveCount(2);
  const search = page.getByRole('searchbox', { name: 'Search' });

  await search.fill('ismael'); // a word of the translation, in any case
  await expect(rows).toHaveCount(1);
  await expect(rows.first()).toContainText('Call me Ishmael.');

  await search.fill('prejudice verdad'); // the source and the translation together
  await expect(rows).toHaveCount(1);
  await expect(rows.first()).toContainText('Bora');

  await search.fill('Bora'); // the translator's nickname
  await expect(rows).toHaveCount(1);
  await expect(page).toHaveURL(/q=Bora/); // a search can be linked to

  await search.fill('whale');
  await expect(rows).toHaveCount(0);
  await expect(page.getByText('Nothing here matches “whale”.')).toBeVisible();

  // Searching works on untranslated sentences too.
  await search.fill('walden');
  await page.getByRole('button', { name: 'Untranslated' }).click();
  await expect(rows).toHaveCount(1);
  await expect(rows.first()).toContainText('Nobody has tried this one.');
});

test('the old feed page is gone', async ({ page }) => {
  await page.goto('/feed');
  await expect(page.getByPlaceholder('Search translations, sources, or context...')).toHaveCount(0);
});
