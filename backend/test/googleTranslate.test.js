import test from 'node:test';
import assert from 'node:assert/strict';
import { translateTexts } from '../src/services/googleTranslate.js';

test('translateTexts sends text and target language to Google from the server', async t => {
  const originalFetch = globalThis.fetch;
  const originalKey = process.env.GOOGLE_TRANSLATE_API_KEY;
  process.env.GOOGLE_TRANSLATE_API_KEY = 'server-only-test-key';
  let captured;
  globalThis.fetch = async (url, options) => {
    captured = { url: String(url), options, body: JSON.parse(options.body) };
    return {
      ok: true,
      json: async () => ({ data: { translations: [{ translatedText: 'Muraho' }, { translatedText: 'Murakoze' }] } }),
    };
  };
  t.after(() => {
    globalThis.fetch = originalFetch;
    if (originalKey === undefined) delete process.env.GOOGLE_TRANSLATE_API_KEY;
    else process.env.GOOGLE_TRANSLATE_API_KEY = originalKey;
  });

  const result = await translateTexts(['Hello', 'Thank you'], 'rw', 'en');
  assert.deepEqual(result, ['Muraho', 'Murakoze']);
  assert.match(captured.url, /key=server-only-test-key/);
  assert.deepEqual(captured.body, { q: ['Hello', 'Thank you'], target: 'rw', source: 'en', format: 'text' });
});

test('translateTexts reports missing server credentials without calling Google', async t => {
  const originalKey = process.env.GOOGLE_TRANSLATE_API_KEY;
  delete process.env.GOOGLE_TRANSLATE_API_KEY;
  t.after(() => {
    if (originalKey !== undefined) process.env.GOOGLE_TRANSLATE_API_KEY = originalKey;
  });
  await assert.rejects(() => translateTexts(['Hello'], 'fr'), {
    message: 'Google Cloud Translation is not configured on the server.',
    status: 503,
  });
});
