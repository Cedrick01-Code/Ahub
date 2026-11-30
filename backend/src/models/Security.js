import mongoose from 'mongoose';

const { Schema, Types } = mongoose;
const timestamps = { timestamps: true };

const securityEventSchema = new Schema({
  eventType: { type: String, required: true, index: true },
  severity: { type: String, enum: ['info', 'low', 'medium', 'high', 'critical'], default: 'info', index: true },
  actorId: { type: Types.ObjectId, ref: 'User', default: null, index: true },
  actorName: { type: String, default: '' },
  actorEmail: { type: String, default: '', index: true },
  actorPortal: { type: String, default: '', index: true },
  description: { type: String, required: true, maxlength: 1000 },
  ipAddress: { type: String, default: '' },
  userAgent: { type: String, default: '' },
  metadata: { type: Schema.Types.Mixed, default: {} },
  occurredAt: { type: Date, default: Date.now, index: true },
}, timestamps);
securityEventSchema.index({ eventType: 1, occurredAt: -1 });
export const SecurityEvent = mongoose.models.SecurityEvent || mongoose.model('SecurityEvent', securityEventSchema);

const securityIncidentSchema = new Schema({
  title: { type: String, required: true, trim: true, maxlength: 180 },
  description: { type: String, required: true, trim: true, maxlength: 5000 },
  category: { type: String, enum: ['account_compromise', 'unauthorized_access', 'data_integrity', 'service_disruption', 'policy_violation', 'other'], default: 'other', index: true },
  severity: { type: String, enum: ['low', 'medium', 'high', 'critical'], default: 'medium', index: true },
  status: { type: String, enum: ['open', 'investigating', 'contained', 'resolved', 'closed'], default: 'open', index: true },
  assignedTo: { type: Types.ObjectId, ref: 'User', default: null },
  createdBy: { type: Types.ObjectId, ref: 'User', required: true },
  evidence: [{ label: String, reference: String, addedBy: { type: Types.ObjectId, ref: 'User' }, addedAt: { type: Date, default: Date.now } }],
  timeline: [{ action: { type: String, required: true }, note: { type: String, default: '' }, actorId: { type: Types.ObjectId, ref: 'User' }, createdAt: { type: Date, default: Date.now } }],
  resolvedAt: { type: Date, default: null },
}, timestamps);
securityIncidentSchema.index({ status: 1, severity: 1, createdAt: -1 });
export const SecurityIncident = mongoose.models.SecurityIncident || mongoose.model('SecurityIncident', securityIncidentSchema);

const securityAlertSchema = new Schema({
  title: { type: String, required: true, maxlength: 180 },
  message: { type: String, required: true, maxlength: 2000 },
  severity: { type: String, enum: ['low', 'medium', 'high', 'critical'], default: 'medium', index: true },
  source: { type: String, default: 'system' },
  status: { type: String, enum: ['unread', 'read', 'acknowledged'], default: 'unread', index: true },
  readAt: { type: Date, default: null },
  acknowledgedBy: { type: Types.ObjectId, ref: 'User', default: null },
}, timestamps);
export const SecurityAlert = mongoose.models.SecurityAlert || mongoose.model('SecurityAlert', securityAlertSchema);

const securitySessionSchema = new Schema({
  sessionId: { type: String, required: true, unique: true, index: true },
  userId: { type: Types.ObjectId, ref: 'User', required: true, index: true },
  portal: { type: String, required: true, index: true },
  ipAddress: { type: String, default: '' },
  userAgent: { type: String, default: '' },
  device: { type: String, default: 'Unknown device' },
  status: { type: String, enum: ['active', 'revoked', 'expired'], default: 'active', index: true },
  lastSeenAt: { type: Date, default: Date.now },
  expiresAt: { type: Date, required: true, index: true },
  revokedAt: { type: Date, default: null },
  revokedBy: { type: Types.ObjectId, ref: 'User', default: null },
}, timestamps);
securitySessionSchema.index({ userId: 1, status: 1, createdAt: -1 });
export const SecuritySession = mongoose.models.SecuritySession || mongoose.model('SecuritySession', securitySessionSchema);

const securityPolicySchema = new Schema({
  key: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  description: { type: String, default: '' },
  enabled: { type: Boolean, default: true },
  settings: { type: Schema.Types.Mixed, default: {} },
  updatedBy: { type: Types.ObjectId, ref: 'User', default: null },
}, timestamps);
export const SecurityPolicy = mongoose.models.SecurityPolicy || mongoose.model('SecurityPolicy', securityPolicySchema);

const securityBackupRecordSchema = new Schema({
  provider: { type: String, required: true, trim: true, maxlength: 120 },
  backupType: { type: String, enum: ['database', 'files', 'full'], default: 'database' },
  status: { type: String, enum: ['running', 'success', 'failed'], required: true, index: true },
  reference: { type: String, default: '', maxlength: 1000 },
  note: { type: String, default: '', maxlength: 2000 },
  startedAt: { type: Date, default: Date.now },
  completedAt: { type: Date, default: null },
  reportedBy: { type: Types.ObjectId, ref: 'User', required: true },
  verificationMethod: { type: String, default: 'operator-reported' },
}, timestamps);
securityBackupRecordSchema.index({ createdAt: -1, status: 1 });
export const SecurityBackupRecord = mongoose.models.SecurityBackupRecord || mongoose.model('SecurityBackupRecord', securityBackupRecordSchema);

const apiRequestMetricSchema = new Schema({
  minuteBucket: { type: Date, required: true, unique: true, index: true },
  totalRequests: { type: Number, default: 0 },
  failedRequests: { type: Number, default: 0 },
  deniedRequests: { type: Number, default: 0 },
}, { timestamps: false });
export const ApiRequestMetric = mongoose.models.ApiRequestMetric || mongoose.model('ApiRequestMetric', apiRequestMetricSchema);

const backgroundJobHealthSchema = new Schema({
  key: { type: String, required: true, unique: true, index: true },
  name: { type: String, required: true },
  status: { type: String, enum: ['running', 'healthy', 'failed', 'idle'], default: 'idle', index: true },
  lastStartedAt: { type: Date, default: null },
  lastCompletedAt: { type: Date, default: null },
  lastError: { type: String, default: '', maxlength: 1000 },
  runCount: { type: Number, default: 0 },
  failureCount: { type: Number, default: 0 },
}, timestamps);
export const BackgroundJobHealth = mongoose.models.BackgroundJobHealth || mongoose.model('BackgroundJobHealth', backgroundJobHealthSchema);
