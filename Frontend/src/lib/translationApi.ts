import { API_BASE_URL } from './apiBase';

export type AHubLanguage = 'en' | 'fr' | 'rw';

export async function translateContent(
  texts: string | string[],
  targetLanguage: AHubLanguage,
  sourceLanguage?: AHubLanguage,
): Promise<string[]> {
  const token = localStorage.getItem('ahub_token');
  if (!token) throw new Error('Sign in to translate content.');

  const response = await fetch(`${API_BASE_URL}/api/translate`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      texts: Array.isArray(texts) ? texts : [texts],
      targetLanguage,
      ...(sourceLanguage ? { sourceLanguage } : {}),
    }),
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(result.message || 'Translation could not be completed.');
  }
  return result.data.translations as string[];
}
