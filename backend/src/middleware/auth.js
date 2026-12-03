import jwt from 'jsonwebtoken';
import { getPool } from '../config/db.js';

const JWT_SECRET = process.env.JWT_SECRET || 'brainovision-lms-super-secret-jwt-key-2026-change-in-prod';

export function signToken(payload, expiresIn = '7d') {
  return jwt.sign(payload, JWT_SECRET, { expiresIn });
}

export function verifyToken(token) {
  return jwt.verify(token, JWT_SECRET);
}

export async function requireAuth(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    if (!token) {
      return res.status(401).json({ error: 'Authentication required. Please sign in.' });
    }
    const decoded = verifyToken(token);
    const db = getPool();
    const [rows] = await db.query('SELECT * FROM users WHERE id = ?', [decoded.userId]);
    if (rows.length === 0) {
      return res.status(401).json({ error: 'Account not found.' });
    }
    req.user = rows[0];
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Session expired or invalid token.' });
  }
}

export function requireApprovedStudent(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ error: 'Unauthorized.' });
  }
  if (req.user.role !== 'student' && req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Student access required.' });
  }
  if (req.user.role === 'student' && req.user.approval_status !== 'approved') {
    return res.status(403).json({
      error: 'Your LMS access request is still waiting for admin approval.',
      approvalStatus: req.user.approval_status
    });
  }
  next();
}

export function requireAdmin(req, res, next) {
  const adminEmail = (process.env.ADMIN_EMAIL || 'it@brainovision.in').toLowerCase();
  if (!req.user || req.user.role !== 'admin' || req.user.email.toLowerCase() !== adminEmail) {
    return res.status(403).json({ error: `Administrator access restricted to ${adminEmail}.` });
  }
  next();
}
