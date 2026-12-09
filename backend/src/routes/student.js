import express from 'express';
import { getPool } from '../config/db.js';
import { requireApprovedStudent, requireAuth } from '../middleware/auth.js';
import { formatProgram } from './programs.js';

const router = express.Router();

router.use(requireAuth, requireApprovedStudent);

function safeJson(val, fallback = []) {
  if (!val) return fallback;
  if (typeof val !== 'string') return val;
  try {
    return JSON.parse(val);
  } catch {
    return fallback;
  }
}

// GET /api/student/dashboard — Live approved programs, quizzes, assignments & progress
router.get('/dashboard', async (req, res) => {
  try {
    const db = getPool();
    const [enrollments] = await db.query(
      'SELECT * FROM enrollments WHERE user_id = ?',
      [req.user.id]
    );
    const activeEnrollments = enrollments.filter(
      (e) => e.status === 'active' || e.status === 'completed'
    );
    const enrolledIds = activeEnrollments.map(e => e.program_id);
    const enrollmentMap = Object.fromEntries(enrollments.map(e => [e.program_id, e]));

    const [allPrograms] = await db.query(
      'SELECT * FROM programs WHERE COALESCE(is_archived, 0) = 0 AND COALESCE(is_published, 1) = 1 ORDER BY sort_order ASC'
    );
    const [allModules] = await db.query('SELECT * FROM program_modules ORDER BY sort_order ASC, id ASC');
    const modByProg = {};
    for (const m of allModules) {
      if (!modByProg[m.program_id]) modByProg[m.program_id] = [];
      modByProg[m.program_id].push(m);
    }

    const myPrograms = allPrograms
      .filter(p => enrolledIds.includes(p.id))
      .map(p => {
        const enr = enrollmentMap[p.id];
        return {
          ...formatProgram(p, modByProg[p.id] || []),
          completedModuleIds: safeJson(enr.completed_modules_json, []),
          progressPct: enr.progress_pct
        };
      });

    // All courses in catalog: enrolled courses are unlocked, remaining courses are locked until Admin grants access
    const availablePrograms = allPrograms.map(p => {
      const enr = enrollmentMap[p.id];
      const isEnrolled = enrolledIds.includes(p.id);
      const formatted = formatProgram(p, modByProg[p.id] || []);
      return {
        ...formatted,
        programUrl: isEnrolled ? formatted.programUrl : null,
        isLocked: !isEnrolled,
        isEnrolled,
        progressPct: isEnrolled ? enr.progress_pct : 0,
        accessStatus: isEnrolled
          ? 'unlocked'
          : enr?.status === 'requested'
          ? 'requested'
          : enr?.status === 'revoked'
          ? 'revoked'
          : 'locked',
        requestedAt: enr?.granted_at || null,
        modulesCount: (formatted.modules || []).length,
        modules: isEnrolled
          ? formatted.modules
          : (formatted.modules || []).map(m => ({
              id: m.id,
              moduleNumber: m.moduleNumber,
              title: m.title,
              objective: m.objective,
              status: 'locked',
              url: null
            }))
      };
    });

    // Quizzes belonging to enrolled programs (or all if admin preview)
    let quizzes = [];
    if (enrolledIds.length > 0) {
      const placeholders = enrolledIds.map(() => '?').join(',');
      const [qRows] = await db.query(
        `SELECT q.*, p.short_name AS program_name,
                (SELECT COUNT(*) FROM quiz_questions qq WHERE qq.quiz_id = q.id) AS questionCount
         FROM quizzes q
         LEFT JOIN programs p ON q.program_id = p.id
         WHERE q.is_published = 1 AND q.program_id IN (${placeholders})
         ORDER BY q.created_at DESC`,
        enrolledIds
      );
      const [attempts] = await db.query(
        'SELECT * FROM quiz_attempts WHERE user_id = ? ORDER BY submitted_at DESC',
        [req.user.id]
      );
      const attMap = {};
      for (const a of attempts) {
        if (!attMap[a.quiz_id]) attMap[a.quiz_id] = [];
        attMap[a.quiz_id].push(a);
      }

      quizzes = qRows.map(q => ({
        id: q.id,
        programId: q.program_id,
        programName: q.program_name || q.program_id,
        title: q.title,
        description: q.description,
        durationMinutes: q.duration_minutes,
        passingScore: q.passing_score,
        maxAttempts: q.max_attempts,
        questionCount: q.questionCount,
        attempts: attMap[q.id] || []
      }));
    }

    // Assignments belonging to enrolled programs
    let assignments = [];
    if (enrolledIds.length > 0) {
      const placeholders = enrolledIds.map(() => '?').join(',');
      const [aRows] = await db.query(
        `SELECT a.*, p.short_name AS program_name
         FROM assignments a
         LEFT JOIN programs p ON a.program_id = p.id
         WHERE a.is_published = 1 AND a.program_id IN (${placeholders})
         ORDER BY a.created_at DESC`,
        enrolledIds
      );
      const [subs] = await db.query('SELECT * FROM assignment_submissions WHERE user_id = ?', [req.user.id]);
      const subMap = Object.fromEntries(subs.map(s => [s.assignment_id, s]));

      assignments = aRows.map(a => ({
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
        submission: subMap[a.id] || null
      }));
    }

    res.json({ myPrograms, availablePrograms, quizzes, assignments });
  } catch (err) {
    console.error('[Student Dashboard Error]', err);
    res.status(500).json({ error: 'Unable to load dashboard data.' });
  }
});

// POST /api/student/courses/:programId/request-access — Request Admin unlock for a locked course
router.post('/courses/:programId/request-access', async (req, res) => {
  try {
    const db = getPool();
    const { programId } = req.params;
    const [[prog]] = await db.query(
      'SELECT id, short_name, title FROM programs WHERE id = ? AND COALESCE(is_archived, 0) = 0',
      [programId]
    );
    if (!prog) return res.status(404).json({ error: 'Course not found.' });

    const [existing] = await db.query(
      'SELECT id, status FROM enrollments WHERE user_id = ? AND program_id = ?',
      [req.user.id, programId]
    );

    if (existing.length > 0 && ['active', 'completed'].includes(existing[0].status)) {
      return res.status(400).json({ error: 'You already have active access to this course.' });
    }
    if (existing.length > 0 && existing[0].status === 'requested') {
      return res.json({ message: `Access request for ${prog.short_name} is already pending Admin approval.`, accessStatus: 'requested' });
    }

    await db.query(
      `INSERT INTO enrollments (user_id, program_id, status, completed_modules_json, progress_pct)
       VALUES (?, ?, 'requested', '[]', 0)
       ON DUPLICATE KEY UPDATE status = 'requested', granted_at = NOW()`,
      [req.user.id, programId]
    );

    res.json({
      message: `Access requested for ${prog.short_name}. Only Admin can unlock this course for you.`,
      accessStatus: 'requested'
    });
  } catch (err) {
    console.error('[Course Access Request Error]', err);
    res.status(500).json({ error: 'Failed to submit course access request.' });
  }
});

// POST /api/student/progress — Toggle module completion in MySQL
router.post('/progress', async (req, res) => {
  try {
    const { programId, moduleId, completed } = req.body;
    const db = getPool();
    const [enrRows] = await db.query(
      'SELECT * FROM enrollments WHERE user_id = ? AND program_id = ?',
      [req.user.id, programId]
    );
    if (enrRows.length === 0) return res.status(403).json({ error: 'Not enrolled in this program.' });

    const [mods] = await db.query('SELECT id FROM program_modules WHERE program_id = ?', [programId]);
    let completedIds = safeJson(enrRows[0].completed_modules_json, []);
    if (completed && !completedIds.includes(moduleId)) {
      completedIds.push(moduleId);
    } else if (!completed) {
      completedIds = completedIds.filter(id => id !== moduleId);
    }

    const total = Math.max(mods.length, 1);
    const pct = Math.min(100, Math.round((completedIds.length / total) * 100));

    await db.query(
      'UPDATE enrollments SET completed_modules_json = ?, progress_pct = ? WHERE id = ?',
      [JSON.stringify(completedIds), pct, enrRows[0].id]
    );

    res.json({ completedModuleIds: completedIds, progressPct: pct });
  } catch (err) {
    res.status(500).json({ error: 'Failed to save progress.' });
  }
});

// GET /api/student/quizzes/:id — Fetch quiz questions for attempt
router.get('/quizzes/:id', async (req, res) => {
  try {
    const db = getPool();
    const [qRows] = await db.query('SELECT * FROM quizzes WHERE id = ? AND is_published = 1', [req.params.id]);
    if (qRows.length === 0) return res.status(404).json({ error: 'Quiz not found.' });

    const quiz = qRows[0];
    const [questions] = await db.query(
      'SELECT id, question_text, options_json, marks, sort_order FROM quiz_questions WHERE quiz_id = ? ORDER BY sort_order ASC, id ASC',
      [quiz.id]
    );

    res.json({
      quiz: {
        id: quiz.id,
        programId: quiz.program_id,
        title: quiz.title,
        description: quiz.description,
        durationMinutes: quiz.duration_minutes,
        passingScore: quiz.passing_score,
        maxAttempts: quiz.max_attempts,
        questions: questions.map(q => ({
          id: q.id,
          questionText: q.question_text,
          options: safeJson(q.options_json, []),
          marks: q.marks
        }))
      }
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load quiz.' });
  }
});

// POST /api/student/quizzes/:id/submit — Grade & persist attempt
router.post('/quizzes/:id/submit', async (req, res) => {
  try {
    const db = getPool();
    const [qRows] = await db.query('SELECT * FROM quizzes WHERE id = ? AND is_published = 1', [req.params.id]);
    if (qRows.length === 0) return res.status(404).json({ error: 'Quiz not found.' });
    const quiz = qRows[0];

    const [past] = await db.query(
      'SELECT COUNT(*) AS cnt FROM quiz_attempts WHERE quiz_id = ? AND user_id = ?',
      [quiz.id, req.user.id]
    );
    if (past[0].cnt >= quiz.max_attempts) {
      return res.status(400).json({ error: `Maximum ${quiz.max_attempts} attempts reached for this quiz.` });
    }

    const [questions] = await db.query(
      'SELECT * FROM quiz_questions WHERE quiz_id = ? ORDER BY sort_order ASC, id ASC',
      [quiz.id]
    );
    const answers = req.body?.answers || {};

    let scoreObtained = 0;
    let totalMarks = 0;
    const breakdown = questions.map(q => {
      totalMarks += q.marks;
      const chosen = answers[q.id] ?? answers[String(q.id)] ?? null;
      const isCorrect = Number(chosen) === q.correct_index;
      if (isCorrect) scoreObtained += q.marks;
      return {
        questionId: q.id,
        questionText: q.question_text,
        chosenIndex: chosen !== null ? Number(chosen) : null,
        correctIndex: q.correct_index,
        isCorrect,
        explanation: q.explanation || ''
      };
    });

    const percentage = totalMarks > 0 ? Math.round((scoreObtained / totalMarks) * 100) : 0;
    const passed = percentage >= quiz.passing_score ? 1 : 0;

    await db.query(
      `INSERT INTO quiz_attempts (quiz_id, user_id, answers_json, score_obtained, total_marks, percentage, passed)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [quiz.id, req.user.id, JSON.stringify(answers), scoreObtained, totalMarks, percentage, passed]
    );

    res.json({
      result: {
        scoreObtained,
        totalMarks,
        percentage,
        passed: Boolean(passed),
        passingScore: quiz.passing_score,
        breakdown
      }
    });
  } catch (err) {
    console.error('[Quiz Submit Error]', err);
    res.status(500).json({ error: 'Failed to submit quiz.' });
  }
});

// POST /api/student/assignments/:id/submit — Submit coding solution or repo URL
router.post('/assignments/:id/submit', async (req, res) => {
  try {
    const { submissionCode, repoUrl, notes } = req.body;
    if (!submissionCode?.trim() && !repoUrl?.trim()) {
      return res.status(400).json({ error: 'Provide either source code or a GitHub/project URL.' });
    }

    const db = getPool();
    await db.query(
      `INSERT INTO assignment_submissions (assignment_id, user_id, submission_code, repo_url, notes, status)
       VALUES (?, ?, ?, ?, ?, 'submitted')
       ON DUPLICATE KEY UPDATE
         submission_code = VALUES(submission_code),
         repo_url = VALUES(repo_url),
         notes = VALUES(notes),
         status = 'submitted',
         submitted_at = NOW()`,
      [req.params.id, req.user.id, submissionCode || '', repoUrl || '', notes || '']
    );

    res.json({ message: 'Assignment solution submitted for Admin review!' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to submit assignment.' });
  }
});

export default router;
