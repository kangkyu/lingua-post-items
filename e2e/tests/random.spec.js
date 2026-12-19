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

test('the random button opens any translation, your own and nitpicked ones too', async ({ create, pageFor }) => {
  const ada = await create.user('Ada');
  const bora = await create.user('Bora');
  const one = await create.translation(await create.sentence('One.'), ada, 'Uno.'); // her own
  await create.nitpick(one, bora, 'Already said.');
  const two = await create.translation(await create.sentence('Two.'), bora, 'Dos.');
  await create.nitpick(two, ada, 'Hers already.');
  const three = await create.sentence('Three.');
  const older = await create.translation(three, bora, 'Tres.');
  const newer = await create.translation(three, bora, 'Tres, mejor.'); // every version counts
  const all = [one.id, two.id, older.id, newer.id];
  const page = await pageFor(ada);

  await page.goto('/translations');
  const seen = new Set();
  // Picks are random, so press until all four have come up (missing one in
  // 40 presses is about a one-in-25,000 chance).
  for (let i = 0; i < 40 && seen.size < all.length; i += 1) {
    const id = await pressRandom(page);
    expect(all).toContain(id);
    seen.add(id);
  }
  expect(seen.size).toBe(all.length);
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
