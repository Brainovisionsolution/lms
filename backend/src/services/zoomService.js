import crypto from 'node:crypto';
import { getPool } from '../config/db.js';

const ZOOM_KEYS = [
  'zoom_account_id',
  'zoom_client_id',
  'zoom_client_secret',
  'zoom_webhook_secret',
  'zoom_host_email',
  'zoom_auto_record'
];

export async function getZoomConfig() {
  const db = getPool();
  const [rows] = await db.query(
    `SELECT setting_key, setting_value FROM app_settings WHERE setting_key IN (${ZOOM_KEYS.map(() => '?').join(',')})`,
    ZOOM_KEYS
  );
  const map = Object.fromEntries(rows.map((r) => [r.setting_key, r.setting_value]));
  const accountId = map.zoom_account_id || process.env.ZOOM_ACCOUNT_ID || '';
  const clientId = map.zoom_client_id || process.env.ZOOM_CLIENT_ID || '';
  const clientSecret = map.zoom_client_secret || process.env.ZOOM_CLIENT_SECRET || '';
  const webhookSecret = map.zoom_webhook_secret || process.env.ZOOM_WEBHOOK_SECRET || '';
  const hostEmail = map.zoom_host_email || process.env.ZOOM_HOST_EMAIL || 'me';
  const autoRecord = (map.zoom_auto_record ?? 'true') === 'true';

  const isConfigured = Boolean(accountId && clientId && clientSecret);
  return {
    accountId,
    clientId,
    clientSecret,
    webhookSecret,
    hostEmail,
    autoRecord,
    isConfigured
  };
}

export async function getZoomAccessToken(cfg) {
  const creds = Buffer.from(`${cfg.clientId}:${cfg.clientSecret}`).toString('base64');
  const resp = await fetch(
    `https://zoom.us/oauth/token?grant_type=account_credentials&account_id=${encodeURIComponent(cfg.accountId)}`,
    {
      method: 'POST',
      headers: { Authorization: `Basic ${creds}` }
    }
  );
  const data = await resp.json();
  if (!resp.ok || !data.access_token) {
    throw new Error(data.reason || data.error_description || 'Zoom Server-to-Server OAuth token request failed.');
  }
  return data.access_token;
}

/**
 * Creates a Zoom meeting via real Server-to-Server OAuth when configured,
 * or returns a realistic example meeting record when operating in Example Mode.
 */
export async function createZoomMeeting({ sessionTitle, sessionDate, startTimeIst, durationMinutes, autoRecord }) {
  const cfg = await getZoomConfig();
  if (!cfg.isConfigured) {
    const meetingId = String(crypto.randomInt(81000000000, 89999999999));
    return {
      mode: 'example',
      meetingId,
      startUrl: `https://zoom.us/s/${meetingId}?zak=example-host-token`,
      joinUrl: `https://zoom.us/j/${meetingId}`,
      note: 'Created in Example Mode (paste Zoom Server-to-Server OAuth credentials in Integrations for live Zoom API creation).'
    };
  }

  const token = await getZoomAccessToken(cfg);
  const startIso = `${sessionDate}T${startTimeIst.length === 5 ? startTimeIst : '09:00'}:00`;
  const hostTarget = cfg.hostEmail && cfg.hostEmail !== 'me' ? encodeURIComponent(cfg.hostEmail) : 'me';

  const resp = await fetch(`https://api.zoom.us/v2/users/${hostTarget}/meetings`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      topic: sessionTitle,
      type: 2,
      start_time: startIso,
      duration: Number(durationMinutes || 90),
      timezone: 'Asia/Kolkata',
      settings: {
        host_video: true,
        participant_video: false,
        join_before_host: false,
        mute_upon_entry: true,
        auto_recording: autoRecord ? 'cloud' : 'none'
      }
    })
  });
  const data = await resp.json();
  if (!resp.ok) {
    throw new Error(data.message || 'Zoom API failed to create scheduled meeting.');
  }
  return {
    mode: 'zoom_api',
    meetingId: String(data.id),
    startUrl: data.start_url,
    joinUrl: data.join_url,
    note: 'Created live via Zoom REST API.'
  };
}

export async function updateZoomMeeting(meetingId, { sessionTitle, sessionDate, startTimeIst, durationMinutes }) {
  const cfg = await getZoomConfig();
  if (!cfg.isConfigured || !meetingId) return { mode: 'example', updated: true };

  const token = await getZoomAccessToken(cfg);
  const startIso = `${sessionDate}T${startTimeIst.length === 5 ? startTimeIst : '09:00'}:00`;
  const resp = await fetch(`https://api.zoom.us/v2/meetings/${encodeURIComponent(meetingId)}`, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      topic: sessionTitle,
      start_time: startIso,
      duration: Number(durationMinutes || 90),
      timezone: 'Asia/Kolkata'
    })
  });
  if (!resp.ok) {
    const err = await resp.json().catch(() => ({}));
    throw new Error(err.message || 'Zoom API meeting update failed.');
  }
  return { mode: 'zoom_api', updated: true };
}

export async function cancelZoomMeeting(meetingId) {
  const cfg = await getZoomConfig();
  if (!cfg.isConfigured || !meetingId) return { mode: 'example', cancelled: true };

  const token = await getZoomAccessToken(cfg);
  await fetch(`https://api.zoom.us/v2/meetings/${encodeURIComponent(meetingId)}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` }
  });
  return { mode: 'zoom_api', cancelled: true };
}

export async function fetchZoomMeetingRecordings(meetingId) {
  const cfg = await getZoomConfig();
  if (!cfg.isConfigured) {
    return {
      mode: 'example',
      files: [
        {
          title: 'Cloud Recording (MP4)',
          playUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4',
          durationLabel: '1 hr 28 min'
        }
      ]
    };
  }
  const token = await getZoomAccessToken(cfg);
  const resp = await fetch(`https://api.zoom.us/v2/meetings/${encodeURIComponent(meetingId)}/recordings`, {
    headers: { Authorization: `Bearer ${token}` }
  });
  const data = await resp.json();
  if (!resp.ok) {
    throw new Error(data.message || 'No cloud recordings ready on Zoom for this meeting.');
  }
  const mp4Files = (data.recording_files || []).filter((f) => f.file_type === 'MP4' || f.recording_type === 'shared_screen_with_speaker_view');
  return {
    mode: 'zoom_api',
    files: mp4Files.map((f) => ({
      title: data.topic || 'Zoom Cloud Recording',
      playUrl: f.play_url || f.download_url,
      durationLabel: `${Math.max(1, Number(data.duration || 60))} min`
    }))
  };
}

export function verifyZoomWebhookSignature(rawBodyString, timestampHeader, signatureHeader, webhookSecret) {
  if (!webhookSecret) return false;
  const msg = `v0:${timestampHeader}:${rawBodyString}`;
  const hashForVerify = crypto.createHmac('sha256', webhookSecret).update(msg).digest('hex');
  const expected = `v0=${hashForVerify}`;
  return signatureHeader === expected;
}
