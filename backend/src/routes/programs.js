import express from 'express';
import { getPool } from '../config/db.js';
import { requireAdmin, requireAuth } from '../middleware/auth.js';

const router = express.Router();

function parseJsonField(val, fallback = []) {
  if (!val) return fallback;
  if (typeof val !== 'string') return val;
  try {
    return JSON.parse(val);
  } catch {
    return fallback;
  }
}

export function formatProgram(p, modules = []) {
  return {
    id: p.id,
    title: p.title,
    shortName: p.short_name,
    tagline: p.tagline,
    category: p.category,
    badge: p.badge,
    isLocked: Boolean(p.is_locked),
    duration: p.duration,
    level: p.level,
    rating: Number(p.rating),
    reviewsCount: Number(p.reviews_count),
    studentsCount: p.students_count,
    icon: p.icon,
    image: p.image,
    programUrl: p.program_url,
    overview: p.overview,
    techStack: parseJsonField(p.tech_stack_json, []),
    careerRoles: parseJsonField(p.career_roles_json, []),
    projects: parseJsonField(p.projects_json, []),
    modules: modules.map(m => ({
      id: m.id,
      moduleNumber: m.module_number,
      title: m.title,
      objective: m.objective,
      practical: m.practical,
      url: m.lesson_url,
      topics: parseJsonField(m.topics_json, []),
      status: m.status,
      sortOrder: m.sort_order
    }))
  };
}

// Public: List all programs + modules from MySQL
router.get('/', async (_req, res) => {
  try {
    const db = getPool();
    const [programs] = await db.query('SELECT * FROM programs ORDER BY sort_order ASC, created_at ASC');
    const [modules] = await db.query('SELECT * FROM program_modules ORDER BY sort_order ASC, id ASC');

    const byProg = {};
    for (const m of modules) {
      if (!byProg[m.program_id]) byProg[m.program_id] = [];
      byProg[m.program_id].push(m);
    }

    res.json({
      programs: programs.map(p => formatProgram(p, byProg[p.id] || []))
    });
  } catch (err) {
    console.error('[Programs GET Error]', err);
    res.status(500).json({ error: 'Unable to load programs.' });
  }
});

// Public: Single program
router.get('/:id', async (req, res) => {
  try {
    const db = getPool();
    const [rows] = await db.query('SELECT * FROM programs WHERE id = ?', [req.params.id]);
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Program not found.' });
    }
    const [modules] = await db.query(
      'SELECT * FROM program_modules WHERE program_id = ? ORDER BY sort_order ASC, id ASC',
      [req.params.id]
    );
    res.json({ program: formatProgram(rows[0], modules) });
  } catch (err) {
    res.status(500).json({ error: 'Unable to load program.' });
  }
});

// Admin: Create program
router.post('/', requireAuth, requireAdmin, async (req, res) => {
  try {
    const b = req.body;
    const slug = (b.id || b.shortName || b.title || '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    if (!slug || !b.title || !b.shortName || !b.category) {
      return res.status(400).json({ error: 'Program ID/Slug, Title, Short Name, and Category are required.' });
    }

    const db = getPool();
    await db.query(
      `INSERT INTO programs (
        id, title, short_name, tagline, category, badge, is_locked, duration, level,
        rating, reviews_count, students_count, icon, image, program_url, overview,
        tech_stack_json, career_roles_json, projects_json, sort_order
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        slug,
        b.title.trim(),
        b.shortName.trim(),
        (b.tagline || '').trim(),
        b.category.trim(),
        b.badge || 'Open',
        b.isLocked ? 1 : 0,
        b.duration || '8 Weeks',
        b.level || 'Beginner to Advanced',
        Number(b.rating || 4.9),
        Number(b.reviewsCount || 0),
        b.studentsCount || 'New Cohort',
        b.icon || 'Bot',
        b.image || '/images/students/hero-students.jpg',
        b.programUrl || null,
        (b.overview || b.tagline || b.title).trim(),
        JSON.stringify(Array.isArray(b.techStack) ? b.techStack : []),
        JSON.stringify(Array.isArray(b.careerRoles) ? b.careerRoles : []),
        JSON.stringify(Array.isArray(b.projects) ? b.projects : []),
        Number(b.sortOrder || 99)
      ]
    );

    const [created] = await db.query('SELECT * FROM programs WHERE id = ?', [slug]);
    res.status(201).json({ program: formatProgram(created[0], []) });
  } catch (err) {
    console.error('[Create Program Error]', err);
    res.status(500).json({ error: err.code === 'ER_DUP_ENTRY' ? 'Program ID already exists.' : 'Failed to create program.' });
  }
});

// Admin: Update program
router.put('/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    const db = getPool();
    const [existing] = await db.query('SELECT * FROM programs WHERE id = ?', [req.params.id]);
    if (existing.length === 0) {
      return res.status(404).json({ error: 'Program not found.' });
    }
    const cur = existing[0];
    const b = req.body;

    await db.query(
      `UPDATE programs SET
        title = ?, short_name = ?, tagline = ?, category = ?, badge = ?, is_locked = ?,
        duration = ?, level = ?, rating = ?, students_count = ?, icon = ?, image = ?,
        program_url = ?, overview = ?, tech_stack_json = ?, career_roles_json = ?, projects_json = ?
       WHERE id = ?`,
      [
        b.title ?? cur.title,
        b.shortName ?? cur.short_name,
        b.tagline ?? cur.tagline,
        b.category ?? cur.category,
        b.badge ?? cur.badge,
        b.isLocked !== undefined ? (b.isLocked ? 1 : 0) : cur.is_locked,
        b.duration ?? cur.duration,
        b.level ?? cur.level,
        b.rating !== undefined ? Number(b.rating) : cur.rating,
        b.studentsCount ?? cur.students_count,
        b.icon ?? cur.icon,
        b.image ?? cur.image,
        b.programUrl !== undefined ? b.programUrl : cur.program_url,
        b.overview ?? cur.overview,
        b.techStack ? JSON.stringify(b.techStack) : cur.tech_stack_json,
        b.careerRoles ? JSON.stringify(b.careerRoles) : cur.career_roles_json,
        b.projects ? JSON.stringify(b.projects) : cur.projects_json,
        req.params.id
      ]
    );

    const [updated] = await db.query('SELECT * FROM programs WHERE id = ?', [req.params.id]);
    const [modules] = await db.query(
      'SELECT * FROM program_modules WHERE program_id = ? ORDER BY sort_order ASC, id ASC',
      [req.params.id]
    );
    res.json({ program: formatProgram(updated[0], modules) });
  } catch (err) {
    console.error('[Update Program Error]', err);
    res.status(500).json({ error: 'Failed to update program.' });
  }
});

// Admin: Delete program
router.delete('/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    const db = getPool();
    await db.query('DELETE FROM programs WHERE id = ?', [req.params.id]);
    res.json({ message: 'Program deleted successfully.' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete program.' });
  }
});

// Admin: Add module to program
router.post('/:id/modules', requireAuth, requireAdmin, async (req, res) => {
  try {
    const db = getPool();
    const b = req.body;
    if (!b.moduleNumber || !b.title) {
      return res.status(400).json({ error: 'Module number and title are required.' });
    }
    const [countRows] = await db.query(
      'SELECT COALESCE(MAX(sort_order), 0) AS maxOrder FROM program_modules WHERE program_id = ?',
      [req.params.id]
    );
    const [ins] = await db.query(
      `INSERT INTO program_modules (program_id, module_number, title, objective, practical, lesson_url, topics_json, status, sort_order)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        req.params.id,
        b.moduleNumber.trim(),
        b.title.trim(),
        b.objective || '',
        b.practical || '',
        b.url || null,
        JSON.stringify(Array.isArray(b.topics) ? b.topics : []),
        b.status || 'active',
        countRows[0].maxOrder + 1
      ]
    );
    const [rows] = await db.query('SELECT * FROM program_modules WHERE id = ?', [ins.insertId]);
    res.status(201).json({ module: rows[0] });
  } catch (err) {
    res.status(500).json({ error: 'Failed to add module.' });
  }
});

// Admin: Update module
router.put('/:id/modules/:moduleId', requireAuth, requireAdmin, async (req, res) => {
  try {
    const db = getPool();
    const [existing] = await db.query(
      'SELECT * FROM program_modules WHERE id = ? AND program_id = ?',
      [req.params.moduleId, req.params.id]
    );
    if (existing.length === 0) return res.status(404).json({ error: 'Module not found.' });
    const cur = existing[0];
    const b = req.body;

    await db.query(
      `UPDATE program_modules
       SET module_number = ?, title = ?, objective = ?, practical = ?, lesson_url = ?, topics_json = ?, status = ?
       WHERE id = ?`,
      [
        b.moduleNumber ?? cur.module_number,
        b.title ?? cur.title,
        b.objective ?? cur.objective,
        b.practical ?? cur.practical,
        b.url !== undefined ? b.url : cur.lesson_url,
        b.topics ? JSON.stringify(b.topics) : cur.topics_json,
        b.status ?? cur.status,
        req.params.moduleId
      ]
    );
    const [updated] = await db.query('SELECT * FROM program_modules WHERE id = ?', [req.params.moduleId]);
    res.json({ module: updated[0] });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update module.' });
  }
});

// Admin: Delete module
router.delete('/:id/modules/:moduleId', requireAuth, requireAdmin, async (req, res) => {
  try {
    const db = getPool();
    await db.query('DELETE FROM program_modules WHERE id = ? AND program_id = ?', [req.params.moduleId, req.params.id]);
    res.json({ message: 'Module deleted.' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete module.' });
  }
});

export default router;
