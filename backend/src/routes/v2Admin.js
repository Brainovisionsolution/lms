import express from 'express';
import multer from 'multer';
import bcrypt from 'bcryptjs';
import { parse } from 'csv-parse/sync';
import { getPool } from '../config/db.js';
import { requireAdmin, requireAuth } from '../middleware/auth.js';
import { logAudit } from '../services/auditService.js';
import {
  cancelZoomMeeting,
  createZoomMeeting,
  fetchZoomMeetingRecordings,
  getZoomAccessToken,
  getZoomConfig,
  updateZoomMeeting
} from '../services/zoomService.js';
import {
  buildLiveClassEmailHtml,
  processEmailQueueBatch,
  queueAndSendBatchEmails
} from '../services/emailQueueService.js';

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 } });

router.use(requireAuth, requireAdmin);

async function getBatchRecipients(db, batchId) {
  const [rows] = await db.query(
    `SELECT u.id, u.full_name, u.email
     FROM batch_students bs
     JOIN users u ON bs.user_id = u.id
     WHERE bs.batch_id = ? AND bs.status = 'active' AND u.role = 'student' AND u.approval_status = 'approved'`,
    [batchId]
  );
  return rows;
}

// =========================================================================
// 1. REAL-TIME ANALYTICS & FILTERED CSV REPORTS
// =========================================================================
router.get('/analytics', async (req, res) => {
  try {
    const db = getPool();
    const { fromDate, toDate, college, department, courseId, internshipId, batchId, status } = req.query;

    const studentWhere = ["role = 'student'"];
    const studentParams = [];
    if (fromDate) { studentWhere.push('DATE(created_at) >= ?'); studentParams.push(fromDate); }
    if (toDate) { studentWhere.push('DATE(created_at) <= ?'); studentParams.push(toDate); }
    if (college) { studentWhere.push('college_name = ?'); studentParams.push(college); }
    if (department) { studentWhere.push('branch = ?'); studentParams.push(department); }
    if (status) { studentWhere.push('approval_status = ?'); studentParams.push(status); }
    if (batchId) {
      studentWhere.push("id IN (SELECT user_id FROM batch_students WHERE batch_id = ? AND status = 'active')");
      studentParams.push(Number(batchId));
    } else if (internshipId) {
      studentWhere.push("id IN (SELECT bs.user_id FROM batch_students bs JOIN internship_batches ib ON bs.batch_id = ib.id WHERE ib.internship_id = ? AND bs.status = 'active')");
      studentParams.push(Number(internshipId));
    }
    if (courseId) {
      studentWhere.push('id IN (SELECT user_id FROM enrollments WHERE program_id = ?)');
      studentParams.push(courseId);
    }
    const sw = studentWhere.join(' AND ');

    const [[studentStats]] = await db.query(
      `SELECT
        COUNT(*) AS totalStudents,
        SUM(CASE WHEN approval_status = 'approved' THEN 1 ELSE 0 END) AS approvedStudents,
        SUM(CASE WHEN approval_status = 'pending' THEN 1 ELSE 0 END) AS pendingStudents,
        SUM(CASE WHEN approval_status = 'rejected' THEN 1 ELSE 0 END) AS rejectedStudents
       FROM users WHERE ${sw}`,
      studentParams
    );

    const [[courseStats]] = await db.query('SELECT COUNT(*) AS totalCourses FROM programs WHERE COALESCE(is_archived, 0) = 0');
    const [[intStats]] = await db.query("SELECT COUNT(*) AS activeInternships FROM internships WHERE status IN ('active', 'draft')");
    const [[batchStats]] = await db.query("SELECT COUNT(*) AS activeBatches FROM internship_batches WHERE status IN ('active', 'upcoming')");
    const [[lcStats]] = await db.query(
      `SELECT
        SUM(CASE WHEN status IN ('scheduled', 'live') THEN 1 ELSE 0 END) AS upcomingLiveClasses,
        SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) AS completedLiveClasses
       FROM live_classes`
    );
    const [[recStats]] = await db.query('SELECT COUNT(*) AS availableRecordings FROM class_recordings WHERE is_published = 1');
    const [[enrStats]] = await db.query(
      `SELECT
        COUNT(*) AS totalEnrollments,
        SUM(CASE WHEN progress_pct >= 100 THEN 1 ELSE 0 END) AS certificatesIssued
       FROM enrollments`
    );

    // Charts
    const [regGrowth] = await db.query(
      `SELECT DATE_FORMAT(created_at, '%Y-%m-%d') AS dayLabel, COUNT(*) AS count
       FROM users WHERE ${sw}
       GROUP BY DATE_FORMAT(created_at, '%Y-%m-%d')
       ORDER BY dayLabel ASC LIMIT 14`,
      studentParams
    );

    const [programEnrollments] = await db.query(
      `SELECT p.short_name AS label, COUNT(e.id) AS count
       FROM programs p
       LEFT JOIN enrollments e ON e.program_id = p.id
       WHERE COALESCE(p.is_archived, 0) = 0
       GROUP BY p.id, p.short_name
       ORDER BY count DESC, p.sort_order ASC`
    );

    const [collegesList] = await db.query(
      "SELECT DISTINCT college_name FROM users WHERE role = 'student' AND college_name IS NOT NULL AND college_name != '' ORDER BY college_name ASC"
    );
    const [departmentsList] = await db.query(
      "SELECT DISTINCT branch FROM users WHERE role = 'student' AND branch IS NOT NULL AND branch != '' ORDER BY branch ASC"
    );

    res.json({
      stats: {
        totalStudents: Number(studentStats?.totalStudents || 0),
        approvedStudents: Number(studentStats?.approvedStudents || 0),
        pendingStudents: Number(studentStats?.pendingStudents || 0),
        rejectedStudents: Number(studentStats?.rejectedStudents || 0),
        totalCourses: Number(courseStats?.totalCourses || 0),
        activeInternships: Number(intStats?.activeInternships || 0),
        activeBatches: Number(batchStats?.activeBatches || 0),
        upcomingLiveClasses: Number(lcStats?.upcomingLiveClasses || 0),
        completedLiveClasses: Number(lcStats?.completedLiveClasses || 0),
        availableRecordings: Number(recStats?.availableRecordings || 0),
        totalEnrollments: Number(enrStats?.totalEnrollments || 0),
        certificatesIssued: Number(enrStats?.certificatesIssued || 0)
      },
      charts: {
        registrationGrowth: regGrowth,
        programEnrollments,
        registrationStatus: [
          { label: 'Approved', count: Number(studentStats?.approvedStudents || 0) },
          { label: 'Pending', count: Number(studentStats?.pendingStudents || 0) },
          { label: 'Rejected', count: Number(studentStats?.rejectedStudents || 0) }
        ]
      },
      filterOptions: {
        colleges: collegesList.map((r) => r.college_name),
        departments: departmentsList.map((r) => r.branch)
      }
    });
  } catch (err) {
    console.error('[Analytics Error]', err);
    res.status(500).json({ error: 'Unable to compute analytics.' });
  }
});

router.get('/analytics/export', async (req, res) => {
  try {
    const db = getPool();
    const [rows] = await db.query(
      `SELECT u.id, u.full_name, u.email, u.roll_no, u.college_name, u.branch, u.approval_status, u.created_at,
              (SELECT GROUP_CONCAT(e.program_id SEPARATOR '; ') FROM enrollments e WHERE e.user_id = u.id) AS courses,
              (SELECT GROUP_CONCAT(ib.batch_code SEPARATOR '; ') FROM batch_students bs JOIN internship_batches ib ON bs.batch_id = ib.id WHERE bs.user_id = u.id AND bs.status = 'active') AS batches
       FROM users u WHERE u.role = 'student' ORDER BY u.created_at DESC`
    );
    const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const header = ['ID', 'Full Name', 'Email', 'Roll No', 'College', 'Department', 'Status', 'Courses', 'Batches', 'Registered At'].join(',');
    const lines = rows.map((r) =>
      [r.id, r.full_name, r.email, r.roll_no, r.college_name, r.branch, r.approval_status, r.courses, r.batches, r.created_at].map(esc).join(',')
    );
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="brainovision-lms-report.csv"');
    res.send([header, ...lines].join('\n'));
  } catch (err) {
    res.status(500).json({ error: 'Failed to export CSV report.' });
  }
});

// =========================================================================
// 2. INTERNSHIP MANAGEMENT
// =========================================================================
router.get('/internships', async (_req, res) => {
  try {
    const db = getPool();
    const [rows] = await db.query(
      `SELECT i.*, p.title AS course_title,
              (SELECT COUNT(*) FROM internship_batches ib WHERE ib.internship_id = i.id) AS batch_count,
              (SELECT COUNT(DISTINCT bs.user_id) FROM batch_students bs JOIN internship_batches ib2 ON bs.batch_id = ib2.id WHERE ib2.internship_id = i.id AND bs.status = 'active') AS student_count
       FROM internships i
       LEFT JOIN programs p ON i.course_id = p.id
       ORDER BY i.created_at DESC`
    );
    res.json({ internships: rows });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load internships.' });
  }
});

router.post('/internships', async (req, res) => {
  try {
    const b = req.body;
    if (!b.name || !b.domain) return res.status(400).json({ error: 'Internship name and domain are required.' });
    const slug = (b.slug || b.name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') + '-' + Date.now().toString().slice(-4);
    const db = getPool();
    const [ins] = await db.query(
      `INSERT INTO internships (name, slug, domain, start_date, end_date, duration_label, training_mode, course_id, description, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [b.name.trim(), slug, b.domain.trim(), b.startDate || null, b.endDate || null, b.durationLabel || '6 Weeks', b.trainingMode || 'Online', b.courseId || null, b.description || '', b.status || 'active']
    );
    await logAudit(req.user.email, 'CREATE_INTERNSHIP', 'internship', ins.insertId, { name: b.name });
    res.status(201).json({ id: ins.insertId, message: 'Internship created.' });
  } catch (err) {
    res.status(500).json({ error: err.message || 'Failed to create internship.' });
  }
});

router.put('/internships/:id', async (req, res) => {
  try {
    const b = req.body;
    const db = getPool();
    await db.query(
      `UPDATE internships SET name = ?, domain = ?, start_date = ?, end_date = ?, duration_label = ?, training_mode = ?, course_id = ?, description = ?, status = ? WHERE id = ?`,
      [b.name, b.domain, b.startDate || null, b.endDate || null, b.durationLabel || '6 Weeks', b.trainingMode || 'Online', b.courseId || null, b.description || '', b.status || 'active', req.params.id]
    );
    await logAudit(req.user.email, 'UPDATE_INTERNSHIP', 'internship', req.params.id, { name: b.name });
    res.json({ message: 'Internship updated.' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update internship.' });
  }
});

router.delete('/internships/:id', async (req, res) => {
  try {
    const db = getPool();
    await db.query('DELETE FROM internships WHERE id = ?', [req.params.id]);
    await logAudit(req.user.email, 'DELETE_INTERNSHIP', 'internship', req.params.id);
    res.json({ message: 'Internship deleted.' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete internship.' });
  }
});

// =========================================================================
// 3. BATCH MANAGEMENT & ALLOCATION
// =========================================================================
router.get('/batches', async (req, res) => {
  try {
    const db = getPool();
    const { internshipId } = req.query;
    const where = internshipId ? 'WHERE ib.internship_id = ?' : '';
    const params = internshipId ? [Number(internshipId)] : [];
    const [rows] = await db.query(
      `SELECT ib.*, i.name AS internship_name, i.domain AS internship_domain,
              (SELECT COUNT(*) FROM batch_students bs WHERE bs.batch_id = ib.id AND bs.status = 'active') AS student_count,
              (SELECT GROUP_CONCAT(bc.program_id SEPARATOR ',') FROM batch_courses bc WHERE bc.batch_id = ib.id) AS assigned_courses
       FROM internship_batches ib
       JOIN internships i ON ib.internship_id = i.id
       ${where}
       ORDER BY ib.created_at DESC`,
      params
    );
    res.json({
      batches: rows.map((r) => ({
        ...r,
        assignedCourseIds: r.assigned_courses ? r.assigned_courses.split(',') : []
      }))
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load batches.' });
  }
});

router.post('/batches', async (req, res) => {
  try {
    const b = req.body;
    if (!b.internshipId || !b.batchCode || !b.name) {
      return res.status(400).json({ error: 'Internship, batch code, and batch name are required.' });
    }
    const db = getPool();
    const [ins] = await db.query(
      `INSERT INTO internship_batches (internship_id, batch_code, name, capacity, timing_label, college_name, department, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [Number(b.internshipId), b.batchCode.trim(), b.name.trim(), Number(b.capacity || 120), b.timingLabel || '09:00 AM - 10:30 AM IST', b.collegeName || '', b.department || '', b.status || 'active']
    );
    if (Array.isArray(b.courseIds)) {
      for (const cid of b.courseIds) {
        await db.query('INSERT IGNORE INTO batch_courses (batch_id, program_id) VALUES (?, ?)', [ins.insertId, cid]);
      }
    }
    await logAudit(req.user.email, 'CREATE_BATCH', 'batch', ins.insertId, { code: b.batchCode });
    res.status(201).json({ id: ins.insertId, message: 'Batch created.' });
  } catch (err) {
    res.status(500).json({ error: err.message || 'Failed to create batch.' });
  }
});

router.put('/batches/:id', async (req, res) => {
  try {
    const b = req.body;
    const db = getPool();
    await db.query(
      `UPDATE internship_batches SET batch_code = ?, name = ?, capacity = ?, timing_label = ?, college_name = ?, department = ?, status = ? WHERE id = ?`,
      [b.batchCode, b.name, Number(b.capacity || 120), b.timingLabel, b.collegeName || '', b.department || '', b.status || 'active', req.params.id]
    );
    res.json({ message: 'Batch updated.' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update batch.' });
  }
});

router.delete('/batches/:id', async (req, res) => {
  try {
    const db = getPool();
    await db.query('DELETE FROM internship_batches WHERE id = ?', [req.params.id]);
    res.json({ message: 'Batch deleted.' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete batch.' });
  }
});

router.get('/batches/:id/details', async (req, res) => {
  try {
    const db = getPool();
    const [students] = await db.query(
      `SELECT u.id, u.full_name, u.email, u.roll_no, u.college_name, u.branch, bs.joined_at
       FROM batch_students bs
       JOIN users u ON bs.user_id = u.id
       WHERE bs.batch_id = ? AND bs.status = 'active'
       ORDER BY u.full_name ASC`,
      [req.params.id]
    );
    const [courses] = await db.query(
      `SELECT p.id, p.title, p.short_name
       FROM batch_courses bc
       JOIN programs p ON bc.program_id = p.id
       WHERE bc.batch_id = ?`,
      [req.params.id]
    );
    res.json({ students, courses });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load batch members.' });
  }
});

router.post('/batches/:id/students', async (req, res) => {
  try {
    const userIds = Array.isArray(req.body?.userIds) ? req.body.userIds : [];
    const db = getPool();
    const [[batch]] = await db.query('SELECT capacity FROM internship_batches WHERE id = ?', [req.params.id]);
    if (!batch) return res.status(404).json({ error: 'Batch not found.' });

    const [[cur]] = await db.query("SELECT COUNT(*) AS cnt FROM batch_students WHERE batch_id = ? AND status = 'active'", [req.params.id]);
    let added = 0;
    const [assignedCourses] = await db.query('SELECT program_id FROM batch_courses WHERE batch_id = ?', [req.params.id]);

    for (const uid of userIds) {
      if (cur.cnt + added >= batch.capacity) break;
      await db.query(
        "INSERT INTO batch_students (batch_id, user_id, status) VALUES (?, ?, 'active') ON DUPLICATE KEY UPDATE status = 'active'",
        [req.params.id, Number(uid)]
      );
      for (const c of assignedCourses) {
        await db.query(
          "INSERT IGNORE INTO enrollments (user_id, program_id, status, completed_modules_json, progress_pct) VALUES (?, ?, 'active', '[]', 0)",
          [Number(uid), c.program_id]
        );
      }
      added += 1;
    }
    await logAudit(req.user.email, 'ADD_BATCH_STUDENTS', 'batch', req.params.id, { count: added });
    res.json({ message: `Added ${added} student(s) to batch.`, added });
  } catch (err) {
    res.status(500).json({ error: 'Failed to allocate students.' });
  }
});

router.delete('/batches/:id/students/:userId', async (req, res) => {
  try {
    const db = getPool();
    await db.query("UPDATE batch_students SET status = 'removed' WHERE batch_id = ? AND user_id = ?", [req.params.id, req.params.userId]);
    res.json({ message: 'Student removed from batch.' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to remove student.' });
  }
});

router.post('/batches/:id/transfer', async (req, res) => {
  try {
    const { userId, targetBatchId } = req.body;
    const db = getPool();
    await db.query("UPDATE batch_students SET status = 'transferred' WHERE batch_id = ? AND user_id = ?", [req.params.id, userId]);
    await db.query(
      "INSERT INTO batch_students (batch_id, user_id, status) VALUES (?, ?, 'active') ON DUPLICATE KEY UPDATE status = 'active'",
      [targetBatchId, userId]
    );
    await logAudit(req.user.email, 'TRANSFER_STUDENT', 'batch', targetBatchId, { userId, fromBatch: req.params.id });
    res.json({ message: 'Student transferred to new batch.' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to transfer student.' });
  }
});

router.post('/batches/:id/courses', async (req, res) => {
  try {
    const courseIds = Array.isArray(req.body?.courseIds) ? req.body.courseIds : [];
    const db = getPool();
    await db.query('DELETE FROM batch_courses WHERE batch_id = ?', [req.params.id]);
    for (const cid of courseIds) {
      await db.query('INSERT IGNORE INTO batch_courses (batch_id, program_id) VALUES (?, ?)', [req.params.id, cid]);
    }
    const [members] = await db.query("SELECT user_id FROM batch_students WHERE batch_id = ? AND status = 'active'", [req.params.id]);
    for (const m of members) {
      for (const cid of courseIds) {
        await db.query("INSERT IGNORE INTO enrollments (user_id, program_id, status, completed_modules_json, progress_pct) VALUES (?, ?, 'active', '[]', 0)", [m.user_id, cid]);
      }
    }
    res.json({ message: `Assigned ${courseIds.length} course(s) to batch.` });
  } catch (err) {
    res.status(500).json({ error: 'Failed to assign courses to batch.' });
  }
});

router.post('/batches/:id/import', upload.single('file'), async (req, res) => {
  try {
    const csvText = req.file ? req.file.buffer.toString('utf8') : (req.body.csvText || '');
    if (!csvText.trim()) return res.status(400).json({ error: 'CSV content is required.' });
    const records = parse(csvText, { columns: true, skip_empty_lines: true, trim: true });
    const db = getPool();
    const defaultPwHash = await bcrypt.hash(req.body.defaultPassword || 'Brainovision@123', 10);
    let added = 0;

    for (const r of records) {
      const email = (r.email || '').trim().toLowerCase();
      const fullName = (r.full_name || r.fullName || '').trim();
      if (!email || !fullName) continue;

      let [uRows] = await db.query('SELECT id FROM users WHERE email = ?', [email]);
      let userId;
      if (uRows.length === 0) {
        const [ins] = await db.query(
          `INSERT INTO users (full_name, email, roll_no, college_name, phone, branch, password_hash, role, approval_status, registration_source, approved_by, approved_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, 'student', 'approved', 'csv_bulk', ?, NOW())`,
          [fullName, email, r.roll_no || '', r.college_name || '', r.phone || '', r.branch || '', defaultPwHash, req.user.email]
        );
        userId = ins.insertId;
      } else {
        userId = uRows[0].id;
      }
      await db.query("INSERT INTO batch_students (batch_id, user_id, status) VALUES (?, ?, 'active') ON DUPLICATE KEY UPDATE status = 'active'", [req.params.id, userId]);
      added += 1;
    }
    res.json({ message: `Imported and assigned ${added} student(s) into batch.`, added });
  } catch (err) {
    res.status(500).json({ error: err.message || 'Batch CSV import failed.' });
  }
});

// =========================================================================
// 4. LIVE CLASSES & ZOOM SCHEDULING
// =========================================================================
router.get('/live-classes', async (req, res) => {
  try {
    const db = getPool();
    const { batchId, internshipId } = req.query;
    const conds = [];
    const params = [];
    if (batchId) { conds.push('lc.batch_id = ?'); params.push(Number(batchId)); }
    if (internshipId) { conds.push('lc.internship_id = ?'); params.push(Number(internshipId)); }
    const where = conds.length ? `WHERE ${conds.join(' AND ')}` : '';
    const [rows] = await db.query(
      `SELECT lc.*, i.name AS internship_name, ib.name AS batch_name, ib.batch_code,
              (SELECT COUNT(*) FROM batch_students bs WHERE bs.batch_id = lc.batch_id AND bs.status = 'active') AS student_count
       FROM live_classes lc
       JOIN internships i ON lc.internship_id = i.id
       JOIN internship_batches ib ON lc.batch_id = ib.id
       ${where}
       ORDER BY lc.session_date DESC, lc.start_time_ist DESC`,
      params
    );
    res.json({ liveClasses: rows });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load live classes.' });
  }
});

router.post('/live-classes', async (req, res) => {
  try {
    const b = req.body;
    if (!b.internshipId || !b.batchId || !b.sessionTitle || !b.sessionDate) {
      return res.status(400).json({ error: 'Internship, batch, session title, and date are required.' });
    }
    const db = getPool();
    const [[batchInfo]] = await db.query(
      'SELECT ib.name AS batch_name, i.name AS internship_name FROM internship_batches ib JOIN internships i ON ib.internship_id = i.id WHERE ib.id = ?',
      [Number(b.batchId)]
    );
    if (!batchInfo) return res.status(404).json({ error: 'Selected batch not found.' });

    const zoomRes = await createZoomMeeting({
      sessionTitle: `${b.sessionTitle} (${batchInfo.batch_name})`,
      sessionDate: b.sessionDate,
      startTimeIst: b.startTimeIst || '09:00',
      durationMinutes: b.durationMinutes || 90,
      autoRecord: b.autoRecord !== false
    });

    const [ins] = await db.query(
      `INSERT INTO live_classes (internship_id, batch_id, session_title, session_date, start_time_ist, duration_minutes, zoom_meeting_id, zoom_start_url, zoom_join_url, meeting_mode, auto_record, reminder_minutes, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'scheduled')`,
      [Number(b.internshipId), Number(b.batchId), b.sessionTitle.trim(), b.sessionDate, b.startTimeIst || '09:00', Number(b.durationMinutes || 90), zoomRes.meetingId, zoomRes.startUrl, zoomRes.joinUrl, zoomRes.mode, b.autoRecord !== false ? 1 : 0, Number(b.reminderMinutes || 30)]
    );

    const recipients = await getBatchRecipients(db, Number(b.batchId));
    for (const r of recipients) {
      await db.query(
        "INSERT INTO notifications (user_id, title, message, type, action_url) VALUES (?, ?, ?, 'live_class', ?)",
        [r.id, `New Live Class: ${b.sessionTitle}`, `${batchInfo.internship_name} (${batchInfo.batch_name}) scheduled on ${b.sessionDate} at ${b.startTimeIst || '09:00'} IST.`, zoomRes.joinUrl]
      );
    }

    let emailInfo = { queued: 0 };
    if (b.sendEmail !== false && recipients.length > 0) {
      emailInfo = await queueAndSendBatchEmails({
        recipients,
        subject: `Upcoming Live Class – ${batchInfo.internship_name}: ${b.sessionTitle}`,
        category: 'meeting_invite',
        relatedId: ins.insertId,
        buildHtml: (student) =>
          buildLiveClassEmailHtml({
            studentName: student.full_name,
            internshipName: batchInfo.internship_name,
            batchName: batchInfo.batch_name,
            title: b.sessionTitle,
            dateStr: b.sessionDate,
            timeStr: b.startTimeIst || '09:00',
            joinUrl: zoomRes.joinUrl
          })
      });
    }

    await logAudit(req.user.email, 'SCHEDULE_LIVE_CLASS', 'live_class', ins.insertId, { mode: zoomRes.mode, recipients: recipients.length });
    res.status(201).json({
      id: ins.insertId,
      meetingId: zoomRes.meetingId,
      joinUrl: zoomRes.joinUrl,
      mode: zoomRes.mode,
      emailsQueued: emailInfo.queued,
      message: `Live class scheduled (${zoomRes.mode}). ${emailInfo.queued} student email notification(s) queued.`
    });
  } catch (err) {
    console.error('[Create Live Class Error]', err);
    res.status(500).json({ error: err.message || 'Failed to schedule live class.' });
  }
});

router.put('/live-classes/:id', async (req, res) => {
  try {
    const b = req.body;
    const db = getPool();
    const [[lc]] = await db.query(
      'SELECT lc.*, i.name AS internship_name, ib.name AS batch_name FROM live_classes lc JOIN internships i ON lc.internship_id = i.id JOIN internship_batches ib ON lc.batch_id = ib.id WHERE lc.id = ?',
      [req.params.id]
    );
    if (!lc) return res.status(404).json({ error: 'Live class not found.' });

    if (b.status === 'cancelled') {
      await cancelZoomMeeting(lc.zoom_meeting_id).catch(() => {});
      await db.query("UPDATE live_classes SET status = 'cancelled' WHERE id = ?", [lc.id]);
    } else {
      await updateZoomMeeting(lc.zoom_meeting_id, {
        sessionTitle: b.sessionTitle || lc.session_title,
        sessionDate: b.sessionDate || String(lc.session_date).slice(0, 10),
        startTimeIst: b.startTimeIst || lc.start_time_ist,
        durationMinutes: b.durationMinutes || lc.duration_minutes
      }).catch(() => {});
      await db.query(
        'UPDATE live_classes SET session_title = ?, session_date = ?, start_time_ist = ?, duration_minutes = ?, status = ? WHERE id = ?',
        [b.sessionTitle || lc.session_title, b.sessionDate || String(lc.session_date).slice(0, 10), b.startTimeIst || lc.start_time_ist, Number(b.durationMinutes || lc.duration_minutes), b.status || lc.status, lc.id]
      );
    }

    if (b.notifyStudents) {
      const recipients = await getBatchRecipients(db, lc.batch_id);
      const isCancelled = b.status === 'cancelled';
      await queueAndSendBatchEmails({
        recipients,
        subject: `${isCancelled ? 'Class Cancelled' : 'Class Rescheduled'} – ${lc.session_title}`,
        category: isCancelled ? 'cancel' : 'reschedule',
        relatedId: lc.id,
        buildHtml: (s) =>
          buildLiveClassEmailHtml({
            studentName: s.full_name,
            internshipName: lc.internship_name,
            batchName: lc.batch_name,
            title: b.sessionTitle || lc.session_title,
            dateStr: b.sessionDate || String(lc.session_date).slice(0, 10),
            timeStr: b.startTimeIst || lc.start_time_ist,
            joinUrl: isCancelled ? '' : lc.zoom_join_url,
            actionNote: isCancelled ? 'This live training session has been cancelled.' : 'Please note the updated schedule for your live training class.'
          })
      });
    }
    res.json({ message: 'Live class updated.' });
  } catch (err) {
    res.status(500).json({ error: err.message || 'Failed to update live class.' });
  }
});

router.delete('/live-classes/:id', async (req, res) => {
  try {
    const db = getPool();
    await db.query('DELETE FROM live_classes WHERE id = ?', [req.params.id]);
    res.json({ message: 'Live class deleted.' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete live class.' });
  }
});

router.post('/live-classes/:id/notify', async (req, res) => {
  try {
    const db = getPool();
    const [[lc]] = await db.query(
      'SELECT lc.*, i.name AS internship_name, ib.name AS batch_name FROM live_classes lc JOIN internships i ON lc.internship_id = i.id JOIN internship_batches ib ON lc.batch_id = ib.id WHERE lc.id = ?',
      [req.params.id]
    );
    if (!lc) return res.status(404).json({ error: 'Live class not found.' });
    const recipients = await getBatchRecipients(db, lc.batch_id);
    const info = await queueAndSendBatchEmails({
      recipients,
      subject: `Reminder: ${lc.session_title} (${lc.batch_name})`,
      category: 'reminder',
      relatedId: lc.id,
      buildHtml: (s) =>
        buildLiveClassEmailHtml({
          studentName: s.full_name,
          internshipName: lc.internship_name,
          batchName: lc.batch_name,
          title: lc.session_title,
          dateStr: String(lc.session_date).slice(0, 10),
          timeStr: lc.start_time_ist,
          joinUrl: lc.zoom_join_url,
          actionNote: 'Reminder: Your live session starts soon!'
        })
    });
    res.json({ message: `Queued reminders for ${info.queued} batch student(s).`, queued: info.queued });
  } catch (err) {
    res.status(500).json({ error: 'Failed to queue notifications.' });
  }
});

// =========================================================================
// 5. CLASS RECORDINGS & ZOOM SYNC
// =========================================================================
router.get('/recordings', async (req, res) => {
  try {
    const db = getPool();
    const [rows] = await db.query(
      `SELECT cr.*, i.name AS internship_name, ib.name AS batch_name, ib.batch_code
       FROM class_recordings cr
       JOIN internships i ON cr.internship_id = i.id
       JOIN internship_batches ib ON cr.batch_id = ib.id
       ORDER BY cr.recorded_at DESC`
    );
    res.json({ recordings: rows });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load recordings.' });
  }
});

router.post('/recordings', async (req, res) => {
  try {
    const b = req.body;
    if (!b.internshipId || !b.batchId || !b.title || !b.recordingUrl) {
      return res.status(400).json({ error: 'Internship, batch, title, and recording URL are required.' });
    }
    const db = getPool();
    const [ins] = await db.query(
      `INSERT INTO class_recordings (live_class_id, internship_id, batch_id, title, recording_url, storage_provider, duration_label, is_published)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [b.liveClassId || null, Number(b.internshipId), Number(b.batchId), b.title.trim(), b.recordingUrl.trim(), b.storageProvider || 'manual_url', b.durationLabel || '1 hr 30 min', b.isPublished !== false ? 1 : 0]
    );
    if (b.liveClassId) {
      await db.query("UPDATE live_classes SET status = 'completed' WHERE id = ?", [Number(b.liveClassId)]);
    }
    res.status(201).json({ id: ins.insertId, message: 'Recording published to selected batch.' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to add recording.' });
  }
});

router.put('/recordings/:id', async (req, res) => {
  try {
    const b = req.body;
    const db = getPool();
    await db.query(
      'UPDATE class_recordings SET title = ?, recording_url = ?, duration_label = ?, is_published = ? WHERE id = ?',
      [b.title, b.recordingUrl, b.durationLabel || '1 hr 30 min', b.isPublished ? 1 : 0, req.params.id]
    );
    res.json({ message: 'Recording updated.' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update recording.' });
  }
});

router.delete('/recordings/:id', async (req, res) => {
  try {
    const db = getPool();
    await db.query('DELETE FROM class_recordings WHERE id = ?', [req.params.id]);
    res.json({ message: 'Recording deleted.' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete recording.' });
  }
});

router.post('/recordings/sync', async (req, res) => {
  try {
    const { liveClassId } = req.body;
    const db = getPool();
    const [[lc]] = await db.query(
      'SELECT lc.*, i.name AS internship_name, ib.name AS batch_name FROM live_classes lc JOIN internships i ON lc.internship_id = i.id JOIN internship_batches ib ON lc.batch_id = ib.id WHERE lc.id = ?',
      [liveClassId]
    );
    if (!lc) return res.status(404).json({ error: 'Live class not found.' });

    const synced = await fetchZoomMeetingRecordings(lc.zoom_meeting_id);
    let createdCount = 0;
    for (const f of synced.files) {
      const [exists] = await db.query('SELECT id FROM class_recordings WHERE live_class_id = ? AND recording_url = ?', [lc.id, f.playUrl]);
      if (exists.length === 0) {
        await db.query(
          `INSERT INTO class_recordings (live_class_id, internship_id, batch_id, title, recording_url, storage_provider, duration_label, is_published)
           VALUES (?, ?, ?, ?, ?, 'zoom_cloud', ?, 1)`,
          [lc.id, lc.internship_id, lc.batch_id, `${lc.session_title} (${lc.batch_name})`, f.playUrl, f.durationLabel]
        );
        createdCount += 1;
      }
    }
    await db.query("UPDATE live_classes SET status = 'completed' WHERE id = ?", [lc.id]);
    res.json({
      message: `Synced ${createdCount} recording(s) (${synced.mode}).`,
      mode: synced.mode
    });
  } catch (err) {
    res.status(500).json({ error: err.message || 'Failed to sync recording.' });
  }
});

// =========================================================================
// 6. EMAIL LOGS, AUDIT LOGS & ZOOM INTEGRATION SETTINGS
// =========================================================================
router.get('/email-logs', async (_req, res) => {
  try {
    const db = getPool();
    const [rows] = await db.query('SELECT id, recipient_email, recipient_name, subject, category, status, attempts, error_message, sent_at, created_at FROM email_logs ORDER BY id DESC LIMIT 200');
    res.json({ logs: rows });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load email logs.' });
  }
});

router.post('/email-logs/:id/retry', async (req, res) => {
  try {
    const result = await processEmailQueueBatch([Number(req.params.id)]);
    res.json({ message: `Retry processed (sent: ${result.sent}, failed: ${result.failed}).`, result });
  } catch (err) {
    res.status(500).json({ error: 'Retry failed.' });
  }
});

router.post('/email-logs/retry-failed', async (_req, res) => {
  try {
    const db = getPool();
    const [failedRows] = await db.query("SELECT id FROM email_logs WHERE status = 'failed' ORDER BY id ASC LIMIT 50");
    if (failedRows.length === 0) return res.json({ message: 'No failed emails in queue.' });
    const result = await processEmailQueueBatch(failedRows.map((r) => r.id));
    res.json({ message: `Retried ${failedRows.length} email(s): sent ${result.sent}, failed ${result.failed}.`, result });
  } catch (err) {
    res.status(500).json({ error: 'Bulk retry failed.' });
  }
});

router.get('/audit-logs', async (_req, res) => {
  try {
    const db = getPool();
    const [rows] = await db.query('SELECT * FROM audit_logs ORDER BY id DESC LIMIT 100');
    res.json({ logs: rows });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load audit logs.' });
  }
});

router.get('/integrations/zoom', async (_req, res) => {
  try {
    const cfg = await getZoomConfig();
    res.json({
      zoom: {
        accountId: cfg.accountId,
        clientId: cfg.clientId,
        clientSecret: cfg.clientSecret ? '********' : '',
        webhookSecret: cfg.webhookSecret ? '********' : '',
        hostEmail: cfg.hostEmail,
        autoRecord: cfg.autoRecord,
        isConfigured: cfg.isConfigured
      }
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load Zoom settings.' });
  }
});

router.put('/integrations/zoom', async (req, res) => {
  try {
    const b = req.body;
    const db = getPool();
    const pairs = [
      ['zoom_account_id', b.accountId || ''],
      ['zoom_client_id', b.clientId || ''],
      ['zoom_host_email', b.hostEmail || 'me'],
      ['zoom_auto_record', String(b.autoRecord !== false)]
    ];
    if (b.clientSecret && b.clientSecret !== '********') pairs.push(['zoom_client_secret', b.clientSecret]);
    if (b.webhookSecret && b.webhookSecret !== '********') pairs.push(['zoom_webhook_secret', b.webhookSecret]);

    for (const [k, v] of pairs) {
      await db.query('INSERT INTO app_settings (setting_key, setting_value) VALUES (?, ?) ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)', [k, String(v)]);
    }
    await logAudit(req.user.email, 'UPDATE_ZOOM_SETTINGS', 'integration', 'zoom');
    res.json({ message: 'Zoom integration configuration saved.' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to save Zoom settings.' });
  }
});

router.post('/integrations/zoom/test', async (_req, res) => {
  try {
    const cfg = await getZoomConfig();
    if (!cfg.isConfigured) {
      return res.json({
        ok: true,
        mode: 'example',
        message: 'Running in Example Mode (no Zoom OAuth credentials entered yet). Meetings & simulated cloud recordings work cleanly offline; enter real Zoom credentials anytime.'
      });
    }
    await getZoomAccessToken(cfg);
    res.json({ ok: true, mode: 'zoom_api', message: 'Connected live to Zoom Server-to-Server OAuth API!' });
  } catch (err) {
    res.status(502).json({ error: `Zoom connection test failed: ${err.message}` });
  }
});

export default router;
