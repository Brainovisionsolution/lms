import crypto from 'node:crypto';
import express from 'express';
import { getPool } from '../config/db.js';
import { requireApprovedStudent, requireAuth } from '../middleware/auth.js';

const router = express.Router();
router.use(requireAuth, requireApprovedStudent);

// GET /api/student/internships — Student's allocated internship batches, courses & notifications
router.get('/internships', async (req, res) => {
  try {
    const db = getPool();
    const [batches] = await db.query(
      `SELECT ib.id AS batch_id, ib.batch_code, ib.name AS batch_name, ib.timing_label, ib.college_name, ib.department, ib.status AS batch_status,
              i.id AS internship_id, i.name AS internship_name, i.domain, i.start_date, i.end_date, i.duration_label, i.training_mode, i.course_id, i.description, i.status AS internship_status
       FROM batch_students bs
       JOIN internship_batches ib ON bs.batch_id = ib.id
       JOIN internships i ON ib.internship_id = i.id
       WHERE bs.user_id = ? AND bs.status = 'active'
       ORDER BY i.created_at DESC`,
      [req.user.id]
    );

    const batchIds = batches.map((b) => b.batch_id);
    let assignedCourses = [];
    if (batchIds.length > 0) {
      const [cRows] = await db.query(
        `SELECT bc.batch_id, p.id, p.title, p.short_name, p.program_url, p.duration
         FROM batch_courses bc
         JOIN programs p ON bc.program_id = p.id
         WHERE bc.batch_id IN (${batchIds.map(() => '?').join(',')})`,
        batchIds
      );
      assignedCourses = cRows;
    }

    const [notifications] = await db.query(
      'SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 20',
      [req.user.id]
    );

    res.json({
      internships: batches.map((b) => ({
        ...b,
        courses: assignedCourses.filter((c) => c.batch_id === b.batch_id)
      })),
      notifications
    });
  } catch (err) {
    console.error('[Student Internships Error]', err);
    res.status(500).json({ error: 'Failed to load internships.' });
  }
});

// GET /api/student/live-classes — Strictly returns ONLY zoom_join_url (never zoom_start_url)
router.get('/live-classes', async (req, res) => {
  try {
    const db = getPool();
    const [rows] = await db.query(
      `SELECT lc.id, lc.internship_id, lc.batch_id, lc.session_title, lc.session_date, lc.start_time_ist,
              lc.duration_minutes, lc.zoom_join_url, lc.status,
              i.name AS internship_name, ib.name AS batch_name, ib.batch_code
       FROM live_classes lc
       JOIN batch_students bs ON bs.batch_id = lc.batch_id AND bs.user_id = ? AND bs.status = 'active'
       JOIN internships i ON lc.internship_id = i.id
       JOIN internship_batches ib ON lc.batch_id = ib.id
       WHERE lc.status != 'cancelled'
       ORDER BY lc.session_date ASC, lc.start_time_ist ASC`,
      [req.user.id]
    );
    res.json({ liveClasses: rows });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load live classes.' });
  }
});

// GET /api/student/recordings — Authorized published recordings strictly for student's active batches
router.get('/recordings', async (req, res) => {
  try {
    const db = getPool();
    const [rows] = await db.query(
      `SELECT cr.id, cr.internship_id, cr.batch_id, cr.title, cr.duration_label, cr.recorded_at, cr.storage_provider,
              i.name AS internship_name, ib.name AS batch_name,
              COALESCE(rp.watched_seconds, 0) AS watched_seconds, COALESCE(rp.completed, 0) AS completed
       FROM class_recordings cr
       JOIN batch_students bs ON bs.batch_id = cr.batch_id AND bs.user_id = ? AND bs.status = 'active'
       JOIN internships i ON cr.internship_id = i.id
       JOIN internship_batches ib ON cr.batch_id = ib.id
       LEFT JOIN recording_progress rp ON rp.recording_id = cr.id AND rp.user_id = ?
       WHERE cr.is_published = 1
       ORDER BY cr.recorded_at DESC`,
      [req.user.id, req.user.id]
    );
    res.json({ recordings: rows });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load recordings.' });
  }
});

// GET /api/student/recordings/:id/play — Server-verified batch membership before issuing playback URL
router.get('/recordings/:id/play', async (req, res) => {
  try {
    const db = getPool();
    const [rows] = await db.query(
      `SELECT cr.id, cr.title, cr.recording_url, cr.storage_provider, cr.duration_label, ib.name AS batch_name
       FROM class_recordings cr
       JOIN batch_students bs ON bs.batch_id = cr.batch_id
       JOIN internship_batches ib ON cr.batch_id = ib.id
       WHERE cr.id = ? AND bs.user_id = ? AND bs.status = 'active' AND cr.is_published = 1
       LIMIT 1`,
      [req.params.id, req.user.id]
    );

    if (rows.length === 0) {
      return res.status(403).json({ error: 'Access denied: you are not an active member of this batch or recording is unpublished.' });
    }

    const rec = rows[0];
    const expiresAt = Date.now() + 15 * 60 * 1000;
    const playToken = crypto
      .createHmac('sha256', process.env.JWT_SECRET || 'brainovision-play-secret')
      .update(`${rec.id}:${req.user.id}:${expiresAt}`)
      .digest('hex');

    res.json({
      id: rec.id,
      title: rec.title,
      batchName: rec.batch_name,
      durationLabel: rec.duration_label,
      playbackUrl: rec.recording_url,
      storageProvider: rec.storage_provider,
      playToken,
      expiresAt
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to authorize recording stream.' });
  }
});

router.post('/recordings/:id/progress', async (req, res) => {
  try {
    const db = getPool();
    const watchedSeconds = Math.max(0, Number(req.body?.watchedSeconds || 0));
    const completed = req.body?.completed ? 1 : 0;
    await db.query(
      `INSERT INTO recording_progress (recording_id, user_id, watched_seconds, completed)
       VALUES (?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE watched_seconds = VALUES(watched_seconds), completed = GREATEST(completed, VALUES(completed))`,
      [req.params.id, req.user.id, watchedSeconds, completed]
    );
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: 'Failed to save watch progress.' });
  }
});

router.post('/notifications/:id/read', async (req, res) => {
  try {
    const db = getPool();
    await db.query('UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: 'Failed to mark notification read.' });
  }
});

export default router;
