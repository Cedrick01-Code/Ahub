import express from 'express';
import { authenticate } from '../middleware/auth.js';
import { translateTexts } from '../services/googleTranslate.js';

const router = express.Router();
const asyncRoute = fn => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
const supportedLanguages = new Set(['en', 'fr', 'rw']);
const requestWindows = new Map();
const MAX_TEXT_LENGTH = 5000;
const MAX_TEXTS = 10;
const MAX_TOTAL_LENGTH = 20000;

function allowTranslationRate(req, res, next) {
  const userId = String(req.user._id);
  const now = Date.now();
  const windowStart = now - 60_000;
  const recent = (requestWindows.get(userId) || []).filter(timestamp => timestamp > windowStart);
  if (recent.length >= 30) {
    return res.status(429).json({ message: 'Translation limit reached. Please wait one minute and try again.' });
  }
  recent.push(now);
  requestWindows.set(userId, recent);
  if (requestWindows.size > 5000) {
    for (const [id, timestamps] of requestWindows) {
      if (!timestamps.some(timestamp => timestamp > windowStart)) requestWindows.delete(id);
    }
  }
  return next();
}

router.post('/', authenticate, allowTranslationRate, asyncRoute(async (req, res) => {
  const { texts, targetLanguage, sourceLanguage } = req.body || {};
  if (!Array.isArray(texts) || texts.length < 1 || texts.length > MAX_TEXTS) {
    return res.status(400).json({ message: 'Provide between 1 and 10 text items to translate.' });
  }
  if (!supportedLanguages.has(targetLanguage)) {
    return res.status(400).json({ message: 'Target language must be en, fr, or rw.' });
  }
  if (sourceLanguage != null && !supportedLanguages.has(sourceLanguage)) {
    return res.status(400).json({ message: 'Source language must be en, fr, or rw.' });
  }
  if (texts.some(text => typeof text !== 'string' || !text.trim() || text.length > MAX_TEXT_LENGTH)) {
    return res.status(400).json({ message: 'Each text must be a non-empty string of up to 5,000 characters.' });
  }
  if (texts.reduce((total, text) => total + text.length, 0) > MAX_TOTAL_LENGTH) {
    return res.status(400).json({ message: 'The combined text cannot exceed 20,000 characters.' });
  }

  const translations = await translateTexts(texts, targetLanguage, sourceLanguage);
  return res.json({ data: { translations, targetLanguage } });
}));

export default router;
