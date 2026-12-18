import { test, expect } from '../support/fixtures.js';
import { sessionFor } from '../support/fixtures.js';
import { API_URL } from '../support/env.js';

const LIMIT = 2000;

test('the forms stop at the length limit', async ({ create, pageFor }) => {
  const ada = await create.user('Ada');
  const sentence = await create.sentence('Call me Ishmael.');
  const boras = await create.translation(sentence, await create.user('Bora'), 'Llamadme Ismael.');
  const page = await pageFor(ada);

  await page.goto(`/sentences/${sentence.id}?lang=es`);
  const box = page.getByLabel('Your translation');
  await box.fill('a'.repeat(LIMIT + 50));
  await expect(box).toHaveValue('a'.repeat(LIMIT));

  await page.goto(`/translations/${boras.id}`);
  const nit = page.getByRole('textbox').first();
  await nit.fill('b'.repeat(LIMIT + 50));
  await expect(nit).toHaveValue('b'.repeat(LIMIT));
});

test('the backend refuses text over the limit, and huge requests', async ({ create, request, pool }) => {
  const ada = await create.user('Ada');
  const sentence = await create.sentence('Call me Ishmael.');
  const headers = { Authorization: `Bearer ${sessionFor(ada).sessionToken}` };

  const tooLong = await request.post(`${API_URL}/translations`, {
    headers, data: { passageId: sentence.id, translatedText: 'a'.repeat(LIMIT + 1), targetLanguage: 'es' },
  });
  expect(tooLong.status()).toBe(400);
  expect((await tooLong.json()).error).toBe('The translation can be at most 2,000 characters.');

  const justRight = await request.post(`${API_URL}/translations`, {
    headers, data: { passageId: sentence.id, translatedText: '가'.repeat(LIMIT), targetLanguage: 'ko' },
  });
  expect(justRight.status()).toBe(201);
  const { rows } = await pool.query('select text from translations');
  expect(rows[0].text).toBe('가'.repeat(LIMIT)); // multi-byte text arrives whole

  const nit = await request.post(`${API_URL}/comments`, {
    headers, data: { translationId: (await justRight.json()).id, text: 'b'.repeat(LIMIT + 1) },
  });
  expect(nit.status()).toBe(400);

  const sentenceTooLong = await request.post(`${API_URL}/sentences`, {
    headers, data: { originalText: 'c'.repeat(LIMIT + 1), sourceLanguage: 'en' },
  });
  expect(sentenceTooLong.status()).toBe(400);

  const huge = await request.post(`${API_URL}/comments`, {
    headers, data: { translationId: 1, text: 'd'.repeat(200 * 1024) },
  }).catch((error) => error);
  // Either the 413 arrives, or the server closes the connection mid-upload.
  if (!(huge instanceof Error)) expect(huge.status()).toBe(413);
});

test('there is no debug page', async ({ request }) => {
  expect((await request.get(`${API_URL}/debug`)).status()).toBe(404);
});
