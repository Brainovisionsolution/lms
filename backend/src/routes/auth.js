import express from 'express';
import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { getPool } from '../config/db.js';
import { requireAuth, signToken } from '../middleware/auth.js';
import { sendAdminOtpEmail } from '../utils/emailService.js';

const router = express.Router();

function sanitizeUser(user, enrollments = []) {
  let requestedPrograms = [];
  try {
    requestedPrograms = typeof user.requested_programs_json === 'string'
      ? JSON.parse(user.requested_programs_json)
      : (user.requested_programs_json || []);
  } catch {
    requestedPrograms = [];
  }

  return {
    id: user.id,
    fullName: user.full_name,
    name: user.full_name,
    email: user.email,
    rollNo: user.roll_no,
    rollNumber: user.roll_no,
    collegeName: user.college_name,
    college: user.college_name,
    phone: user.phone,
    degree: user.degree,
    branch: user.branch,
    yearOfStudy: user.year_of_study,
    year: user.year_of_study,
    city: user.city,
    state: user.state,
    githubUrl: user.github_url,
    linkedinUrl: user.linkedin_url,
    bio: user.bio,
    role: user.role,
    approvalStatus: user.approval_status,
    rejectionReason: user.rejection_reason,
    registrationSource: user.registration_source,
    requestedPrograms,
    enrolledPrograms: enrollments.filter(e => e.status === 'active' || e.status === 'completed').map(e => e.program_id),
    enrollments,
    approvedAt: user.approved_at,
    createdAt: user.created_at
  };
}

// POST /api/auth/register — Student self-registration & LMS access request
router.post('/register', async (req, res) => {
  try {
    const {
      fullName,
      email,
      rollNo,
      collegeName,
      phone,
      degree,
      branch,
      yearOfStudy,
      city,
      state,
      githubUrl,
      linkedinUrl,
      bio,
      password,
      requestedPrograms
    } = req.body;

    if (!fullName?.trim() || !email?.trim() || !rollNo?.trim() || !collegeName?.trim() || !phone?.trim()) {
      return res.status(400).json({ error: 'Name, Email, Roll Number, Phone, and College Name are required.' });
    }
    if (!password || password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters long.' });
    }

    const cleanEmail = email.trim().toLowerCase();
    const adminEmail = (process.env.ADMIN_EMAIL || 'it@brainovision.in').toLowerCase();
    if (cleanEmail === adminEmail) {
      return res.status(400).json({ error: 'This email is reserved for the LMS Administrator.' });
    }

    const selectedPrograms = Array.isArray(requestedPrograms)
      ? requestedPrograms.filter(Boolean)
      : (requestedPrograms ? [requestedPrograms] : []);

    if (selectedPrograms.length === 0) {
      return res.status(400).json({ error: 'Please select at least one program you want LMS access for.' });
    }

    const db = getPool();
    const [existing] = await db.query('SELECT * FROM users WHERE email = ?', [cleanEmail]);
    const passwordHash = await bcrypt.hash(password, 10);

    if (existing.length > 0) {
      const prev = existing[0];
      if (prev.approval_status === 'approved') {
        return res.status(409).json({ error: 'An approved student account with this email already exists. Please sign in.' });
      }
      if (prev.approval_status === 'pending') {
        return res.status(409).json({
          error: 'An LMS access request for this email is already pending approval. Sign in to check your Waiting Room status.'
        });
      }
      // If previously rejected, allow resubmission
      await db.query(
        `UPDATE users
         SET full_name = ?, roll_no = ?, college_name = ?, phone = ?, degree = ?, branch = ?,
             year_of_study = ?, city = ?, state = ?, github_url = ?, linkedin_url = ?, bio = ?,
             password_hash = ?, approval_status = 'pending', rejection_reason = NULL,
             requested_programs_json = ?, registration_source = 'self'
         WHERE id = ?`,
        [
          fullName.trim(),
          rollNo.trim().toUpperCase(),
          collegeName.trim(),
          phone.trim(),
          degree?.trim() || 'B.Tech / B.E',
          branch?.trim() || 'CSE',
          yearOfStudy?.trim() || '3rd Year',
          city?.trim() || '',
          state?.trim() || '',
          githubUrl?.trim() || '',
          linkedinUrl?.trim() || '',
          bio?.trim() || '',
          passwordHash,
          JSON.stringify(selectedPrograms),
          prev.id
        ]
      );
      const [reloaded] = await db.query('SELECT * FROM users WHERE id = ?', [prev.id]);
      const token = signToken({ userId: prev.id, role: 'student' });
      return res.status(201).json({
        message: 'Access request resubmitted. You are now in the Waiting Room for Admin review.',
        token,
        user: sanitizeUser(reloaded[0], [])
      });
    }

    const [insertRes] = await db.query(
      `INSERT INTO users (
        full_name, email, roll_no, college_name, phone, degree, branch, year_of_study,
        city, state, github_url, linkedin_url, bio, password_hash, role, approval_status,
        registration_source, requested_programs_json
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'student', 'pending', 'self', ?)`,
      [
        fullName.trim(),
        cleanEmail,
        rollNo.trim().toUpperCase(),
        collegeName.trim(),
        phone.trim(),
        degree?.trim() || 'B.Tech / B.E',
        branch?.trim() || 'CSE',
        yearOfStudy?.trim() || '3rd Year',
        city?.trim() || '',
        state?.trim() || '',
        githubUrl?.trim() || '',
        linkedinUrl?.trim() || '',
        bio?.trim() || '',
        passwordHash,
        JSON.stringify(selectedPrograms)
      ]
    );

    const [rows] = await db.query('SELECT * FROM users WHERE id = ?', [insertRes.insertId]);
    const token = signToken({ userId: insertRes.insertId, role: 'student' });

    res.status(201).json({
      message: 'Registration submitted! Please wait in the LMS Waiting Room while the Admin reviews your access request.',
      token,
      user: sanitizeUser(rows[0], [])
    });
  } catch (err) {
    console.error('[Register Error]', err);
    res.status(500).json({ error: 'Unable to submit registration request right now.' });
  }
});

// POST /api/auth/login — Student sign-in by email or roll number
router.post('/login', async (req, res) => {
  try {
    const { identifier, email, password } = req.body;
    const loginId = (identifier || email || '').trim();

    if (!loginId || !password) {
      return res.status(400).json({ error: 'Email or Roll Number and password are required.' });
    }

    const adminEmail = (process.env.ADMIN_EMAIL || 'it@brainovision.in').toLowerCase();
    if (loginId.toLowerCase() === adminEmail) {
      return res.status(400).json({
        error: `Admin (${adminEmail}) must sign in using Email OTP Verification on the Admin Login tab.`
      });
    }

    const db = getPool();
    const [rows] = await db.query(
      'SELECT * FROM users WHERE LOWER(email) = LOWER(?) OR UPPER(roll_no) = UPPER(?) LIMIT 1',
      [loginId, loginId]
    );

    if (rows.length === 0) {
      return res.status(401).json({ error: 'No student account matches that Email or Roll Number.' });
    }

    const user = rows[0];
    if (user.role === 'admin') {
      return res.status(400).json({ error: 'Use Admin OTP login for administrator accounts.' });
    }
    if (!user.password_hash) {
      return res.status(401).json({ error: 'Password not configured for this account. Contact LMS Admin.' });
    }

    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) {
      return res.status(401).json({ error: 'Incorrect password. Please try again.' });
    }

    const [enrollments] = await db.query('SELECT * FROM enrollments WHERE user_id = ?', [user.id]);
    const token = signToken({ userId: user.id, role: user.role });

    res.json({
      message:
        user.approval_status === 'approved'
          ? 'Signed in to Brainovision Student LMS.'
          : 'Signed in. Viewing your live access request status.',
      token,
      user: sanitizeUser(user, enrollments)
    });
  } catch (err) {
    console.error('[Login Error]', err);
    res.status(500).json({ error: 'Login service error.' });
  }
});

// GET /api/auth/me — Refresh current user + Waiting Room approval status
router.get('/me', requireAuth, async (req, res) => {
  try {
    const db = getPool();
    const [enrollments] = await db.query('SELECT * FROM enrollments WHERE user_id = ?', [req.user.id]);
    res.json({ user: sanitizeUser(req.user, enrollments) });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load profile.' });
  }
});

// POST /api/auth/admin/send-otp — Admin OTP strictly for it@brainovision.in
router.post('/admin/send-otp', async (req, res) => {
  try {
    const inputEmail = (req.body?.email || '').trim().toLowerCase();
    const allowedAdmin = (process.env.ADMIN_EMAIL || 'it@brainovision.in').toLowerCase();

    if (inputEmail !== allowedAdmin) {
      return res.status(403).json({
        error: `Admin OTP access is strictly restricted to ${allowedAdmin}.`
      });
    }

    const db = getPool();
    const otpCode = String(crypto.randomInt(100000, 999999));
    const otpHash = await bcrypt.hash(otpCode, 10);
    const expiresMinutes = 10;

    // Invalidate previous active OTPs for this admin
    await db.query('UPDATE admin_otps SET is_used = 1 WHERE email = ? AND is_used = 0', [allowedAdmin]);

    const delivery = await sendAdminOtpEmail({
      toEmail: allowedAdmin,
      otpCode,
      expiresMinutes
    });

    await db.query(
      `INSERT INTO admin_otps (email, otp_hash, otp_plain_preview, delivery_mode, delivery_info, expires_at)
       VALUES (?, ?, ?, ?, ?, DATE_ADD(NOW(), INTERVAL ? MINUTE))`,
      [
        allowedAdmin,
        otpHash,
        delivery.deliveryMode === 'dev_outbox' ? otpCode : null,
        delivery.deliveryMode,
        delivery.deliveryInfo,
        expiresMinutes
      ]
    );

    const payload = {
      message:
        delivery.deliveryMode === 'smtp'
          ? `A 6-digit security OTP has been emailed to ${allowedAdmin}.`
          : `6-digit Admin OTP generated for ${allowedAdmin} (SMTP fallback mode).`,
      deliveryMode: delivery.deliveryMode,
      deliveryInfo: delivery.deliveryInfo,
      expiresInMinutes: expiresMinutes
    };

    if (delivery.deliveryMode === 'dev_outbox') {
      payload.devOtpPreview = otpCode;
    }

    res.json(payload);
  } catch (err) {
    console.error('[Admin Send OTP Error]', err);
    res.status(500).json({ error: 'Failed to dispatch Admin OTP.' });
  }
});

// POST /api/auth/admin/verify-otp — Verify OTP and issue Admin JWT
router.post('/admin/verify-otp', async (req, res) => {
  try {
    const inputEmail = (req.body?.email || '').trim().toLowerCase();
    const otp = String(req.body?.otp || '').trim();
    const allowedAdmin = (process.env.ADMIN_EMAIL || 'it@brainovision.in').toLowerCase();

    if (inputEmail !== allowedAdmin) {
      return res.status(403).json({ error: `Only ${allowedAdmin} can verify Admin OTP.` });
    }
    if (!/^\d{6}$/.test(otp)) {
      return res.status(400).json({ error: 'Please enter the valid 6-digit numeric OTP.' });
    }

    const db = getPool();
    const [otpRows] = await db.query(
      `SELECT * FROM admin_otps
       WHERE email = ? AND is_used = 0 AND expires_at >= NOW()
       ORDER BY id DESC LIMIT 1`,
      [allowedAdmin]
    );

    if (otpRows.length === 0) {
      return res.status(400).json({ error: 'OTP expired or not requested. Please request a new OTP.' });
    }

    const record = otpRows[0];
    if (record.attempts >= 5) {
      await db.query('UPDATE admin_otps SET is_used = 1 WHERE id = ?', [record.id]);
      return res.status(429).json({ error: 'Too many invalid OTP attempts. Please request a fresh OTP.' });
    }

    const matched = await bcrypt.compare(otp, record.otp_hash);
    if (!matched) {
      await db.query('UPDATE admin_otps SET attempts = attempts + 1 WHERE id = ?', [record.id]);
      return res.status(401).json({
        error: `Invalid OTP. ${4 - record.attempts} attempts remaining.`
      });
    }

    await db.query('UPDATE admin_otps SET is_used = 1 WHERE id = ?', [record.id]);

    const [adminRows] = await db.query('SELECT * FROM users WHERE email = ? LIMIT 1', [allowedAdmin]);
    if (adminRows.length === 0) {
      return res.status(500).json({ error: 'Admin user record missing.' });
    }

    const adminUser = adminRows[0];
    const token = signToken({ userId: adminUser.id, role: 'admin', email: adminUser.email }, '24h');

    res.json({
      message: 'Admin OTP verified! Welcome to Brainovision LMS Control Center.',
      token,
      user: sanitizeUser(adminUser, [])
    });
  } catch (err) {
    console.error('[Admin Verify OTP Error]', err);
    res.status(500).json({ error: 'Failed to verify OTP.' });
  }
});

export default router;
