import { test, expect } from '../support/fixtures.js';

const random = (page) => page.getByRole('button', { name: 'Random translation' });

test('the random button reaches every translation, your own and nitpicked ones too, without repeats', async ({ create, pageFor }) => {
  const ada = await create.user('Ada');
  const bora = await create.user('Bora');
  const one = await create.translation(await create.sentence('One.'), ada, 'Uno.'); // her own
  await create.nitpick(one, bora, 'Already said.');
  const two = await create.translation(await create.sentence('Two.'), bora, 'Dos.');
  await create.nitpick(two, ada, 'Hers already.');
  const three = await create.sentence('Three.');
  await create.translation(three, bora, 'Tres.');
  await create.translation(three, bora, 'Tres, mejor.'); // a newer version of the same translation
  const page = await pageFor(ada);
  const sentence = page.getByRole('heading', { level: 1 });

  await page.goto('/translations');
  const seen = [];
  for (let i = 0; i < 3; i += 1) {
    const before = await sentence.innerText();
    await random(page).click();
    await expect(sentence).not.toHaveText(before);
    seen.push(await sentence.innerText());
  }
  expect([...seen].sort()).toEqual(['One.', 'Three.', 'Two.']); // each once, in some order
  await expect(page.getByText('Tres, mejor.')).toHaveCount(seen.at(-1) === 'Three.' ? 1 : 0);

  // All seen: the round starts again, but never with the one on screen.
  const current = await sentence.innerText();
  await random(page).click();
  await expect(sentence).not.toHaveText(current);
});

test('from the list, the random pick keeps to the language chosen there', async ({ create, page }) => {
  const bora = await create.user('Bora');
  await create.translation(await create.sentence('One.'), bora, 'Uno.', 'es');
  const french = await create.translation(await create.sentence('Two.'), bora, 'Deux.', 'fr');

  await page.goto('/translations?lang=fr');
  await random(page).click();
  await expect(page).toHaveURL(`/translations/${french.id}`);
});

test('with only the one on screen, it says there is no other', async ({ create, page }) => {
  const only = await create.translation(await create.sentence('One.'), await create.user('Bora'), 'Uno.');
  await page.goto(`/translations/${only.id}`);
  await random(page).click();
  await expect(page.getByText('There is no other translation here yet.')).toBeVisible();
});
