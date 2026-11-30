import { BackgroundJobHealth } from '../models/Security.js';

export const markJobStarted = async (key, name) => {
  const cutoff = new Date(Date.now() - 60 * 1000);
  await BackgroundJobHealth.updateOne(
    { key, $or: [{ lastStartedAt: null }, { lastStartedAt: { $lt: cutoff } }] },
    { $set: { name, status: 'running', lastStartedAt: new Date(), lastError: '' } },
    { upsert: true },
  );
};

export const markJobSucceeded = async (key, name) => {
  const cutoff = new Date(Date.now() - 60 * 1000);
  await BackgroundJobHealth.updateOne(
    { key, $or: [{ lastCompletedAt: null }, { lastCompletedAt: { $lt: cutoff } }] },
    { $set: { name, status: 'healthy', lastCompletedAt: new Date(), lastError: '' }, $inc: { runCount: 1 } },
    { upsert: true },
  );
};

export const markJobFailed = async (key, name, error) => {
  await BackgroundJobHealth.updateOne(
    { key },
    { $set: { name, status: 'failed', lastCompletedAt: new Date(), lastError: String(error?.message || error || 'Unknown error').slice(0, 1000) }, $inc: { runCount: 1, failureCount: 1 } },
    { upsert: true },
  );
};
