import { getPool } from '../config/db.js';

export async function logAudit(actorEmail, action, entityType, entityId = null, details = {}) {
  try {
    const db = getPool();
    await db.query(
      'INSERT INTO audit_logs (actor_email, action, entity_type, entity_id, details_json) VALUES (?, ?, ?, ?, ?)',
      [actorEmail || 'system', action, entityType, entityId ? String(entityId) : null, JSON.stringify(details)]
    );
  } catch (err) {
    console.error('[Audit Log Warn]', err.message);
  }
}
