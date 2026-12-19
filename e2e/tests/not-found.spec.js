import { test, expect } from '../support/fixtures.js';

test('an address the site does not have shows page not found', async ({ page, create }) => {
  const only = await create.translation(await create.sentence('Call me Ishmael.'), await create.user('Bora'), 'Llamadme Ismael.');

  for (const address of ['/nitpick', '/no/such/page']) {
    await page.goto(address);
    await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible();
  }

  // The way out works.
  await page.getByRole('button', { name: 'Random translation' }).click();
  await expect(page).toHaveURL(`/translations/${only.id}`);
});

test('a translation that does not exist shows page not found', async ({ page }) => {
  for (const address of ['/translations/999999', '/translations/abc']) {
    await page.goto(address);
    await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible();
    await expect(page.getByText('This translation does not exist, or it has been deleted.')).toBeVisible();
  }
});
