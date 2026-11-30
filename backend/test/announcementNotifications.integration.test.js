import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { randomUUID } from 'node:crypto';
import User from '../src/models/User.js';
import { Notification } from '../src/models/Operations.js';
import { notifyAnnouncementRecipients } from '../src/services/announcementNotifications.js';

const mongoUri = process.env.MONGODB_URI;
const createdUserIds = [];
let announcementId;

before(async () => {
  if (!mongoUri) return;
  await mongoose.connect(mongoUri);
  await Notification.init();
});

after(async () => {
  if (mongoUri && mongoose.connection.readyState === 1) {
    if (announcementId) await Notification.deleteMany({ entityId: announcementId });
    if (createdUserIds.length) await User.deleteMany({ _id: { $in: createdUserIds } });
    await mongoose.disconnect();
  }
});

test('MongoDB notification delivery persists once per eligible recipient and is safe to retry', {
  skip: !mongoUri
}, async () => {
  const suffix = randomUUID().replaceAll('-', '');
  const base = {
    passwordHash: 'test-only-not-a-real-password-hash',
    status: 'active',
    province: 'Eastern',
    district: 'Kayonza',
    sector: 'Ruhuha',
    regionScope: 'Ruhuha'
  };
  const author = await User.create({
    ...base, fullName: 'Announcement Test Publisher', email: `publisher-${suffix}@example.test`,
    phone: `+2507${suffix.slice(0, 8)}`, portal: 'sector', role: 'sector'
  });
  const farmer = await User.create({
    ...base, fullName: 'Announcement Test Farmer', email: `farmer-${suffix}@example.test`,
    phone: `+2508${suffix.slice(0, 8)}`, portal: 'farmer', role: 'farmer'
  });
  const customer = await User.create({
    ...base, fullName: 'Announcement Test Customer', email: `customer-${suffix}@example.test`,
    phone: `+2509${suffix.slice(0, 8)}`, portal: 'customer', role: 'customer'
  });
  const outside = await User.create({
    ...base, fullName: 'Announcement Test Outside', email: `outside-${suffix}@example.test`,
    phone: `+2506${suffix.slice(0, 8)}`, portal: 'farmer', role: 'farmer', sector: 'Mukarange'
  });
  createdUserIds.push(author._id, farmer._id, customer._id, outside._id);

  announcementId = new mongoose.Types.ObjectId();
  const announcement = {
    _id: announcementId,
    authorId: author._id,
    title: 'Integration test announcement',
    body: 'A controlled test message.',
    level: 'local',
    province: 'Eastern',
    district: 'Kayonza',
    sector: 'Ruhuha',
    status: 'published',
    priority: 'normal'
  };

  const first = await notifyAnnouncementRecipients(announcement, {
    UserModel: User,
    NotificationModel: Notification
  });
  const storedAfterFirstDelivery = await Notification.find({ entityId: announcementId }).lean();

  const second = await notifyAnnouncementRecipients(announcement, {
    UserModel: User,
    NotificationModel: Notification
  });
  const storedAfterRetry = await Notification.find({ entityId: announcementId }).lean();

  assert.equal(first.recipientCount, 2);
  assert.equal(first.insertedCount, 2);
  assert.equal(storedAfterFirstDelivery.length, 2);
  assert.equal(second.recipientCount, 2);
  assert.equal(second.insertedCount, 0);
  assert.equal(storedAfterRetry.length, 2);
  assert.deepEqual(
    storedAfterRetry.map(item => String(item.userId)).sort(),
    [String(farmer._id), String(customer._id)].sort()
  );
  assert.ok(storedAfterRetry.every(item => item.entityType === 'announcement'));
});
