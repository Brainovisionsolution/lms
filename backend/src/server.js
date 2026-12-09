import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { initDatabase } from './config/db.js';
import authRoutes from './routes/auth.js';
import programRoutes from './routes/programs.js';
import adminRoutes from './routes/admin.js';
import studentRoutes from './routes/student.js';
import v2AdminRoutes from './routes/v2Admin.js';
import v2StudentRoutes from './routes/v2Student.js';
import webhookRoutes from './routes/webhooks.js';
import communityRoutes from './routes/community.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT || 5000);

app.use(
  cors({
    origin: true,
    credentials: true
  })
);
app.use(
  express.json({
    limit: '6mb',
    verify: (req, _res, buf) => {
      req.rawBody = buf.toString('utf8');
    }
  })
);
app.use(express.urlencoded({ extended: true, limit: '6mb' }));

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'brainovision-lms-backend', timestamp: new Date().toISOString() });
});

app.use('/api/auth', authRoutes);
app.use('/api/programs', programRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/admin', v2AdminRoutes);
app.use('/api/student', studentRoutes);
app.use('/api/student', v2StudentRoutes);
app.use('/api/webhooks', webhookRoutes);
app.use('/api/community', communityRoutes);

// Serve built frontend/dist in production if present
const frontendDist = path.resolve(__dirname, '../../frontend/dist');
if (fs.existsSync(frontendDist)) {
  app.use(express.static(frontendDist));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) return next();
    res.sendFile(path.join(frontendDist, 'index.html'));
  });
}

async function start() {
  await initDatabase();
  app.listen(PORT, () => {
    console.log(`[Brainovision LMS API] Running at http://localhost:${PORT} (MySQL connected)`);
  });
}

start().catch((err) => {
  console.error('[Startup Error] Failed to initialize MySQL or Express server:', err);
  process.exit(1);
});
