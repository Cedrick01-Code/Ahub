import { BackgroundJobHealth } from '../models/Security.js';

export const markJobStarted = async (key, name) => {
  const cutoff = new Date(Date.now() - 60 * 1000);
  const record = await BackgroundJobHealth.findOne({ key });
  if (!record) {
    await BackgroundJobHealth.create({ key, name, status: 'running', lastStartedAt: new Date() });
    return;
  }
  if (!record.lastStartedAt || record.lastStartedAt < cutoff) {
    record.name = name;
    record.status = 'running';
    record.lastStartedAt = new Date();
    record.lastError = '';
    await record.save();
  }
};

export const markJobSucceeded = async (key, name) => {
  const cutoff = new Date(Date.now() - 60 * 1000);
  const record = await BackgroundJobHealth.findOne({ key });
  if (!record) {
    await BackgroundJobHealth.create({ key, name, status: 'healthy', lastCompletedAt: new Date(), runCount: 1 });
    return;
  }
  if (!record.lastCompletedAt || record.lastCompletedAt < cutoff) {
    record.name = name;
    record.status = 'healthy';
    record.lastCompletedAt = new Date();
    record.lastError = '';
    record.runCount = Number(record.runCount || 0) + 1;
    await record.save();
  }
};

export const markJobFailed = async (key, name, error) => {
  await BackgroundJobHealth.updateOne(
    { key },
    { $set: { name, status: 'failed', lastCompletedAt: new Date(), lastError: String(error?.message || error || 'Unknown error').slice(0, 1000) }, $inc: { runCount: 1, failureCount: 1 } },
    { upsert: true },
  );
};
