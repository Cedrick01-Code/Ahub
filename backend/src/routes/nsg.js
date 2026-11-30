import express from 'express';
import mongoose from 'mongoose';
import User from '../models/User.js';
import AccountRequest from '../models/AccountRequest.js';
import { AuditEvent } from '../models/Governance.js';
import { authenticate, allowPortals } from '../middleware/auth.js';
import { SecurityEvent, SecurityIncident, SecurityAlert, SecuritySession, SecurityPolicy, SecurityBackupRecord, ApiRequestMetric, BackgroundJobHealth } from '../models/Security.js';

const router = express.Router();
const asyncRoute = fn => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
const safeId = value => mongoose.isValidObjectId(value);
const pageParams = query => ({ page: Math.max(1, Number(query.page) || 1), limit: Math.min(100, Math.max(1, Number(query.limit) || 25)) });
const audit = (req, action, resourceType, resourceId = '', metadata = {}) => AuditEvent.create({
  actorId: req.user._id, actorPortal: req.user.portal, action, resourceType,
  resourceId: String(resourceId || ''), ipAddress: req.ip,
  userAgent: String(req.headers['user-agent'] || '').slice(0, 500), metadata,
});
const event = (req, eventType, severity, description, metadata = {}) => SecurityEvent.create({
  eventType, severity, actorId: req.user?._id || null, actorName: req.user?.fullName || '',
  actorEmail: req.user?.email || '', actorPortal: req.user?.portal || '',
  description, ipAddress: req.ip, userAgent: String(req.headers['user-agent'] || '').slice(0, 500), metadata,
});
const DEFAULT_POLICIES = [
  { key: 'official_mfa', name: 'Official account MFA', description: 'Require multi-factor authentication for official AHub portals.', enabled: true, settings: { portals: ['nsg', 'rab', 'province', 'district', 'sector'] } },
  { key: 'session_controls', name: 'Session controls', description: 'Track authenticated sessions and allow NSG to revoke compromised sessions.', enabled: true, settings: { maxSessionAgeDays: 7, revokeOnPasswordChange: true } },
  { key: 'login_monitoring', name: 'Login monitoring', description: 'Record successful and failed authentication attempts for security review.', enabled: true, settings: { alertAfterFailedAttempts: 5, monitoringWindowMinutes: 15 } },
  { key: 'audit_retention', name: 'Audit trail protection', description: 'Keep privileged actions in append-only audit records.', enabled: true, settings: { retentionDays: 3650, immutable: true } },
  { key: 'incident_escalation', name: 'Incident escalation', description: 'Escalate high and critical incidents for prompt review.', enabled: true, settings: { notifyAtSeverity: 'high' } },
];

router.use(authenticate, allowPortals('nsg'));

router.get('/overview', asyncRoute(async (_req, res) => {
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const [users, activeUsers, suspendedUsers, pendingRab, openIncidents, criticalIncidents, events24h, failedLogins, activeSessions, unreadAlerts, recentEvents, recentIncidents] = await Promise.all([
    User.countDocuments({}), User.countDocuments({ status: 'active' }), User.countDocuments({ status: 'suspended' }),
    AccountRequest.countDocuments({ portal: 'rab', parentPortal: 'nsg', status: 'pending_approval' }),
    SecurityIncident.countDocuments({ status: { $in: ['open', 'investigating', 'contained'] } }),
    SecurityIncident.countDocuments({ severity: 'critical', status: { $nin: ['resolved', 'closed'] } }),
    SecurityEvent.countDocuments({ occurredAt: { $gte: since } }),
    SecurityEvent.countDocuments({ eventType: 'auth.login.failed', occurredAt: { $gte: since } }),
    SecuritySession.countDocuments({ status: 'active', expiresAt: { $gt: new Date() } }),
    SecurityAlert.countDocuments({ status: 'unread' }),
    SecurityEvent.find().sort({ occurredAt: -1 }).limit(8).lean(),
    SecurityIncident.find({ status: { $nin: ['resolved', 'closed'] } }).sort({ createdAt: -1 }).limit(5).lean(),
  ]);
  res.json({ data: { users, activeUsers, suspendedUsers, pendingRab, openIncidents, criticalIncidents, events24h, failedLogins, activeSessions, unreadAlerts, recentEvents, recentIncidents, database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected', uptimeSeconds: Math.floor(process.uptime()) } });
}));

router.get('/users', asyncRoute(async (req, res) => {
  const { page, limit } = pageParams(req.query);
  const filter = {};
  if (req.query.portal) filter.portal = String(req.query.portal);
  if (req.query.status) filter.status = String(req.query.status);
  if (req.query.search) {
    const search = String(req.query.search).slice(0, 100);
    filter.$or = [{ fullName: { $regex: search, $options: 'i' } }, { email: { $regex: search, $options: 'i' } }, { phone: { $regex: search, $options: 'i' } }];
  }
  const [records, total] = await Promise.all([
    User.find(filter).select('fullName email phone portal role status province district sector lastLoginAt mfaEnabled createdAt').sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    User.countDocuments(filter),
  ]);
  res.json({ data: records, total, page, limit, totalPages: Math.ceil(total / limit) });
}));

router.patch('/users/:id/status', asyncRoute(async (req, res) => {
  if (!safeId(req.params.id)) return res.status(400).json({ message: 'Invalid user id.' });
  const { status, reason } = req.body || {};
  if (!['active', 'suspended'].includes(status)) return res.status(400).json({ message: 'Status must be active or suspended.' });
  const target = await User.findById(req.params.id);
  if (!target) return res.status(404).json({ message: 'User not found.' });
  if (String(target._id) === String(req.user._id)) return res.status(409).json({ message: 'You cannot change your own security status.' });
  if (status === 'active' && target.status !== 'suspended') return res.status(409).json({ message: 'Only a previously suspended account can be reactivated here. Pending and rejected accounts must follow the approval workflow.' });
  if (target.portal === 'nsg' && status === 'suspended') {
    const activeNsg = await User.countDocuments({ portal: 'nsg', status: 'active' });
    if (activeNsg <= 1) return res.status(409).json({ message: 'The last active NSG administrator cannot be suspended.' });
  }
  const previousStatus = target.status;
  target.status = status;
  target.tokenVersion = Number(target.tokenVersion || 0) + 1;
  await target.save();
  await Promise.all([
    SecuritySession.updateMany({ userId: target._id, status: 'active' }, { $set: { status: 'revoked', revokedAt: new Date(), revokedBy: req.user._id } }),
    audit(req, 'security.user_status_changed', 'User', target._id, { previousStatus, status, reason: String(reason || '').slice(0, 500) }),
    event(req, 'security.user_status_changed', status === 'suspended' ? 'high' : 'medium', `Account ${target.email} changed from ${previousStatus} to ${status}.`, { targetUserId: String(target._id), reason: String(reason || '').slice(0, 500) }),
  ]);
  res.json({ message: `Account ${status}.`, data: { id: target._id, status: target.status } });
}));

router.get('/events', asyncRoute(async (req, res) => {
  const { page, limit } = pageParams(req.query);
  const filter = {};
  if (req.query.severity) filter.severity = String(req.query.severity);
  if (req.query.eventType) filter.eventType = String(req.query.eventType).slice(0, 100);
  if (req.query.search) {
    const q = String(req.query.search).slice(0, 100);
    filter.$or = [{ description: { $regex: q, $options: 'i' } }, { actorEmail: { $regex: q, $options: 'i' } }, { ipAddress: { $regex: q, $options: 'i' } }];
  }
  const [records, total] = await Promise.all([
    SecurityEvent.find(filter).sort({ occurredAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    SecurityEvent.countDocuments(filter),
  ]);
  res.json({ data: records, total, page, limit, totalPages: Math.ceil(total / limit) });
}));

router.get('/incidents', asyncRoute(async (req, res) => {
  const { page, limit } = pageParams(req.query);
  const filter = {};
  if (req.query.status) filter.status = String(req.query.status);
  if (req.query.severity) filter.severity = String(req.query.severity);
  const [records, total] = await Promise.all([
    SecurityIncident.find(filter).populate('assignedTo', 'fullName email').populate('createdBy', 'fullName email').sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    SecurityIncident.countDocuments(filter),
  ]);
  res.json({ data: records, total, page, limit, totalPages: Math.ceil(total / limit) });
}));

router.post('/incidents', asyncRoute(async (req, res) => {
  const { title, description, category, severity } = req.body || {};
  if (!String(title || '').trim() || !String(description || '').trim()) return res.status(400).json({ message: 'Title and description are required.' });
  const record = await SecurityIncident.create({ title: String(title).trim(), description: String(description).trim(), category, severity, createdBy: req.user._id, timeline: [{ action: 'created', note: 'Incident opened by NSG.', actorId: req.user._id }] });
  await Promise.all([
    audit(req, 'security.incident_created', 'SecurityIncident', record._id, { severity: record.severity, category: record.category }),
    event(req, 'security.incident.created', record.severity, `Incident opened: ${record.title}`, { incidentId: String(record._id) }),
  ]);
  if (['high', 'critical'].includes(record.severity)) await SecurityAlert.create({ title: ` ${record.severity.toUpperCase()} security incident`, message: record.title, severity: record.severity, source: 'incident' });
  res.status(201).json({ data: record });
}));

router.patch('/incidents/:id', asyncRoute(async (req, res) => {
  if (!safeId(req.params.id)) return res.status(400).json({ message: 'Invalid incident id.' });
  const record = await SecurityIncident.findById(req.params.id);
  if (!record) return res.status(404).json({ message: 'Incident not found.' });
  const { status, severity, assignedTo, note, evidence } = req.body || {};
  if (status && !['open', 'investigating', 'contained', 'resolved', 'closed'].includes(status)) return res.status(400).json({ message: 'Invalid incident status.' });
  if (severity && !['low', 'medium', 'high', 'critical'].includes(severity)) return res.status(400).json({ message: 'Invalid incident severity.' });
  if (assignedTo) {
    if (!safeId(assignedTo)) return res.status(400).json({ message: 'Invalid assignee.' });
    const assignee = await User.findOne({ _id: assignedTo, portal: 'nsg', status: 'active' }).select('_id');
    if (!assignee) return res.status(400).json({ message: 'Assignee must be an active NSG officer.' });
    record.assignedTo = assignee._id;
  }
  if (status) record.status = status;
  if (severity) record.severity = severity;
  if (status === 'resolved' || status === 'closed') record.resolvedAt = new Date();
  if (evidence && typeof evidence.label === 'string' && typeof evidence.reference === 'string') {
    record.evidence.push({ label: evidence.label.slice(0, 120), reference: evidence.reference.slice(0, 1000), addedBy: req.user._id });
  }
  record.timeline.push({ action: status || (assignedTo ? 'assigned' : evidence ? 'evidence_added' : 'updated'), note: String(note || '').slice(0, 1000), actorId: req.user._id });
  await record.save();
  await audit(req, 'security.incident_updated', 'SecurityIncident', record._id, { status: record.status, severity: record.severity });
  res.json({ data: record });
}));

router.get('/audit-logs', asyncRoute(async (req, res) => {
  const { page, limit } = pageParams(req.query);
  const filter = {};
  if (req.query.actorId && safeId(req.query.actorId)) filter.actorId = req.query.actorId;
  if (req.query.action) filter.action = String(req.query.action).slice(0, 100);
  if (req.query.outcome) filter.outcome = String(req.query.outcome);
  const [records, total] = await Promise.all([
    AuditEvent.find(filter).populate('actorId', 'fullName email portal').sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    AuditEvent.countDocuments(filter),
  ]);
  res.json({ data: records, total, page, limit, totalPages: Math.ceil(total / limit) });
}));

router.get('/sessions', asyncRoute(async (req, res) => {
  await SecuritySession.updateMany({ status: 'active', expiresAt: { $lte: new Date() } }, { $set: { status: 'expired' } });
  const { page, limit } = pageParams(req.query);
  const filter = {};
  if (req.query.status) filter.status = String(req.query.status);
  const [records, total] = await Promise.all([
    SecuritySession.find(filter).populate('userId', 'fullName email portal status').sort({ lastSeenAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    SecuritySession.countDocuments(filter),
  ]);
  res.json({ data: records, total, page, limit, totalPages: Math.ceil(total / limit) });
}));

router.post('/sessions/:sessionId/revoke', asyncRoute(async (req, res) => {
  const session = await SecuritySession.findOne({ sessionId: req.params.sessionId, status: 'active' });
  if (!session) return res.status(404).json({ message: 'Active session not found.' });
  session.status = 'revoked'; session.revokedAt = new Date(); session.revokedBy = req.user._id;
  await session.save();
  await Promise.all([
    audit(req, 'security.session_revoked', 'SecuritySession', session.sessionId, { userId: String(session.userId) }),
    event(req, 'security.session.revoked', 'high', 'A session was revoked by NSG.', { sessionId: session.sessionId, userId: String(session.userId) }),
  ]);
  res.json({ message: 'Session revoked.', data: session });
}));

router.get('/alerts', asyncRoute(async (req, res) => {
  const { page, limit } = pageParams(req.query);
  const filter = {};
  if (req.query.status) filter.status = String(req.query.status);
  const [records, total] = await Promise.all([
    SecurityAlert.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    SecurityAlert.countDocuments(filter),
  ]);
  res.json({ data: records, total, page, limit, totalPages: Math.ceil(total / limit) });
}));

router.patch('/alerts/:id', asyncRoute(async (req, res) => {
  if (!safeId(req.params.id)) return res.status(400).json({ message: 'Invalid alert id.' });
  const record = await SecurityAlert.findById(req.params.id);
  if (!record) return res.status(404).json({ message: 'Alert not found.' });
  const status = String(req.body?.status || 'read');
  if (!['read', 'acknowledged'].includes(status)) return res.status(400).json({ message: 'Invalid alert status.' });
  record.status = status; record.readAt = record.readAt || new Date();
  if (status === 'acknowledged') record.acknowledgedBy = req.user._id;
  await record.save();
  await audit(req, 'security.alert_acknowledged', 'SecurityAlert', record._id, { status });
  res.json({ data: record });
}));

router.get('/policies', asyncRoute(async (_req, res) => {
  for (const policy of DEFAULT_POLICIES) await SecurityPolicy.updateOne({ key: policy.key }, { $setOnInsert: policy }, { upsert: true });
  const records = await SecurityPolicy.find().sort({ key: 1 }).lean();
  res.json({ data: records });
}));

router.patch('/policies/:key', asyncRoute(async (req, res) => {
  const policy = await SecurityPolicy.findOne({ key: req.params.key });
  if (!policy) return res.status(404).json({ message: 'Policy not found.' });
  if (typeof req.body?.enabled !== 'boolean') return res.status(400).json({ message: 'An enabled boolean is required.' });
  policy.enabled = req.body.enabled;
  if (req.body.settings && typeof req.body.settings === 'object' && !Array.isArray(req.body.settings)) {
    const allowed = ['maxSessionAgeDays', 'revokeOnPasswordChange', 'alertAfterFailedAttempts', 'monitoringWindowMinutes', 'retentionDays', 'notifyAtSeverity'];
    const next = { ...policy.settings.toObject?.() || policy.settings };
    for (const key of allowed) if (Object.hasOwn(req.body.settings, key)) next[key] = req.body.settings[key];
    policy.settings = next;
  }
  policy.updatedBy = req.user._id;
  await policy.save();
  await audit(req, 'security.policy_updated', 'SecurityPolicy', policy._id, { key: policy.key, enabled: policy.enabled });
  res.json({ data: policy });
}));

router.get('/authentication', asyncRoute(async (_req, res) => {
  const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const [successful, failed, mfaFailed, mfaUsers, latest] = await Promise.all([
    SecurityEvent.countDocuments({ eventType: 'auth.login.success', occurredAt: { $gte: since } }),
    SecurityEvent.countDocuments({ eventType: 'auth.login.failed', occurredAt: { $gte: since } }),
    SecurityEvent.countDocuments({ eventType: 'auth.mfa.failed', occurredAt: { $gte: since } }),
    User.countDocuments({ status: 'active', portal: { $in: ['nsg', 'rab', 'province', 'district', 'sector'] } }),
    SecurityEvent.find({ eventType: { $in: ['auth.login.success', 'auth.login.failed', 'auth.login.locked', 'auth.login.new_device', 'auth.login.multiple_sessions', 'auth.mfa.failed', 'auth.mfa.unavailable'] } }).sort({ occurredAt: -1 }).limit(30).lean(),
  ]);
  res.json({ data: { successful, failed, mfaFailed, mfaUsers, latest, officialMfaRequired: true, whatsappOtpEnabled: process.env.WHATSAPP_ENABLED === 'true' } });
}));

router.get('/system-health', asyncRoute(async (_req, res) => {
  const dbState = mongoose.connection.readyState;
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const [users, activeSessions, openIncidents, latestBackup, failedOperations24h, accessDenials24h, requestTotals, backgroundJobs] = await Promise.all([
    User.countDocuments({}), SecuritySession.countDocuments({ status: 'active', expiresAt: { $gt: new Date() } }),
    SecurityIncident.countDocuments({ status: { $in: ['open', 'investigating', 'contained'] } }),
    SecurityBackupRecord.findOne().sort({ createdAt: -1 }).lean(),
    SecurityEvent.countDocuments({ eventType: 'api.request.failed', occurredAt: { $gte: since } }),
    SecurityEvent.countDocuments({ eventType: 'api.access.denied', occurredAt: { $gte: since } }),
    ApiRequestMetric.aggregate([{ $match: { minuteBucket: { $gte: since } } }, { $group: { _id: null, total: { $sum: '$totalRequests' }, failed: { $sum: '$failedRequests' }, denied: { $sum: '$deniedRequests' } } }]),
    BackgroundJobHealth.find().sort({ name: 1 }).lean(),
  ]);
  const requestStats = requestTotals[0] || { total: 0, failed: 0, denied: 0 };
  const errorRate24h = requestStats.total ? Number((requestStats.failed / requestStats.total * 100).toFixed(2)) : 0;
  res.json({ data: { api: 'operational', database: dbState === 1 ? 'connected' : 'disconnected', databaseState: dbState, uptimeSeconds: Math.floor(process.uptime()), nodeVersion: process.version, environment: process.env.NODE_ENV || 'production', users, activeSessions, openIncidents, latestBackup, backupStatus: latestBackup?.status || 'not_recorded', failedOperations24h, accessDenials24h, requests24h: requestStats.total, errorRate24h, backgroundJobs, checkedAt: new Date().toISOString() } });
}));

router.get('/backups', asyncRoute(async (req, res) => {
  const { page, limit } = pageParams(req.query);
  const [records, total] = await Promise.all([
    SecurityBackupRecord.find().populate('reportedBy', 'fullName email').sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    SecurityBackupRecord.countDocuments(),
  ]);
  res.json({ data: records, total, page, limit, totalPages: Math.ceil(total / limit) });
}));

router.post('/backups', asyncRoute(async (req, res) => {
  const { provider, backupType, status, reference, note, startedAt, completedAt } = req.body || {};
  if (!String(provider || '').trim()) return res.status(400).json({ message: 'Backup provider or storage location is required.' });
  if (!['running', 'success', 'failed'].includes(status)) return res.status(400).json({ message: 'Backup status must be running, success or failed.' });
  const record = await SecurityBackupRecord.create({
    provider: String(provider).trim().slice(0, 120), backupType,
    status, reference: String(reference || '').slice(0, 1000), note: String(note || '').slice(0, 2000),
    startedAt: startedAt ? new Date(startedAt) : new Date(),
    completedAt: completedAt ? new Date(completedAt) : (status === 'running' ? null : new Date()),
    reportedBy: req.user._id, verificationMethod: 'operator-reported',
  });
  await Promise.all([
    audit(req, 'security.backup_recorded', 'SecurityBackupRecord', record._id, { status, backupType, provider: record.provider }),
    event(req, 'security.backup.recorded', status === 'failed' ? 'high' : 'info', `Backup record reported: ${record.provider} (${status}).`, { backupId: String(record._id), status, backupType }),
  ]);
  res.status(201).json({ data: record });
}));

router.get('/reports', asyncRoute(async (_req, res) => {
  const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const [eventsBySeverity, incidentsByStatus, logins, suspended, totalUsers, recentAudit] = await Promise.all([
    SecurityEvent.aggregate([{ $match: { occurredAt: { $gte: since } } }, { $group: { _id: '$severity', count: { $sum: 1 } } }]),
    SecurityIncident.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    SecurityEvent.countDocuments({ eventType: 'auth.login.success', occurredAt: { $gte: since } }),
    User.countDocuments({ status: 'suspended' }), User.countDocuments({}),
    AuditEvent.countDocuments({ createdAt: { $gte: since } }),
  ]);
  res.json({ data: { periodDays: 30, eventsBySeverity, incidentsByStatus, successfulLogins: logins, suspendedAccounts: suspended, totalUsers, auditActions: recentAudit, generatedAt: new Date().toISOString() } });
}));

export default router;
