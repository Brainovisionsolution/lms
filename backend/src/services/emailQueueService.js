import { getPool } from '../config/db.js';
import { createSmtpTransporter } from '../utils/emailService.js';

export function buildLiveClassEmailHtml({ studentName, internshipName, batchName, title, dateStr, timeStr, joinUrl, actionNote = 'Your upcoming live training session has been scheduled.' }) {
  return `
    <div style="font-family: Cambria, Georgia, serif; max-width: 600px; margin: 0 auto; border: 1px solid #bae6fd; border-radius: 16px; overflow: hidden; background: #ffffff;">
      <div style="background: linear-gradient(135deg, #0ea5e9, #2563eb); padding: 22px 26px; color: #ffffff;">
        <h2 style="margin: 0; font-size: 20px;">Brainovision Training Team</h2>
        <p style="margin: 4px 0 0; font-size: 14px; color: #e0f2fe;">${internshipName} &bull; ${batchName}</p>
      </div>
      <div style="padding: 24px 26px; color: #1e293b;">
        <p style="margin: 0 0 14px;">Dear ${studentName || 'Student'},</p>
        <p style="margin: 0 0 18px;">${actionNote}</p>
        <table style="width: 100%; border-collapse: collapse; margin-bottom: 20px; font-size: 14px;">
          <tr><td style="padding: 8px; border: 1px solid #e2e8f0; font-weight: bold; background: #f8fafc;">Internship</td><td style="padding: 8px; border: 1px solid #e2e8f0;">${internshipName}</td></tr>
          <tr><td style="padding: 8px; border: 1px solid #e2e8f0; font-weight: bold; background: #f8fafc;">Batch</td><td style="padding: 8px; border: 1px solid #e2e8f0;">${batchName}</td></tr>
          <tr><td style="padding: 8px; border: 1px solid #e2e8f0; font-weight: bold; background: #f8fafc;">Topic</td><td style="padding: 8px; border: 1px solid #e2e8f0;">${title}</td></tr>
          <tr><td style="padding: 8px; border: 1px solid #e2e8f0; font-weight: bold; background: #f8fafc;">Date</td><td style="padding: 8px; border: 1px solid #e2e8f0;">${dateStr}</td></tr>
          <tr><td style="padding: 8px; border: 1px solid #e2e8f0; font-weight: bold; background: #f8fafc;">Time</td><td style="padding: 8px; border: 1px solid #e2e8f0;">${timeStr} IST</td></tr>
          <tr><td style="padding: 8px; border: 1px solid #e2e8f0; font-weight: bold; background: #f8fafc;">Platform</td><td style="padding: 8px; border: 1px solid #e2e8f0;">Zoom Live Session</td></tr>
        </table>
        ${joinUrl ? `<div style="text-align: center; margin: 20px 0;"><a href="${joinUrl}" style="display: inline-block; background: #2563eb; color: #ffffff; padding: 12px 24px; border-radius: 10px; font-weight: bold; text-decoration: none;">Join Zoom Meeting</a></div>` : ''}
        <p style="margin: 14px 0 0; font-size: 13px; color: #475569;">Please join the session 5 minutes before scheduled start time.<br/>Regards,<br/><strong>Brainovision Training Team</strong></p>
      </div>
    </div>
  `;
}

export async function processEmailQueueBatch(ids = []) {
  const db = getPool();
  const query = ids.length
    ? `SELECT * FROM email_logs WHERE id IN (${ids.map(() => '?').join(',')}) AND status IN ('queued', 'failed')`
    : "SELECT * FROM email_logs WHERE status = 'queued' ORDER BY id ASC LIMIT 100";
  const [rows] = await db.query(query, ids);
  if (rows.length === 0) return { processed: 0, sent: 0, failed: 0 };

  const { transporter, smtp } = await createSmtpTransporter();
  let sent = 0;
  let failed = 0;

  for (const row of rows) {
    if (!transporter) {
      await db.query(
        "UPDATE email_logs SET status = 'failed', attempts = attempts + 1, error_message = ? WHERE id = ?",
        ['SMTP not configured yet in Settings / .env (queued in Email Logs for retry).', row.id]
      );
      failed += 1;
      continue;
    }
    try {
      await transporter.sendMail({
        from: smtp.from,
        to: row.recipient_email,
        subject: row.subject,
        html: row.body_html
      });
      await db.query(
        "UPDATE email_logs SET status = 'sent', attempts = attempts + 1, error_message = NULL, sent_at = NOW() WHERE id = ?",
        [row.id]
      );
      sent += 1;
    } catch (err) {
      await db.query(
        "UPDATE email_logs SET status = 'failed', attempts = attempts + 1, error_message = ? WHERE id = ?",
        [err.message || 'SMTP send failed', row.id]
      );
      failed += 1;
    }
  }
  return { processed: rows.length, sent, failed };
}

/**
 * Enqueues individual per-student emails into email_logs (preventing recipient leakage)
 * and dispatches them asynchronously in background without blocking HTTP responses.
 */
export async function queueAndSendBatchEmails({ recipients, subject, buildHtml, category = 'meeting_invite', relatedId = null }) {
  if (!recipients || recipients.length === 0) return { queued: 0 };
  const db = getPool();
  const insertedIds = [];

  for (const r of recipients) {
    const htmlBody = typeof buildHtml === 'function' ? buildHtml(r) : buildHtml;
    const [res] = await db.query(
      `INSERT INTO email_logs (recipient_email, recipient_name, subject, body_html, category, related_id, status)
       VALUES (?, ?, ?, ?, ?, ?, 'queued')`,
      [r.email, r.full_name || r.name || '', subject, htmlBody, category, relatedId ? String(relatedId) : null]
    );
    insertedIds.push(res.insertId);
  }

  // Non-blocking background dispatch
  setImmediate(() => {
    processEmailQueueBatch(insertedIds).catch((err) => {
      console.error('[Email Queue Worker Error]', err.message);
    });
  });

  return { queued: insertedIds.length, ids: insertedIds };
}
