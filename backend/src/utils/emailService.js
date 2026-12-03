import nodemailer from 'nodemailer';
import { getPool } from '../config/db.js';

export async function getSmtpConfig() {
  const db = getPool();
  const [rows] = await db.query(
    "SELECT setting_key, setting_value FROM app_settings WHERE setting_key IN ('smtp_host','smtp_port','smtp_secure','smtp_user','smtp_pass','smtp_from')"
  );
  const map = {};
  for (const r of rows) {
    map[r.setting_key] = r.setting_value;
  }
  return {
    host: map.smtp_host || process.env.SMTP_HOST || 'smtp.gmail.com',
    port: Number(map.smtp_port || process.env.SMTP_PORT || 587),
    secure: (map.smtp_secure ?? process.env.SMTP_SECURE ?? 'false') === 'true',
    user: map.smtp_user || process.env.SMTP_USER || '',
    pass: map.smtp_pass || process.env.SMTP_PASS || '',
    from: map.smtp_from || process.env.SMTP_FROM || 'Brainovision LMS <it@brainovision.in>'
  };
}

export async function sendAdminOtpEmail({ toEmail, otpCode, expiresMinutes = 10 }) {
  const smtp = await getSmtpConfig();

  const htmlBody = `
    <div style="font-family: Cambria, Georgia, serif; max-width: 560px; margin: 0 auto; border: 1px solid #bae6fd; border-radius: 16px; overflow: hidden; background: #ffffff;">
      <div style="background: linear-gradient(135deg, #0ea5e9, #2563eb); padding: 24px 28px; color: #ffffff;">
        <h2 style="margin: 0; font-size: 22px;">Brainovision LMS Admin Security OTP</h2>
        <p style="margin: 6px 0 0; font-size: 14px; color: #e0f2fe;">One-Time Verification Code for ${toEmail}</p>
      </div>
      <div style="padding: 28px; color: #1e293b;">
        <p style="margin: 0 0 16px; font-size: 16px;">Use the verification code below to sign in to the Brainovision LMS Admin Control Center:</p>
        <div style="text-align: center; padding: 18px; background: #f0f9ff; border: 2px dashed #0ea5e9; border-radius: 12px; margin: 20px 0;">
          <span style="font-family: monospace; font-size: 32px; font-weight: bold; letter-spacing: 8px; color: #1d4ed8;">${otpCode}</span>
        </div>
        <p style="margin: 0; font-size: 14px; color: #475569;">This OTP expires in <strong>${expiresMinutes} minutes</strong> and can be used once. If you did not request this login, ignore this message.</p>
      </div>
    </div>
  `;

  if (smtp.user && smtp.pass) {
    try {
      const transporter = nodemailer.createTransport({
        host: smtp.host,
        port: smtp.port,
        secure: smtp.secure,
        auth: {
          user: smtp.user,
          pass: smtp.pass
        }
      });

      const info = await transporter.sendMail({
        from: smtp.from,
        to: toEmail,
        subject: `Brainovision LMS Admin OTP: ${otpCode}`,
        text: `Your Brainovision LMS Admin login OTP is ${otpCode}. It expires in ${expiresMinutes} minutes.`,
        html: htmlBody
      });

      return {
        deliveryMode: 'smtp',
        deliveryInfo: `Dispatched via ${smtp.host} (${info.messageId || 'sent'})`
      };
    } catch (smtpErr) {
      console.warn('[OTP SMTP Warning] Falling back to Dev Outbox because SMTP failed:', smtpErr.message);
      return {
        deliveryMode: 'dev_outbox',
        deliveryInfo: `SMTP attempt failed (${smtpErr.message}). Check Admin Settings -> SMTP to send live emails.`
      };
    }
  }

  console.log(`\n[Brainovision Admin OTP] To: ${toEmail} | OTP: ${otpCode} (Expires in ${expiresMinutes}m)\n`);
  return {
    deliveryMode: 'dev_outbox',
    deliveryInfo: 'SMTP credentials not set yet in backend/.env or Admin Settings — OTP stored in secure Dev Outbox.'
  };
}
