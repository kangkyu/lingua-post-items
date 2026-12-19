import { test, expect, sessionFor } from '../support/fixtures.js';

test('a visitor sees the landing page and can browse without signing in', async ({ page, create }) => {
  const bora = await create.user('Bora');
  const sentence = await create.sentence('The mass of men lead lives of quiet desperation.');
  await create.translation(sentence, bora, 'La mayoría vive en callada desesperación.');

  await page.goto('/');
  await expect(page).toHaveTitle('Translaticism');
  await expect(page.getByRole('heading', { name: /Make it better/ })).toBeVisible();

  await page.getByRole('link', { name: 'Browse translations' }).click();
  await page.getByRole('link', { name: /La mayoría vive/ }).click();

  await expect(page.getByRole('heading', { name: sentence.text })).toBeVisible();
  await expect(page.getByText('No nitpicks yet.')).toBeVisible();
  await expect(page.getByRole('textbox')).toHaveCount(0);
});

test('a visitor gets a random translation, and is asked to sign in to nitpick it', async ({ page, create }) => {
  const boras = await create.translation(await create.sentence('Call me Ishmael.'), await create.user('Bora'), 'Llamadme Ismael.');

  await page.goto('/');
  await page.getByRole('button', { name: 'Nitpick a random one' }).click();
  await expect(page).toHaveURL(`/translations/${boras.id}`);
  await expect(page.getByText('to nitpick this translation.')).toBeVisible();
  await expect(page.getByRole('textbox')).toHaveCount(0);
});

test('the old nitpick page is gone', async ({ page }) => {
  await page.goto('/nitpick');
  await expect(page.getByRole('button', { name: 'Skip' })).toHaveCount(0);
});

test('someone signed in skips the landing page', async ({ create, pageFor }) => {
  const page = await pageFor(await create.user('Ada'));
  await page.goto('/');
  await expect(page).toHaveURL('/translations');
});

// Google itself cannot be driven from a test, so this starts where Google
// hands back, with the backend's check of the ID token stubbed.
test('coming back from Google signs you in', async ({ page, create }) => {
  const ada = await create.user('Ada');
  let received;
  await page.route('**/auth/validate-token', (route) => {
    received = route.request().postDataJSON();
    return route.fulfill({ json: { success: true, ...sessionFor(ada) } });
  });

  await page.goto('/auth/callback#id_token=from-google');

  await expect(page).toHaveURL('/translations');
  await expect(page.getByRole('button', { name: 'Ada' })).toBeVisible();
  expect(received).toEqual({ idToken: 'from-google' });
});

test('a session that is no longer valid returns you to the landing page', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => {
    localStorage.setItem('user', JSON.stringify({ id: 1, email: 'ada@example.test' }));
    localStorage.setItem('sessionToken', 'not-a-valid-token');
  });

  await page.goto('/dashboard');

  await expect(page.getByRole('heading', { name: /Make it better/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /Sign in/ })).toBeVisible();
});
