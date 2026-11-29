const GOOGLE_TRANSLATE_URL = 'https://translation.googleapis.com/language/translate/v2';

export async function translateTexts(texts, targetLanguage, sourceLanguage) {
  const apiKey = process.env.GOOGLE_TRANSLATE_API_KEY;
  if (!apiKey) {
    const error = new Error('Google Cloud Translation is not configured on the server.');
    error.status = 503;
    throw error;
  }

  const params = new URLSearchParams({ key: apiKey });
  const response = await fetch(`${GOOGLE_TRANSLATE_URL}?${params.toString()}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      q: texts,
      target: targetLanguage,
      ...(sourceLanguage ? { source: sourceLanguage } : {}),
      format: 'text',
    }),
    signal: AbortSignal.timeout(15_000),
  });

  const result = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error('Google Cloud Translation could not complete the request.');
    error.status = response.status === 429 ? 503 : 502;
    throw error;
  }

  const translations = result?.data?.translations;
  if (!Array.isArray(translations) || translations.length !== texts.length) {
    const error = new Error('Google Cloud Translation returned an unexpected response.');
    error.status = 502;
    throw error;
  }

  return translations.map(item => item.translatedText);
}
