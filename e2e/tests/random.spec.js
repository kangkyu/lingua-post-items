import { test, expect } from '../support/fixtures.js';

const random = (page) => page.getByRole('button', { name: 'Random translation' });

/** Press the button; resolves to the translation id it opened. */
const pressRandom = async (page) => {
  const [response] = await Promise.all([
    page.waitForResponse(/\/translations\/random/),
    random(page).click(),
  ]);
  const { translationId } = await response.json();
  await expect(page).toHaveURL(`/translations/${translationId}`);
  return translationId;
};

test('the random button opens any translation, always its newest version', async ({ create, pageFor }) => {
  const ada = await create.user('Ada');
  const bora = await create.user('Bora');
  const one = await create.translation(await create.sentence('One.'), ada, 'Uno.'); // her own
  await create.nitpick(one, bora, 'Already said.');
  const two = await create.translation(await create.sentence('Two.'), bora, 'Dos.');
  await create.nitpick(two, ada, 'Hers already.');
  const three = await create.sentence('Three.');
  await create.translation(three, bora, 'Tres.');
  await create.translation(three, bora, 'Tres, casi.');
  const newest = await create.translation(three, bora, 'Tres, mejor.');
  const page = await pageFor(ada);

  await page.goto('/translations');
  const seen = new Set();
  // Picks are random, so press until all three have come up (missing one in
  // 30 presses is about a one-in-50,000 chance).
  for (let i = 0; i < 30 && seen.size < 3; i += 1) seen.add(await pressRandom(page));
  expect([...seen].sort((a, b) => a - b)).toEqual([one.id, two.id, newest.id]);
});

test('from the list, the random pick keeps to the language chosen there', async ({ create, page }) => {
  const bora = await create.user('Bora');
  await create.translation(await create.sentence('One.'), bora, 'Uno.', 'es');
  const french = await create.translation(await create.sentence('Two.'), bora, 'Deux.', 'fr');

  await page.goto('/translations?lang=fr');
  expect(await pressRandom(page)).toBe(french.id);
});

test('with no translations, it says so', async ({ page }) => {
  await page.goto('/translations');
  await random(page).click();
  await expect(page.getByText('There are no translations here yet.')).toBeVisible();
});
