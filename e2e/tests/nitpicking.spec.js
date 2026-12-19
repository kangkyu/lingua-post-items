import { test, expect } from '../support/fixtures.js';

const critiqueBox = (page) => page.getByLabel('What would you change, and why?');

test('a critique quotes the words it is about, and is answered with a new version', async ({ create, pageFor }) => {
  const ada = await create.user('Ada');
  const bora = await create.user('Bora');
  const sentence = await create.sentence('The mass of men lead lives of quiet desperation.');
  const boras = await create.translation(sentence, bora, 'Muchos viven en callada desesperación.');

  const adaPage = await pageFor(ada);
  await adaPage.goto(`/translations/${boras.id}`);

  // Double-clicking selects the first word.
  await adaPage.getByText(boras.text).dblclick({ position: { x: 12, y: 18 } });
  await expect(adaPage.locator('mark')).toHaveText('Muchos');
  await critiqueBox(adaPage).fill('"Mass" is stronger than "many".');
  await adaPage.getByRole('button', { name: 'Post' }).click();
  await expect(adaPage.getByText('"Mass" is stronger than "many".')).toBeVisible();

  const boraPage = await pageFor(bora);
  await boraPage.goto(`/translations/${boras.id}`);
  await expect(boraPage.locator('mark')).toHaveText('Muchos');
  await boraPage.getByRole('button', { name: 'Write a better version' }).click();
  await boraPage.getByLabel('Your translation').fill('La mayoría vive en callada desesperación.');
  await boraPage.getByRole('button', { name: 'Post new version' }).click();

  // The critique stays with the version it was about.
  await expect(boraPage.getByText('No nitpicks yet.')).toBeVisible();
  await boraPage.getByRole('button', { name: 'Version 1' }).click();
  await expect(boraPage.getByText('"Mass" is stronger than "many".')).toBeVisible();
});

test('you can take back your own nitpick but not someone else\'s', async ({ create, pageFor }) => {
  const ada = await create.user('Ada');
  const bora = await create.user('Bora');
  const carmen = await create.user('Carmen');
  const boras = await create.translation(await create.sentence('One.'), bora, 'Uno.');
  await create.nitpick(boras, carmen, 'From Carmen.');
  const page = await pageFor(ada);
  const deleteButton = page.getByRole('button', { name: 'Delete comment' });

  await page.goto(`/translations/${boras.id}`);
  await expect(page.getByText('From Carmen.')).toBeVisible();
  await expect(deleteButton).toHaveCount(0);

  await critiqueBox(page).fill('From Ada.');
  await page.getByRole('button', { name: 'Post' }).click();
  await deleteButton.click();
  await expect(deleteButton).toHaveCount(0);
  await expect(page.getByText('From Ada.')).toHaveCount(0);
  await expect(page.getByText('From Carmen.')).toBeVisible();
});
