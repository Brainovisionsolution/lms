import crypto from 'node:crypto';
import express from 'express';
import { getPool } from '../config/db.js';
import { getZoomConfig, verifyZoomWebhookSignature } from '../services/zoomService.js';
import { queueAndSendBatchEmails } from '../services/emailQueueService.js';

const router = express.Router();

// POST /api/webhooks/zoom — Handles endpoint.url_validation & recording.completed
router.post('/zoom', async (req, res) => {
  try {
    const body = req.body || {};
    const cfg = await getZoomConfig();

    // 1. Zoom Endpoint URL Verification Challenge
    if (body.event === 'endpoint.url_validation' && body.payload?.plainToken) {
      const secret = cfg.webhookSecret || 'brainovision-dev-secret';
      const encryptedToken = crypto.createHmac('sha256', secret).update(body.payload.plainToken).digest('hex');
      return res.json({
        plainToken: body.payload.plainToken,
        encryptedToken
      });
    }

    // 2. Signature Verification (when configured)
    if (cfg.webhookSecret) {
      const ts = req.headers['x-zm-request-timestamp'] || '';
      const sig = req.headers['x-zm-signature'] || '';
      const rawStr = req.rawBody || JSON.stringify(body);
      if (!verifyZoomWebhookSignature(rawStr, ts, sig, cfg.webhookSecret)) {
        return res.status(401).json({ error: 'Invalid Zoom webhook signature.' });
      }
    }

    const db = getPool();
    const eventId = body.event_ts ? `${body.event}_${body.payload?.object?.id || ''}_${body.event_ts}` : crypto.randomUUID();
    const [dup] = await db.query('SELECT id FROM webhook_events WHERE event_id = ?', [eventId]);
    if (dup.length > 0) {
      return res.json({ status: 'duplicate_ignored' });
    }

    await db.query(
      "INSERT INTO webhook_events (event_id, event_type, payload_json, status) VALUES (?, ?, ?, 'received')",
      [eventId, body.event || 'unknown', JSON.stringify(body)]
    );

    if (body.event === 'recording.completed') {
      const meetingId = String(body.payload?.object?.id || '');
      const [classes] = await db.query(
        `SELECT lc.*, i.name AS internship_name, ib.name AS batch_name
         FROM live_classes lc
         JOIN internships i ON lc.internship_id = i.id
         JOIN internship_batches ib ON lc.batch_id = ib.id
         WHERE lc.zoom_meeting_id = ? LIMIT 1`,
        [meetingId]
      );

      if (classes.length === 0) {
        await db.query("UPDATE webhook_events SET status = 'ignored', processed_at = NOW() WHERE event_id = ?", [eventId]);
        return res.json({ status: 'no_matching_class' });
      }

      const lc = classes[0];
      const files = (body.payload?.object?.recording_files || []).filter(
        (f) => f.file_type === 'MP4' || f.recording_type === 'shared_screen_with_speaker_view'
      );
      const primaryUrl = files[0]?.play_url || files[0]?.download_url || body.payload?.object?.share_url || '';

      if (primaryUrl) {
        await db.query(
          `INSERT INTO class_recordings (live_class_id, internship_id, batch_id, title, recording_url, storage_provider, duration_label, is_published)
           VALUES (?, ?, ?, ?, ?, 'zoom_cloud', ?, 1)`,
          [lc.id, lc.internship_id, lc.batch_id, `${lc.session_title} — Recording`, primaryUrl, `${lc.duration_minutes || 90} min`]
        );
        await db.query("UPDATE live_classes SET status = 'completed' WHERE id = ?", [lc.id]);

        const [students] = await db.query(
          `SELECT u.id, u.full_name, u.email
           FROM batch_students bs JOIN users u ON bs.user_id = u.id
           WHERE bs.batch_id = ? AND bs.status = 'active' AND u.approval_status = 'approved'`,
          [lc.batch_id]
        );
        for (const s of students) {
          await db.query(
            "INSERT INTO notifications (user_id, title, message, type) VALUES (?, ?, ?, 'recording')",
            [s.id, `Recording Available: ${lc.session_title}`, `Class recording for ${lc.batch_name} is now ready inside My Internships.`]
          );
        }
        await queueAndSendBatchEmails({
          recipients: students,
          subject: `Recording Ready – ${lc.session_title} (${lc.batch_name})`,
          category: 'recording',
          relatedId: lc.id,
          buildHtml: (s) => `<p>Dear ${s.full_name},</p><p>The recording for <strong>${lc.session_title}</strong> (${lc.internship_name} - ${lc.batch_name}) is now published in your LMS Student Dashboard.</p>`
        });
      }
      await db.query("UPDATE webhook_events SET status = 'processed', processed_at = NOW() WHERE event_id = ?", [eventId]);
      return res.json({ status: 'recording_processed' });
    }

    await db.query("UPDATE webhook_events SET status = 'ignored', processed_at = NOW() WHERE event_id = ?", [eventId]);
    res.json({ status: 'accepted' });
  } catch (err) {
    console.error('[Zoom Webhook Error]', err);
    res.status(500).json({ error: 'Webhook processing failed.' });
  }
});

export default router;
