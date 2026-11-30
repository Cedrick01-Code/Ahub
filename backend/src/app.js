import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import mongoose from 'mongoose';
import multer from 'multer';
import authRoutes from './routes/auth.js';
import learningRoutes from './routes/learning.js';
import operationsRoutes from './routes/operations.js';
import productionUnitRoutes from './routes/productionUnits.js';
import sectorProductionRoutes from './routes/sectorProduction.js';
import governanceRoutes from './routes/governance.js';
import workflowRoutes from './routes/workflows.js';
import { SecurityEvent, ApiRequestMetric } from './models/Security.js';
import nsgRoutes from './routes/nsg.js';

const app = express();
app.set('trust proxy', 1);
app.use(cors());
app.use(express.json({ limit: '2mb' }));
app.use(morgan('dev'));

// Capture failed API operations and denied access attempts without storing request bodies.
app.use((req, res, next) => {
  const startedAt = Date.now();
  res.on('finish', () => {
    if (!req.path.startsWith('/api/') || req.path === '/api/nsg/system-health') return;
    const status = res.statusCode;
    const minuteBucket = new Date(Math.floor(Date.now() / 60000) * 60000);
    const increments = { totalRequests: 1 };
    if (status >= 500) increments.failedRequests = 1;
    if (status === 401 || status === 403) increments.deniedRequests = 1;
    ApiRequestMetric.updateOne({ minuteBucket }, { $inc: increments }, { upsert: true })
      .catch(error => console.error('API request metric write failed:', error.message));
    if (status < 500 && status !== 401 && status !== 403) return;
    const eventType = status >= 500 ? 'api.request.failed' : 'api.access.denied';
    SecurityEvent.create({
      eventType,
      severity: status >= 500 ? 'high' : status === 403 ? 'medium' : 'low',
      actorId: req.user?._id || req.authUser?._id || null,
      actorName: req.user?.fullName || req.authUser?.fullName || '',
      actorEmail: req.user?.email || req.authUser?.email || '',
      actorPortal: req.user?.portal || req.authUser?.portal || '',
      description: `API request ${req.method} ${req.path} returned HTTP ${status}.`,
      ipAddress: req.ip,
      userAgent: String(req.headers['user-agent'] || '').slice(0, 500),
      metadata: { method: req.method, path: req.path, status, durationMs: Date.now() - startedAt },
    }).catch(error => console.error('API security telemetry failed:', error.message));
  });
  next();
});

// Multer for file uploads (product images)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
  fileFilter: (_req, file, cb) => {
    if (file.mimetype.startsWith('image/')) cb(null, true);
    else cb(new Error('Only image files are allowed'));
  },
});

app.get('/health', (_req, res) => {
  const ready = mongoose.connection.readyState === 1;
  res.status(ready ? 200 : 503).json({ status: ready ? 'ok' : 'not_ready', database: ready ? 'connected' : 'disconnected', service: 'ahub-backend', timestamp: new Date().toISOString() });
});
app.use('/api/auth', authRoutes);
app.use('/api/learning', learningRoutes);
app.use('/api/operations', operationsRoutes);
app.use('/api/production-units', productionUnitRoutes);
app.use('/api/sector', sectorProductionRoutes);
app.use('/api', governanceRoutes);
app.use('/api/workflows', workflowRoutes);
app.use('/api/nsg', nsgRoutes);
export default app;
