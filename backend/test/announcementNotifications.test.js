import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildAnnouncementNotificationOperations,
  isAnnouncementVisibleToUser,
  notifyAnnouncementRecipients,
  resolveAnnouncementRecipients
} from '../src/services/announcementNotifications.js';

const announcement = {
  _id: 'ann-100',
  authorId: 'staff-1',
  title: 'Vaccination campaign',
  body: 'Vaccination starts Monday.',
  level: 'local',
  province: 'Eastern',
  district: 'Kayonza',
  sector: 'Ruhuha',
  status: 'published',
  priority: 'urgent'
};

const users = [
  { _id: 'staff-1', portal: 'sector', status: 'active', province: 'Eastern', district: 'Kayonza', sector: 'Ruhuha' },
  { _id: 'farmer-1', portal: 'farmer', status: 'active', province: 'Eastern', district: 'Kayonza', sector: 'Ruhuha' },
  { _id: 'customer-1', portal: 'customer', status: 'active', province: 'Eastern', district: 'Kayonza', sector: 'Ruhuha' },
  { _id: 'vet-2', portal: 'sector', status: 'active', province: 'Eastern', district: 'Kayonza', sector: 'Ruhuha' },
  { _id: 'district-vet', portal: 'district', status: 'active', province: 'Eastern', district: 'Kayonza', sector: '' },
  { _id: 'province-vet', portal: 'province', status: 'active', province: 'Eastern', district: '', sector: '' },
  { _id: 'rab-admin', portal: 'rab', status: 'active', province: '', district: '', sector: '' },
  { _id: 'vet-1', portal: 'sector', status: 'active', province: 'Eastern', district: 'Kayonza', sector: 'Mukarange' },
  { _id: 'farmer-2', portal: 'farmer', status: 'suspended', province: 'Eastern', district: 'Kayonza', sector: 'Ruhuha' },
  { _id: 'nsg-1', portal: 'nsg', status: 'active', province: 'Eastern', district: 'Kayonza', sector: 'Ruhuha' }
];

test('sector announcement reaches active recipients in the target sector and its staff hierarchy', () => {
  const recipients = resolveAnnouncementRecipients(announcement, users);
  assert.deepEqual(recipients.map(user => user._id), ['farmer-1', 'customer-1', 'vet-2', 'district-vet', 'province-vet', 'rab-admin']);
});

test('announcement audience checks reject unpublished and out-of-region notices', () => {
  assert.equal(isAnnouncementVisibleToUser(users[1], { ...announcement, status: 'draft' }), false);
  assert.equal(isAnnouncementVisibleToUser(users.find(user => user._id === 'vet-1'), announcement), false);
});

test('national announcements reach all active supported portals except the author and NSG', () => {
  const national = { ...announcement, level: 'national' };
  const recipients = resolveAnnouncementRecipients(national, users);
  assert.deepEqual(recipients.map(user => user._id), ['farmer-1', 'customer-1', 'vet-2', 'district-vet', 'province-vet', 'rab-admin', 'vet-1']);
});

test('notification upserts use a stable per-announcement, per-recipient idempotency key', () => {
  const recipients = resolveAnnouncementRecipients(announcement, users);
  const operations = buildAnnouncementNotificationOperations(announcement, recipients);
  assert.equal(operations.length, 6);
  assert.equal(operations[0].updateOne.filter.dedupeKey, 'announcement:ann-100:farmer-1');
  assert.equal(operations[0].updateOne.upsert, true);
  assert.equal(operations[0].updateOne.update.$setOnInsert.entityType, 'announcement');
  assert.match(operations[0].updateOne.update.$setOnInsert.title, /^Urgent announcement:/);
});

test('notification delivery persists one idempotent notification operation per eligible recipient', async () => {
  let capturedFilter;
  let capturedOperations;
  const UserModel = {
    find(filter) {
      assert.equal(filter.status, 'active');
      return {
        select() {
          return {
            lean: async () => users
          };
        }
      };
    }
  };
  const NotificationModel = {
    async bulkWrite(operations, options) {
      capturedOperations = operations;
      assert.equal(options.ordered, false);
      return { upsertedCount: operations.length };
    }
  };

  const result = await notifyAnnouncementRecipients(announcement, {
    UserModel,
    NotificationModel
  });

  capturedFilter = capturedOperations[0].updateOne.filter;
  assert.equal(result.recipientCount, 6);
  assert.equal(result.insertedCount, 6);
  assert.equal(capturedOperations.length, 6);
  assert.equal(capturedFilter.dedupeKey, 'announcement:ann-100:farmer-1');
});

test('province and district notices flow down to assigned staff', () => {
  const provinceNotice = { ...announcement, level: 'province' };
  const districtNotice = { ...announcement, level: 'district' };
  assert.equal(isAnnouncementVisibleToUser(users.find(user => user._id === 'district-vet'), provinceNotice), true);
  assert.equal(isAnnouncementVisibleToUser(users.find(user => user._id === 'vet-2'), districtNotice), true);
  assert.equal(isAnnouncementVisibleToUser(users.find(user => user._id === 'vet-1'), districtNotice), true);
});

test('RAB administrators receive every geographic level', () => {
  const rab = users.find(user => user._id === 'rab-admin');
  for (const level of ['province', 'district', 'local', 'national']) {
    assert.equal(isAnnouncementVisibleToUser(rab, { ...announcement, level }), true);
  }
});
