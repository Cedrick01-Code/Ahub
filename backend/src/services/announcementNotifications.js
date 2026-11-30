import { canAccessRegion } from '../utils/regionAccess.js';

const staffPortals = ['sector', 'district', 'province', 'rab'];
const recipientPortals = ['farmer', 'customer', ...staffPortals];

const same = (left, right) =>
  String(left ?? '').trim().toLocaleLowerCase() === String(right ?? '').trim().toLocaleLowerCase();

export const isAnnouncementVisibleToUser = (user, announcement) => {
  if (!user || !announcement || announcement.status !== 'published' || user.portal === 'nsg') {
    return false;
  }

  if (announcement.level === 'national' || user.portal === 'rab') return true;
  if (staffPortals.includes(user.portal)) {
    if (announcement.level === 'province') {
      return Boolean(user.province) && same(user.province, announcement.province);
    }
    if (announcement.level === 'district') {
      if (user.portal === 'province') {
        return Boolean(user.province) && same(user.province, announcement.province);
      }
      return Boolean(user.district) && same(user.district, announcement.district) &&
        (!user.province || same(user.province, announcement.province));
    }
    return canAccessRegion(user, announcement);
  }

  if (!['farmer', 'customer'].includes(user.portal)) return false;
  if (announcement.level === 'province') return Boolean(user.province) && same(user.province, announcement.province);
  if (announcement.level === 'district') {
    return Boolean(user.district) && same(user.district, announcement.district) &&
      (!user.province || same(user.province, announcement.province));
  }
  if (announcement.level === 'local') {
    return Boolean(user.sector) && same(user.sector, announcement.sector) &&
      (!user.district || same(user.district, announcement.district)) &&
      (!user.province || same(user.province, announcement.province));
  }
  return false;
};

export const resolveAnnouncementRecipients = (announcement, users) =>
  users.filter(user =>
    user.status === 'active' &&
    recipientPortals.includes(user.portal) &&
    String(announcement.authorId?._id || announcement.authorId) !== String(user._id) &&
    isAnnouncementVisibleToUser(user, announcement)
  );

export const buildAnnouncementNotificationOperations = (announcement, recipients) =>
  recipients.map(user => {
    const dedupeKey = `announcement:${announcement._id}:${user._id}`;
    return {
      updateOne: {
        filter: { dedupeKey },
        update: {
          $setOnInsert: {
            userId: user._id,
            title: announcement.priority === 'urgent'
              ? `Urgent announcement: ${announcement.title}`
              : `New announcement: ${announcement.title}`,
            body: String(announcement.body || '').slice(0, 2000),
            entityType: 'announcement',
            entityId: announcement._id,
            dedupeKey
          }
        },
        upsert: true
      }
    };
  });

export const notifyAnnouncementRecipients = async (
  announcement,
  { UserModel, NotificationModel } = {}
) => {
  if (!UserModel || !NotificationModel) {
    throw new Error('UserModel and NotificationModel are required for notification delivery.');
  }
  const users = await UserModel.find({
    status: 'active',
    portal: { $in: recipientPortals }
  }).select('_id portal status province district sector regionScope').lean();

  const recipients = resolveAnnouncementRecipients(announcement, users);
  if (!recipients.length) return { recipientCount: 0, insertedCount: 0 };

  const operations = buildAnnouncementNotificationOperations(announcement, recipients);
  const result = await NotificationModel.bulkWrite(operations, { ordered: false });
  return {
    recipientCount: recipients.length,
    insertedCount: Number(result.upsertedCount || 0)
  };
};
