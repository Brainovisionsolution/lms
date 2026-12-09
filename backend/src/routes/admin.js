import express from 'express';
import bcrypt from 'bcryptjs';
import multer from 'multer';
import { parse } from 'csv-parse/sync';
import { getPool } from '../config/db.js';
import { requireAdmin, requireAuth } from '../middleware/auth.js';
import { getSmtpConfig, sendAdminOtpEmail } from '../utils/emailService.js';

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 } });

router.use(requireAuth, requireAdmin);

function safeJson(val, fallback = []) {
  if (!val) return fallback;
  if (typeof val !== 'string') return val;
  try {
    return JSON.parse(val);
  } catch {
    return fallback;
  }
}

async function grantStudentEnrollments(db, userId, programIds = []) {
  const uniqueIds = [...new Set(programIds.filter(Boolean))];
  if (uniqueIds.length === 0) return;

  const [validProgs] = await db.query('SELECT id FROM programs');
  const validSet = new Set(validProgs.map(p => p.id));

  for (const pid of uniqueIds) {
    if (!validSet.has(pid)) continue;
    await db.query(
      `INSERT INTO enrollments (user_id, program_id, status, completed_modules_json, progress_pct)
       VALUES (?, ?, 'active', '[]', 0)
       ON DUPLICATE KEY UPDATE status = 'active'`,
      [userId, pid]
    );
  }
}

// GET /api/admin/overview
router.get('/overview', async (_req, res) => {
  try {
    const db = getPool();
    const [[counts]] = await db.query(`
      SELECT
        (SELECT COUNT(*) FROM users WHERE role = 'student') AS totalStudents,
        (SELECT COUNT(*) FROM users WHERE role = 'student' AND approval_status = 'pending') AS pendingRequests,
        (SELECT COUNT(*) FROM users WHERE role = 'student' AND approval_status = 'approved') AS approvedStudents,
        (SELECT COUNT(*) FROM users WHERE role = 'student' AND approval_status = 'rejected') AS rejectedStudents,
        (SELECT COUNT(*) FROM programs) AS totalPrograms,
        (SELECT COUNT(*) FROM program_modules) AS totalModules,
        (SELECT COUNT(*) FROM quizzes) AS totalQuizzes,
        (SELECT COUNT(*) FROM assignments) AS totalAssignments,
        (SELECT COUNT(*) FROM assignment_submissions WHERE status IN ('submitted', 'under_review')) AS pendingSubmissions,
        (SELECT COUNT(*) FROM enrollments WHERE status = 'active') AS activeEnrollments
    `);

    const [recentRequests] = await db.query(
      `SELECT id, full_name, email, roll_no, college_name, approval_status, requested_programs_json, created_at
       FROM users WHERE role = 'student'
       ORDER BY created_at DESC LIMIT 8`
    );

    const [recentBatches] = await db.query(
      'SELECT * FROM csv_import_batches ORDER BY created_at DESC LIMIT 6'
    );

    res.json({
      stats: counts,
      recentRequests: recentRequests.map(r => ({
        ...r,
        requestedPrograms: safeJson(r.requested_programs_json, [])
      })),
      recentBatches
    });
  } catch (err) {
    console.error('[Admin Overview Error]', err);
    res.status(500).json({ error: 'Unable to load overview.' });
  }
});

// GET /api/admin/requests
router.get('/requests', async (req, res) => {
  try {
    const status = (req.query.status || 'pending').toLowerCase();
    const q = (req.query.q || '').trim();
    const db = getPool();

    let sql = "SELECT * FROM users WHERE role = 'student'";
    const params = [];
    if (status !== 'all') {
      sql += ' AND approval_status = ?';
      params.push(status);
    }
    if (q) {
      sql += ' AND (full_name LIKE ? OR email LIKE ? OR roll_no LIKE ? OR college_name LIKE ?)';
      const like = `%${q}%`;
      params.push(like, like, like, like);
    }
    sql += ' ORDER BY created_at DESC';

    const [rows] = await db.query(sql, params);
    const [allEnrollments] = await db.query('SELECT * FROM enrollments');
    const enrMap = {};
    for (const e of allEnrollments) {
      if (!enrMap[e.user_id]) enrMap[e.user_id] = [];
      enrMap[e.user_id].push(e);
    }

    res.json({
      requests: rows.map(u => ({
        id: u.id,
        fullName: u.full_name,
        email: u.email,
        rollNo: u.roll_no,
        collegeName: u.college_name,
        phone: u.phone,
        degree: u.degree,
        branch: u.branch,
        yearOfStudy: u.year_of_study,
        city: u.city,
        state: u.state,
        githubUrl: u.github_url,
        linkedinUrl: u.linkedin_url,
        approvalStatus: u.approval_status,
        rejectionReason: u.rejection_reason,
        registrationSource: u.registration_source,
        requestedPrograms: safeJson(u.requested_programs_json, []),
        enrollments: enrMap[u.id] || [],
        createdAt: u.created_at
      }))
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load access requests.' });
  }
});

// POST /api/admin/requests/:id/approve
router.post('/requests/:id/approve', async (req, res) => {
  try {
    const db = getPool();
    const [rows] = await db.query("SELECT * FROM users WHERE id = ? AND role = 'student'", [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ error: 'Student request not found.' });

    const student = rows[0];
    const requested = safeJson(student.requested_programs_json, []);
    const programsToGrant = Array.isArray(req.body?.programs) && req.body.programs.length > 0
      ? req.body.programs
      : requested;

    await db.query(
      `UPDATE users
       SET approval_status = 'approved', rejection_reason = NULL, approved_by = ?, approved_at = NOW()
       WHERE id = ?`,
      [req.user.email, student.id]
    );
    await grantStudentEnrollments(db, student.id, programsToGrant);

    res.json({ message: `Approved LMS access for ${student.full_name}.` });
  } catch (err) {
    console.error('[Approve Error]', err);
    res.status(500).json({ error: 'Failed to approve request.' });
  }
});

// POST /api/admin/requests/:id/reject
router.post('/requests/:id/reject', async (req, res) => {
  try {
    const db = getPool();
    const reason = (req.body?.reason || 'Verification requirements incomplete. Contact Brainovision Support.').trim();
    await db.query(
      `UPDATE users SET approval_status = 'rejected', rejection_reason = ? WHERE id = ? AND role = 'student'`,
      [reason, req.params.id]
    );
    res.json({ message: 'Student request rejected.' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to reject request.' });
  }
});

// GET /api/admin/course-requests — Pending unlock requests from approved students for locked courses
router.get('/course-requests', async (_req, res) => {
  try {
    const db = getPool();
    const [rows] = await db.query(
      `SELECT e.id AS enrollment_id, e.user_id, e.program_id, e.granted_at AS requested_at,
              u.full_name, u.email, u.roll_no, u.college_name,
              p.short_name AS course_short_name, p.title AS course_title
       FROM enrollments e
       JOIN users u ON e.user_id = u.id
       JOIN programs p ON e.program_id = p.id
       WHERE e.status = 'requested'
       ORDER BY e.granted_at DESC`
    );
    res.json({ courseRequests: rows });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load course access requests.' });
  }
});

// POST /api/admin/course-requests/grant — Admin grants unlocked access for a requested course
router.post('/course-requests/grant', async (req, res) => {
  try {
    const { userId, programId } = req.body || {};
    if (!userId || !programId) return res.status(400).json({ error: 'userId and programId are required.' });
    const db = getPool();
    await db.query(
      `INSERT INTO enrollments (user_id, program_id, status, completed_modules_json, progress_pct, granted_at)
       VALUES (?, ?, 'active', '[]', 0, NOW())
       ON DUPLICATE KEY UPDATE status = 'active', granted_at = NOW()`,
      [Number(userId), programId]
    );
    await db.query(
      `INSERT INTO notifications (user_id, title, message, type)
       VALUES (?, 'Course Access Granted', ?, 'course')`,
      [Number(userId), `Admin has unlocked "${programId}" for you! Open Enrolled Courses to start learning.`]
    );
    res.json({ message: 'Course access unlocked for student.' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to grant course access.' });
  }
});

// POST /api/admin/course-requests/decline — Admin declines course unlock request
router.post('/course-requests/decline', async (req, res) => {
  try {
    const { userId, programId } = req.body || {};
    if (!userId || !programId) return res.status(400).json({ error: 'userId and programId are required.' });
    const db = getPool();
    await db.query(
      "UPDATE enrollments SET status = 'revoked' WHERE user_id = ? AND program_id = ? AND status = 'requested'",
      [Number(userId), programId]
    );
    res.json({ message: 'Course access request declined.' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to decline course request.' });
  }
});

// POST /api/admin/requests/bulk-action
router.post('/requests/bulk-action', async (req, res) => {
  try {
    const { ids, action, reason } = req.body;
    if (!Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({ error: 'Select at least one student request.' });
    }
    const db = getPool();
    let count = 0;

    for (const id of ids) {
      const [rows] = await db.query("SELECT * FROM users WHERE id = ? AND role = 'student'", [id]);
      if (rows.length === 0) continue;
      if (action === 'approve') {
        await db.query(
          "UPDATE users SET approval_status = 'approved', rejection_reason = NULL, approved_by = ?, approved_at = NOW() WHERE id = ?",
          [req.user.email, id]
        );
        await grantStudentEnrollments(db, id, safeJson(rows[0].requested_programs_json, []));
        count += 1;
      } else if (action === 'reject') {
        await db.query(
          "UPDATE users SET approval_status = 'rejected', rejection_reason = ? WHERE id = ?",
          [reason || 'Request declined by Administrator.', id]
        );
        count += 1;
      }
    }

    res.json({ message: `${action === 'approve' ? 'Approved' : 'Rejected'} ${count} students.` });
  } catch (err) {
    res.status(500).json({ error: 'Bulk action failed.' });
  }
});

// GET /api/admin/students
router.get('/students', async (req, res) => {
  try {
    const db = getPool();
    const [users] = await db.query("SELECT * FROM users WHERE role = 'student' ORDER BY created_at DESC");
    const [enrollments] = await db.query('SELECT * FROM enrollments');

    const enrByUser = {};
    for (const e of enrollments) {
      if (!enrByUser[e.user_id]) enrByUser[e.user_id] = [];
      enrByUser[e.user_id].push(e);
    }

    res.json({
      students: users.map(u => ({
        id: u.id,
        fullName: u.full_name,
        email: u.email,
        rollNo: u.roll_no,
        collegeName: u.college_name,
        phone: u.phone,
        degree: u.degree,
        branch: u.branch,
        yearOfStudy: u.year_of_study,
        city: u.city,
        state: u.state,
        approvalStatus: u.approval_status,
        registrationSource: u.registration_source,
        requestedPrograms: safeJson(u.requested_programs_json, []),
        enrolledPrograms: (enrByUser[u.id] || []).filter(e => e.status === 'active' || e.status === 'completed').map(e => e.program_id),
        enrollments: enrByUser[u.id] || [],
        createdAt: u.created_at
      }))
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load students.' });
  }
});

// POST /api/admin/students — Manual add student
router.post('/students', async (req, res) => {
  try {
    const b = req.body;
    if (!b.fullName?.trim() || !b.email?.trim() || !b.rollNo?.trim() || !b.collegeName?.trim()) {
      return res.status(400).json({ error: 'Name, Email, Roll No, and College Name are required.' });
    }
    const cleanEmail = b.email.trim().toLowerCase();
    const rawPass = b.password?.trim() || b.rollNo.trim();
    const passwordHash = await bcrypt.hash(rawPass, 10);
    const db = getPool();

    const [ins] = await db.query(
      `INSERT INTO users (
        full_name, email, roll_no, college_name, phone, degree, branch, year_of_study,
        city, state, password_hash, role, approval_status, registration_source, requested_programs_json, approved_by, approved_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'student', ?, 'admin_manual', ?, ?, NOW())`,
      [
        b.fullName.trim(),
        cleanEmail,
        b.rollNo.trim().toUpperCase(),
        b.collegeName.trim(),
        b.phone?.trim() || '',
        b.degree?.trim() || 'B.Tech / B.E',
        b.branch?.trim() || 'CSE',
        b.yearOfStudy?.trim() || '3rd Year',
        b.city?.trim() || '',
        b.state?.trim() || '',
        passwordHash,
        b.approvalStatus || 'approved',
        JSON.stringify(b.programs || []),
        req.user.email
      ]
    );

    if ((b.approvalStatus || 'approved') === 'approved' && Array.isArray(b.programs)) {
      await grantStudentEnrollments(db, ins.insertId, b.programs);
    }

    res.status(201).json({ message: `Added student ${b.fullName.trim()}.`, id: ins.insertId });
  } catch (err) {
    res.status(500).json({ error: err.code === 'ER_DUP_ENTRY' ? 'Email already exists.' : 'Failed to create student.' });
  }
});

// PUT /api/admin/students/:id
router.put('/students/:id', async (req, res) => {
  try {
    const db = getPool();
    const [rows] = await db.query("SELECT * FROM users WHERE id = ? AND role = 'student'", [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ error: 'Student not found.' });
    const cur = rows[0];
    const b = req.body;

    let passwordHash = cur.password_hash;
    if (b.password && b.password.trim().length >= 6) {
      passwordHash = await bcrypt.hash(b.password.trim(), 10);
    }

    await db.query(
      `UPDATE users SET
        full_name = ?, roll_no = ?, college_name = ?, phone = ?, degree = ?, branch = ?,
        year_of_study = ?, city = ?, state = ?, approval_status = ?, password_hash = ?
       WHERE id = ?`,
      [
        b.fullName ?? cur.full_name,
        b.rollNo ?? cur.roll_no,
        b.collegeName ?? cur.college_name,
        b.phone ?? cur.phone,
        b.degree ?? cur.degree,
        b.branch ?? cur.branch,
        b.yearOfStudy ?? cur.year_of_study,
        b.city ?? cur.city,
        b.state ?? cur.state,
        b.approvalStatus ?? cur.approval_status,
        passwordHash,
        cur.id
      ]
    );

    if (Array.isArray(b.programs)) {
      await db.query("UPDATE enrollments SET status = 'revoked' WHERE user_id = ?", [cur.id]);
      await grantStudentEnrollments(db, cur.id, b.programs);
    }

    res.json({ message: 'Student updated successfully.' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update student.' });
  }
});

// PUT /api/admin/students/:id/access
router.put('/students/:id/access', async (req, res) => {
  try {
    const db = getPool();
    const programs = Array.isArray(req.body?.programs) ? req.body.programs : [];
    await db.query("UPDATE enrollments SET status = 'revoked' WHERE user_id = ?", [req.params.id]);
    await grantStudentEnrollments(db, req.params.id, programs);
    res.json({ message: 'Program access updated.' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update program access.' });
  }
});

// DELETE /api/admin/students/:id
router.delete('/students/:id', async (req, res) => {
  try {
    const db = getPool();
    await db.query("DELETE FROM users WHERE id = ? AND role = 'student'", [req.params.id]);
    res.json({ message: 'Student deleted.' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete student.' });
  }
});

// GET /api/admin/students/csv-template
router.get('/students/csv-template', (_req, res) => {
  const csv = [
    'name,email,roll_no,college,phone,degree,branch,year,city,programs,password',
    'Ananya Sharma,ananya.sharma@jntuh.ac.in,21JNTUH0501,JNTU College of Engineering Hyderabad,+91 9876543210,B.Tech,CSE,Final Year,Hyderabad,agentic-ai;gen-ai,Student@123',
    'Karthik Reddy,karthik.r@cbit.ac.in,21CBIT1102,CBIT Hyderabad,+91 9848011223,B.E,AI & ML,3rd Year,Hyderabad,agentic-ai,Student@123'
  ].join('\n');
  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', 'attachment; filename="brainovision_bulk_students_template.csv"');
  res.send(csv);
});

// POST /api/admin/students/bulk-csv — Import up to 500 students at once from CSV
router.post('/students/bulk-csv', upload.single('file'), async (req, res) => {
  try {
    const csvContent = req.file
      ? req.file.buffer.toString('utf8')
      : (req.body?.csvText || '');

    if (!csvContent.trim()) {
      return res.status(400).json({ error: 'Please upload a non-empty CSV file or paste CSV rows.' });
    }

    const records = parse(csvContent, {
      columns: true,
      skip_empty_lines: true,
      trim: true,
      bom: true
    });

    if (records.length === 0) {
      return res.status(400).json({ error: 'CSV contains no data rows.' });
    }
    if (records.length > 500) {
      return res.status(400).json({
        error: `CSV has ${records.length} rows. Maximum allowed per batch is 500 students.`
      });
    }

    const defaultProgramsRaw = req.body?.defaultPrograms
      ? (typeof req.body.defaultPrograms === 'string' ? JSON.parse(req.body.defaultPrograms) : req.body.defaultPrograms)
      : ['agentic-ai'];
    const defaultPassword = (req.body?.defaultPassword || 'Brainovision@123').trim();

    const db = getPool();
    const [validProgs] = await db.query('SELECT id FROM programs');
    const validSet = new Set(validProgs.map(p => p.id));

    let insertedCount = 0;
    let updatedCount = 0;
    const errors = [];

    for (let idx = 0; idx < records.length; idx += 1) {
      const raw = records[idx];
      const norm = {};
      for (const [k, v] of Object.entries(raw)) {
        norm[k.trim().toLowerCase().replace(/\s+/g, '_')] = v;
      }

      const fullName = (norm.name || norm.full_name || norm.student_name || '').trim();
      const email = (norm.email || norm.student_email || '').trim().toLowerCase();
      const rollNo = (norm.roll_no || norm.rollno || norm.roll_number || norm.roll || '').trim().toUpperCase();
      const collegeName = (norm.college || norm.college_name || norm.institute || 'Partner Engineering College').trim();
      const phone = (norm.phone || norm.mobile || '').trim();
      const degree = (norm.degree || 'B.Tech / B.E').trim();
      const branch = (norm.branch || norm.department || 'CSE').trim();
      const yearOfStudy = (norm.year || norm.year_of_study || 'Final Year').trim();
      const city = (norm.city || '').trim();
      const state = (norm.state || '').trim();
      const rowPass = (norm.password || defaultPassword || rollNo || 'Brainovision@123').trim();
      const progCell = (norm.programs || norm.program || norm.program_id || '').trim();

      const rowPrograms = progCell
        ? progCell.split(/[;|,]+/).map(s => s.trim()).filter(id => validSet.has(id))
        : defaultProgramsRaw.filter(id => validSet.has(id));

      if (!fullName || !email || !email.includes('@')) {
        errors.push({ row: idx + 2, email: email || '(missing)', reason: 'Missing valid Name or Email' });
        continue;
      }

      const passwordHash = await bcrypt.hash(rowPass, 8);
      const [existing] = await db.query('SELECT id FROM users WHERE email = ?', [email]);

      let studentId;
      if (existing.length > 0) {
        studentId = existing[0].id;
        await db.query(
          `UPDATE users
           SET full_name = ?, roll_no = COALESCE(NULLIF(?, ''), roll_no), college_name = ?,
               phone = COALESCE(NULLIF(?, ''), phone), degree = ?, branch = ?, year_of_study = ?,
               city = COALESCE(NULLIF(?, ''), city), approval_status = 'approved',
               registration_source = 'csv_bulk', approved_by = ?, approved_at = NOW(), password_hash = ?
           WHERE id = ?`,
          [
            fullName,
            rollNo,
            collegeName,
            phone,
            degree,
            branch,
            yearOfStudy,
            city,
            req.user.email,
            passwordHash,
            studentId
          ]
        );
        updatedCount += 1;
      } else {
        const [ins] = await db.query(
          `INSERT INTO users (
            full_name, email, roll_no, college_name, phone, degree, branch, year_of_study,
            city, state, password_hash, role, approval_status, registration_source,
            requested_programs_json, approved_by, approved_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'student', 'approved', 'csv_bulk', ?, ?, NOW())`,
          [
            fullName,
            email,
            rollNo || `BV-${1000 + idx}`,
            collegeName,
            phone,
            degree,
            branch,
            yearOfStudy,
            city,
            state,
            passwordHash,
            JSON.stringify(rowPrograms),
            req.user.email
          ]
        );
        studentId = ins.insertId;
        insertedCount += 1;
      }

      await grantStudentEnrollments(db, studentId, rowPrograms);
    }

    await db.query(
      `INSERT INTO csv_import_batches (filename, total_rows, inserted_count, updated_count, failed_count, imported_by)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [req.file?.originalname || 'pasted-batch.csv', records.length, insertedCount, updatedCount, errors.length, req.user.email]
    );

    res.json({
      message: `Processed ${records.length} rows: ${insertedCount} inserted, ${updatedCount} updated, ${errors.length} failed.`,
      summary: {
        totalRows: records.length,
        insertedCount,
        updatedCount,
        failedCount: errors.length,
        errors
      }
    });
  } catch (err) {
    console.error('[Bulk CSV Error]', err);
    res.status(500).json({ error: `CSV processing failed: ${err.message}` });
  }
});

// ================= QUIZZES CRUD =================
router.get('/quizzes', async (_req, res) => {
  try {
    const db = getPool();
    const [quizzes] = await db.query(
      `SELECT q.*, p.short_name AS program_name
       FROM quizzes q
       LEFT JOIN programs p ON q.program_id = p.id
       ORDER BY q.created_at DESC`
    );
    const [questions] = await db.query('SELECT * FROM quiz_questions ORDER BY sort_order ASC, id ASC');
    const [attempts] = await db.query('SELECT quiz_id, COUNT(*) AS attemptCount FROM quiz_attempts GROUP BY quiz_id');

    const qMap = {};
    for (const qq of questions) {
      if (!qMap[qq.quiz_id]) qMap[qq.quiz_id] = [];
      qMap[qq.quiz_id].push({
        id: qq.id,
        questionText: qq.question_text,
        options: safeJson(qq.options_json, []),
        correctIndex: qq.correct_index,
        explanation: qq.explanation || '',
        marks: qq.marks
      });
    }
    const aMap = Object.fromEntries(attempts.map(a => [a.quiz_id, a.attemptCount]));

    res.json({
      quizzes: quizzes.map(q => ({
        id: q.id,
        programId: q.program_id,
        programName: q.program_name || q.program_id,
        title: q.title,
        description: q.description || '',
        durationMinutes: q.duration_minutes,
        passingScore: q.passing_score,
        maxAttempts: q.max_attempts,
        isPublished: Boolean(q.is_published),
        questions: qMap[q.id] || [],
        attemptCount: aMap[q.id] || 0,
        createdAt: q.created_at
      }))
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load quizzes.' });
  }
});

router.post('/quizzes', async (req, res) => {
  try {
    const b = req.body;
    if (!b.programId || !b.title?.trim()) {
      return res.status(400).json({ error: 'Program and Quiz Title are required.' });
    }
    const questions = Array.isArray(b.questions) ? b.questions : [];
    if (questions.length === 0) {
      return res.status(400).json({ error: 'Add at least 1 question to the quiz.' });
    }

    const db = getPool();
    const [ins] = await db.query(
      `INSERT INTO quizzes (program_id, title, description, duration_minutes, passing_score, max_attempts, is_published, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        b.programId,
        b.title.trim(),
        b.description || '',
        Number(b.durationMinutes || 20),
        Number(b.passingScore || 60),
        Number(b.maxAttempts || 3),
        b.isPublished === false ? 0 : 1,
        req.user.email
      ]
    );

    for (let i = 0; i < questions.length; i += 1) {
      const q = questions[i];
      await db.query(
        `INSERT INTO quiz_questions (quiz_id, question_text, options_json, correct_index, explanation, marks, sort_order)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          ins.insertId,
          q.questionText.trim(),
          JSON.stringify(q.options || []),
          Number(q.correctIndex || 0),
          q.explanation || '',
          Number(q.marks || 1),
          i + 1
        ]
      );
    }

    res.status(201).json({ message: 'Quiz published successfully.', id: ins.insertId });
  } catch (err) {
    console.error('[Create Quiz Error]', err);
    res.status(500).json({ error: 'Failed to create quiz.' });
  }
});

router.put('/quizzes/:id', async (req, res) => {
  try {
    const b = req.body;
    const db = getPool();
    await db.query(
      `UPDATE quizzes SET program_id = ?, title = ?, description = ?, duration_minutes = ?, passing_score = ?, max_attempts = ?, is_published = ?
       WHERE id = ?`,
      [
        b.programId,
        b.title.trim(),
        b.description || '',
        Number(b.durationMinutes || 20),
        Number(b.passingScore || 60),
        Number(b.maxAttempts || 3),
        b.isPublished === false ? 0 : 1,
        req.params.id
      ]
    );

    if (Array.isArray(b.questions)) {
      await db.query('DELETE FROM quiz_questions WHERE quiz_id = ?', [req.params.id]);
      for (let i = 0; i < b.questions.length; i += 1) {
        const q = b.questions[i];
        await db.query(
          `INSERT INTO quiz_questions (quiz_id, question_text, options_json, correct_index, explanation, marks, sort_order)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
          [
            req.params.id,
            q.questionText.trim(),
            JSON.stringify(q.options || []),
            Number(q.correctIndex || 0),
            q.explanation || '',
            Number(q.marks || 1),
            i + 1
          ]
        );
      }
    }

    res.json({ message: 'Quiz updated.' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update quiz.' });
  }
});

router.delete('/quizzes/:id', async (req, res) => {
  try {
    const db = getPool();
    await db.query('DELETE FROM quizzes WHERE id = ?', [req.params.id]);
    res.json({ message: 'Quiz deleted.' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete quiz.' });
  }
});

// ================= ASSIGNMENTS & CODING CHALLENGES CRUD =================
router.get('/assignments', async (_req, res) => {
  try {
    const db = getPool();
    const [rows] = await db.query(
      `SELECT a.*, p.short_name AS program_name,
        (SELECT COUNT(*) FROM assignment_submissions s WHERE s.assignment_id = a.id) AS submissionCount
       FROM assignments a
       LEFT JOIN programs p ON a.program_id = p.id
       ORDER BY a.created_at DESC`
    );
    res.json({
      assignments: rows.map(a => ({
        id: a.id,
        programId: a.program_id,
        programName: a.program_name || a.program_id,
        title: a.title,
        assignmentType: a.assignment_type,
        language: a.language,
        difficulty: a.difficulty,
        description: a.description,
        starterCode: a.starter_code || '',
        evaluationCriteria: a.evaluation_criteria || '',
        maxMarks: a.max_marks,
        dueDate: a.due_date ? String(a.due_date).slice(0, 10) : '',
        isPublished: Boolean(a.is_published),
        submissionCount: a.submissionCount || 0,
        createdAt: a.created_at
      }))
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load assignments.' });
  }
});

router.post('/assignments', async (req, res) => {
  try {
    const b = req.body;
    if (!b.programId || !b.title?.trim() || !b.description?.trim()) {
      return res.status(400).json({ error: 'Program, Title, and Problem Statement are required.' });
    }
    const db = getPool();
    const [ins] = await db.query(
      `INSERT INTO assignments (
        program_id, title, assignment_type, language, difficulty, description,
        starter_code, evaluation_criteria, max_marks, due_date, is_published, created_by
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        b.programId,
        b.title.trim(),
        b.assignmentType || 'coding',
        b.language || 'Python',
        b.difficulty || 'Intermediate',
        b.description.trim(),
        b.starterCode || '',
        b.evaluationCriteria || '',
        Number(b.maxMarks || 100),
        b.dueDate || null,
        b.isPublished === false ? 0 : 1,
        req.user.email
      ]
    );
    res.status(201).json({ message: 'Assignment created.', id: ins.insertId });
  } catch (err) {
    res.status(500).json({ error: 'Failed to create assignment.' });
  }
});

router.put('/assignments/:id', async (req, res) => {
  try {
    const b = req.body;
    const db = getPool();
    await db.query(
      `UPDATE assignments SET
        program_id = ?, title = ?, assignment_type = ?, language = ?, difficulty = ?,
        description = ?, starter_code = ?, evaluation_criteria = ?, max_marks = ?,
        due_date = ?, is_published = ?
       WHERE id = ?`,
      [
        b.programId,
        b.title.trim(),
        b.assignmentType || 'coding',
        b.language || 'Python',
        b.difficulty || 'Intermediate',
        b.description.trim(),
        b.starterCode || '',
        b.evaluationCriteria || '',
        Number(b.maxMarks || 100),
        b.dueDate || null,
        b.isPublished === false ? 0 : 1,
        req.params.id
      ]
    );
    res.json({ message: 'Assignment updated.' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update assignment.' });
  }
});

router.delete('/assignments/:id', async (req, res) => {
  try {
    const db = getPool();
    await db.query('DELETE FROM assignments WHERE id = ?', [req.params.id]);
    res.json({ message: 'Assignment deleted.' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete assignment.' });
  }
});

// ================= STUDENT SUBMISSIONS GRADING =================
router.get('/submissions', async (_req, res) => {
  try {
    const db = getPool();
    const [rows] = await db.query(
      `SELECT s.*, u.full_name AS student_name, u.email AS student_email, u.roll_no, u.college_name,
              a.title AS assignment_title, a.max_marks, a.assignment_type, a.language, p.short_name AS program_name
       FROM assignment_submissions s
       JOIN users u ON s.user_id = u.id
       JOIN assignments a ON s.assignment_id = a.id
       LEFT JOIN programs p ON a.program_id = p.id
       ORDER BY s.submitted_at DESC`
    );
    res.json({ submissions: rows });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load submissions.' });
  }
});

router.put('/submissions/:id/grade', async (req, res) => {
  try {
    const { marksAwarded, status, feedback } = req.body;
    const db = getPool();
    await db.query(
      `UPDATE assignment_submissions
       SET marks_awarded = ?, status = ?, feedback = ?, graded_at = NOW()
       WHERE id = ?`,
      [
        marksAwarded !== undefined && marksAwarded !== '' ? Number(marksAwarded) : null,
        status || 'graded',
        feedback || '',
        req.params.id
      ]
    );
    res.json({ message: 'Submission graded.' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to grade submission.' });
  }
});

// ================= ADMIN SETTINGS (SMTP CONFIG FOR it@brainovision.in) =================
router.get('/settings', async (_req, res) => {
  try {
    const smtp = await getSmtpConfig();
    res.json({
      smtp: {
        host: smtp.host,
        port: smtp.port,
        secure: smtp.secure,
        user: smtp.user,
        hasPassword: Boolean(smtp.pass),
        from: smtp.from
      }
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load settings.' });
  }
});

router.put('/settings', async (req, res) => {
  try {
    const { host, port, secure, user, pass, from } = req.body;
    const db = getPool();
    const pairs = [
      ['smtp_host', host || 'smtp.gmail.com'],
      ['smtp_port', String(port || 587)],
      ['smtp_secure', String(Boolean(secure))],
      ['smtp_user', user || ''],
      ['smtp_from', from || 'Brainovision LMS <it@brainovision.in>']
    ];
    if (pass && pass.trim()) {
      pairs.push(['smtp_pass', pass.trim()]);
    }

    for (const [k, v] of pairs) {
      await db.query(
        'INSERT INTO app_settings (setting_key, setting_value) VALUES (?, ?) ON DUPLICATE KEY UPDATE setting_value = ?',
        [k, v, v]
      );
    }

    res.json({ message: 'SMTP email settings saved cleanly.' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to save SMTP settings.' });
  }
});

router.post('/settings/test-smtp', async (_req, res) => {
  try {
    const adminEmail = (process.env.ADMIN_EMAIL || 'it@brainovision.in').toLowerCase();
    const delivery = await sendAdminOtpEmail({ toEmail: adminEmail, otpCode: '999999', expiresMinutes: 5 });
    res.json(delivery);
  } catch (err) {
    res.status(500).json({ error: 'SMTP test failed.' });
  }
});

export default router;
