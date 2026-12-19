import { test, expect } from '../support/fixtures.js';

const critiqueBox = (page) => page.getByLabel('What would you change, and why?');

const random = (page) => page.getByRole('button', { name: 'Nitpick a random one' });

test('a critique quotes the words it is about, and is answered with a new version', async ({ create, pageFor }) => {
  const ada = await create.user('Ada');
  const bora = await create.user('Bora');
  const sentence = await create.sentence('The mass of men lead lives of quiet desperation.');
  const boras = await create.translation(sentence, bora, 'Muchos viven en callada desesperación.');
  await create.translation(sentence, ada, 'Mi propia versión.');

  const adaPage = await pageFor(ada);
  await adaPage.goto('/translations');
  await random(adaPage).click();
  await expect(adaPage).toHaveURL(`/translations/${boras.id}`);

  // Double-clicking selects the first word.
  await adaPage.getByText(boras.text).dblclick({ position: { x: 12, y: 18 } });
  await expect(adaPage.locator('mark')).toHaveText('Muchos');
  await critiqueBox(adaPage).fill('"Mass" is stronger than "many".');
  await adaPage.getByRole('button', { name: 'Post' }).click();

  // Her own is never offered, so that was the only one.
  await random(adaPage).click();
  await expect(adaPage.getByText('There is nothing else to nitpick here yet.')).toBeVisible();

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

  // The new version can be handed to Ada again.
  await adaPage.goto('/translations');
  await random(adaPage).click();
  await expect(adaPage.getByText('La mayoría vive en callada desesperación.')).toBeVisible();
});

test('translations nobody has nitpicked come first, and none repeats until all are seen', async ({ create, pageFor }) => {
  const ada = await create.user('Ada');
  const bora = await create.user('Bora');
  const carmen = await create.user('Carmen');
  const critiqued = await create.translation(await create.sentence('One.'), bora, 'Uno.');
  await create.nitpick(critiqued, carmen, 'Already said.');
  await create.translation(await create.sentence('Two.'), bora, 'Dos.');
  await create.translation(await create.sentence('Three.'), bora, 'Tres.');
  const page = await pageFor(ada);
  const sentence = page.getByRole('heading', { level: 1 });

  await page.goto('/translations');
  await random(page).click();
  await expect(sentence).toHaveText(/Two\.|Three\./);
  const first = await sentence.innerText();
  await random(page).click();
  await expect(sentence).toHaveText(first === 'Two.' ? 'Three.' : 'Two.');
  await random(page).click();
  await expect(sentence).toHaveText('One.');

  // Every one seen: the round starts again, still away from this one.
  await random(page).click();
  await expect(sentence).toHaveText(/Two\.|Three\./);
});

test('from the list, the random pick keeps to the language chosen there', async ({ create, pageFor }) => {
  const ada = await create.user('Ada');
  const bora = await create.user('Bora');
  await create.translation(await create.sentence('One.'), bora, 'Uno.', 'es');
  const frenchs = await create.translation(await create.sentence('Two.'), bora, 'Deux.', 'fr');
  const page = await pageFor(ada);

  await page.goto('/translations?lang=fr');
  await random(page).click();
  await expect(page).toHaveURL(`/translations/${frenchs.id}`);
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
