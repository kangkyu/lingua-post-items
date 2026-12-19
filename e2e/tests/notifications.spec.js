import { test, expect } from '../support/fixtures.js';

const bell = (page) => page.getByRole('banner').getByRole('link', { name: /^Notifications/ });

test('a nitpick on your translation shows in the header until you look', async ({ create, pageFor, pool }) => {
  const ada = await create.user('Ada');
  const bora = await create.user('Bora');
  // Both signed up before anything happened.
  await pool.query("update users set notifications_seen_at = now() - interval '1 hour'");
  const adas = await create.translation(await create.sentence('Call me Ishmael.'), ada, 'Llamadme Ismael.');
  await pool.query('update translations set created_at = now() - interval \'30 minutes\'');

  // Bora nitpicks Ada's translation.
  const boraPage = await pageFor(bora);
  await boraPage.goto(`/translations/${adas.id}`);
  await boraPage.getByLabel('What would you change, and why?').fill('Too formal for Melville.');
  await boraPage.getByRole('button', { name: 'Post' }).click();
  await expect(boraPage.getByText('Too formal for Melville.')).toBeVisible();
  await expect(bell(boraPage)).toHaveAccessibleName('Notifications'); // your own nitpick is not news

  const adaPage = await pageFor(ada);
  await adaPage.goto('/translations');
  await expect(bell(adaPage)).toHaveAccessibleName('Notifications, 1 new');
  await expect(bell(adaPage)).toContainText('1');

  await bell(adaPage).click();
  await expect(adaPage.getByText('Bora nitpicked your translation')).toBeVisible();
  await expect(adaPage.getByText('Too formal for Melville.')).toBeVisible();
  await expect(adaPage.getByLabel('New')).toHaveCount(1); // still marked on this visit
  await expect(bell(adaPage)).toHaveAccessibleName('Notifications'); // seen now

  // Ada answers, then posts a better version: Bora hears about both.
  await adaPage.getByText('Bora nitpicked your translation').click();
  await adaPage.getByLabel('Reply or explain your choice…').fill('Fair point.');
  await adaPage.getByRole('button', { name: 'Post' }).click();
  await expect(adaPage.getByText('Fair point.')).toBeVisible();
  await adaPage.getByRole('button', { name: 'Write a better version' }).click();
  await adaPage.getByLabel('Your translation').fill('Llámenme Ismael.');
  await adaPage.getByRole('button', { name: 'Post new version' }).click();
  await expect(adaPage.getByRole('button', { name: 'Version 2' })).toBeVisible();
  await expect(bell(adaPage)).toHaveAccessibleName('Notifications'); // nothing new for Ada

  await boraPage.goto('/translations');
  await expect(bell(boraPage)).toHaveAccessibleName('Notifications, 2 new');
  await bell(boraPage).click();
  const items = boraPage.getByRole('main').getByRole('listitem');
  await expect(items).toHaveCount(2);
  await expect(items.nth(0)).toContainText('Ada posted a new version after your nitpick');
  await expect(items.nth(0)).toContainText('Llámenme Ismael.');
  await expect(items.nth(1)).toContainText('Ada replied on their translation you nitpicked');

  await items.nth(0).click();
  await expect(boraPage.getByText('Llámenme Ismael.')).toBeVisible();
});

test('with nothing to report, the page says so', async ({ create, pageFor }) => {
  const page = await pageFor(await create.user('Ada'));
  await page.goto('/notifications');
  await expect(page.getByText('Nothing yet.')).toBeVisible();
});
