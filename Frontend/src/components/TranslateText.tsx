import { useState } from 'react';
import { Languages, Loader2, RotateCcw } from 'lucide-react';
import { getLanguage } from '../lib/i18n';
import { translateContent, type AHubLanguage } from '../lib/translationApi';

interface TranslateTextProps {
  text: string;
  className?: string;
  label?: string;
  showOriginalLabel?: string;
}

export function TranslateText({
  text,
  className = '',
  label = 'Translate',
  showOriginalLabel = 'Show original',
}: TranslateTextProps) {
  const [translated, setTranslated] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleTranslate = async () => {
    if (translated !== null) {
      setTranslated(null);
      setError('');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const target = getLanguage() as AHubLanguage;
      const [result] = await translateContent(text, target);
      setTranslated(result);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Translation failed.');
    } finally {
      setLoading(false);
    }
  };

  if (!text?.trim()) return null;

  return (
    <div className={className}>
      <button
        type="button"
        onClick={handleTranslate}
        disabled={loading}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-emerald-700 hover:text-emerald-900 disabled:opacity-60"
        aria-live="polite"
      >
        {loading ? <Loader2 size={15} className="animate-spin" /> : translated !== null ? <RotateCcw size={15} /> : <Languages size={15} />}
        {loading ? 'Translating…' : translated !== null ? showOriginalLabel : label}
      </button>
      {translated !== null && <p className="mt-2 whitespace-pre-wrap">{translated}</p>}
      {error && <p role="alert" className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
  );
}
