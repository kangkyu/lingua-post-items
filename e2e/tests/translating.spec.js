import { test, expect } from '../support/fixtures.js';

test('add a sentence, translate it, then improve it', async ({ create, pageFor }) => {
  const page = await pageFor(await create.user('Ada'));

  await page.goto('/translations');
  await page.getByRole('link', { name: 'Add a sentence' }).click();
  await page.getByPlaceholder('e.g., Pride and Prejudice').fill('Emma');
  await page.getByPlaceholder('Enter the original text...').fill('Seldom does complete truth belong to any human disclosure.');
  await page.getByRole('button', { name: 'Add sentence' }).click();

  // No translation was given, so the next step is to write one.
  await expect(page).toHaveURL(/\/sentences\/\d+$/);
  const languages = page.getByRole('group', { name: 'Translate into' });
  await expect(languages.getByRole('radio')).toHaveCount(3); // not en, the original's own
  await languages.getByLabel('es').check();
  await page.getByLabel('Your translation').fill('Primer intento');
  await page.getByRole('button', { name: 'Post translation' }).click();

  await expect(page).toHaveURL(/\/translations\/\d+$/);
  const firstVersion = page.url();

  await page.getByRole('button', { name: 'Write a better version' }).click();
  await expect(page.getByRole('button', { name: 'Post new version' })).toBeDisabled();
  await page.getByLabel('Your translation').fill('Segundo intento');
  await page.getByRole('button', { name: 'Post new version' }).click();

  await expect(page).not.toHaveURL(firstVersion);
  await expect(page.getByText('Segundo intento')).toBeVisible();

  // The first version keeps its own address.
  await page.getByRole('button', { name: 'Version 1' }).click();
  await expect(page).toHaveURL(firstVersion);
  await expect(page.getByText('Primer intento')).toBeVisible();

  // The list shows the translation once, at its latest version.
  await page.goto('/translations');
  await expect(page.getByRole('listitem')).toHaveCount(1);
  await expect(page.getByRole('listitem')).toContainText('Segundo intento');
  await expect(page.getByRole('listitem')).toContainText('v2');
});

test('adding a sentence together with a translation opens its page', async ({ create, pageFor }) => {
  const page = await pageFor(await create.user('Ada'));

  await page.goto('/share');
  const targets = page.getByRole('group', { name: 'Target language' });
  await targets.getByLabel('es').check();

  // Choosing the same language for the original takes it off the targets.
  await page.getByRole('group', { name: 'Source language' }).getByLabel('es').check();
  await expect(targets.getByLabel('es')).toHaveCount(0);
  await page.getByRole('group', { name: 'Source language' }).getByLabel('en').check();

  // With a translation, a target has to be chosen.
  await page.getByPlaceholder('Enter the original text...').fill('Call me Ishmael.');
  await page.getByPlaceholder('Enter your translation...').fill('Llamadme Ismael.');
  await page.getByRole('button', { name: 'Add sentence' }).click();
  await expect(page).toHaveURL('/share');
  await targets.getByLabel('es').check();
  await page.getByRole('button', { name: 'Add sentence' }).click();

  await expect(page).toHaveURL(/\/translations\/\d+$/);
  await expect(page.getByRole('heading', { name: 'Call me Ishmael.' })).toBeVisible();
  await expect(page.getByText('Llamadme Ismael.')).toBeVisible();
});

test('a page belongs to one person; others are named but not shown', async ({ create, pageFor }) => {
  const ada = await create.user('Ada');
  const bora = await create.user('Bora');
  const carmen = await create.user('Carmen');
  const sentence = await create.sentence('I wished to live deliberately.');
  const boras = await create.translation(sentence, bora, 'Quise vivir a conciencia.');
  await create.translation(sentence, carmen, 'Quería vivir con intención.');
  const page = await pageFor(ada);

  await page.goto(`/translations/${boras.id}`);
  await expect(page.getByText('Quise vivir a conciencia.')).toBeVisible();
  await expect(page.getByText('Quería vivir con intención.')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Write a better version' })).toHaveCount(0);

  await page.getByRole('link', { name: 'Carmen' }).click();
  await expect(page.getByText('Quería vivir con intención.')).toBeVisible();

  await page.getByRole('link', { name: 'Translate this sentence yourself' }).click();
  await page.getByLabel('Your translation').fill('Deseaba vivir deliberadamente.');
  await page.getByRole('button', { name: 'Post translation' }).click();
  await expect(page.getByText('Your translation', { exact: true })).toBeVisible();
  await expect(page.getByText('Deseaba vivir deliberadamente.')).toBeVisible();
});

test('translating the same sentence again points you to your existing page', async ({ create, pageFor }) => {
  const ada = await create.user('Ada');
  const sentence = await create.sentence('I wished to live deliberately.');
  const mine = await create.translation(sentence, ada, 'Quise vivir a conciencia.');
  const page = await pageFor(ada);

  await page.goto(`/sentences/${sentence.id}?lang=es`);
  await expect(page.getByText('You have already translated this into es.')).toBeVisible();
  await page.getByRole('link', { name: 'Open your translation' }).click();
  await expect(page).toHaveURL(`/translations/${mine.id}`);
});

test('fixing a typo changes the version in place', async ({ create, pageFor }) => {
  const ada = await create.user('Ada');
  const mine = await create.translation(await create.sentence('Call me Ishmael.'), ada, 'Llamadme Ismale.');
  const page = await pageFor(ada);
  page.on('dialog', (dialog) => dialog.accept());

  await page.goto(`/translations/${mine.id}`);
  await page.getByRole('link', { name: 'Fix a typo' }).click();
  const box = page.getByPlaceholder('Enter your translation...');
  await expect(box).toHaveValue('Llamadme Ismale.');
  await box.fill('Llamadme Ismael.');
  await page.getByRole('button', { name: 'Update Translation' }).click();

  await expect(page).toHaveURL(`/translations/${mine.id}`);
  await expect(page.getByText('Llamadme Ismael.')).toBeVisible();
  await expect(page.getByRole('button', { name: /^Version/ })).toHaveCount(0);
});

test('the list filters by untranslated, mine, and language', async ({ create, pageFor }) => {
  const ada = await create.user('Ada');
  const bora = await create.user('Bora');
  const first = await create.sentence('First sentence.');
  await create.translation(first, ada, 'Primera frase.', 'es');
  await create.translation(first, bora, 'Première phrase.', 'fr');
  await create.sentence('Nobody has tried this one.');
  const page = await pageFor(ada);
  const rows = page.getByRole('listitem');

  await page.goto('/translations');
  await expect(rows).toHaveCount(2);

  await page.getByRole('button', { name: 'Mine' }).click();
  await expect(rows).toHaveCount(1);
  await expect(rows).toContainText('Primera frase.');

  await page.getByRole('button', { name: 'Untranslated' }).click();
  await expect(rows).toHaveText(/Nobody has tried this one\./);

  await page.getByRole('button', { name: 'Translations' }).click();
  await page.getByLabel('Target language').selectOption('fr');
  await expect(rows).toHaveCount(1);
  await expect(rows).toContainText('Première phrase.');
});

test('the reading view uses the latest version', async ({ create, page }) => {
  const bora = await create.user('Bora');
  const sentence = await create.sentence('Call me Ishmael.', { title: 'Moby-Dick' });
  await create.translation(sentence, bora, 'Llámame Ismael.');
  await create.translation(sentence, bora, 'Llamadme Ismael.');

  await page.goto('/read');
  await page.getByRole('link', { name: /Moby-Dick/ }).click();
  await expect(page.getByText('Llamadme Ismael.')).toBeVisible();
  await expect(page.getByText('Llámame Ismael.')).toHaveCount(0);
});
