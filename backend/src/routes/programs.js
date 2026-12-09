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
    isArchived: Boolean(p.is_archived),
    isPublished: p.is_published === undefined ? true : Boolean(p.is_published),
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
router.get('/', async (req, res) => {
  try {
    const db = getPool();
    const includeAll = req.query.includeAll === '1' || req.query.includeAll === 'true';
    const whereClause = includeAll
      ? ''
      : 'WHERE COALESCE(is_archived, 0) = 0 AND COALESCE(is_published, 1) = 1';
    const [programs] = await db.query(`SELECT * FROM programs ${whereClause} ORDER BY sort_order ASC, created_at ASC`);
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
// Admin: Archive / Unarchive program safely (preserves student history)
router.patch('/:id/archive', requireAuth, requireAdmin, async (req, res) => {
  try {
    const db = getPool();
    const val = req.body?.isArchived ? 1 : 0;
    await db.query('UPDATE programs SET is_archived = ? WHERE id = ?', [val, req.params.id]);
    res.json({ message: val ? 'Program archived safely (student history kept).' : 'Program restored from archive.', isArchived: Boolean(val) });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update archive status.' });
  }
});

// Admin: Publish / Unpublish program
router.patch('/:id/publish', requireAuth, requireAdmin, async (req, res) => {
  try {
    const db = getPool();
    const val = req.body?.isPublished ? 1 : 0;
    await db.query('UPDATE programs SET is_published = ? WHERE id = ?', [val, req.params.id]);
    res.json({ message: val ? 'Program published to catalog.' : 'Program unpublished from public view.', isPublished: Boolean(val) });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update publish visibility.' });
  }
});

// Admin: Reorder modules cleanly
router.put('/:id/modules/reorder', requireAuth, requireAdmin, async (req, res) => {
  try {
    const orderedIds = Array.isArray(req.body?.moduleIds) ? req.body.moduleIds : [];
    const db = getPool();
    for (let i = 0; i < orderedIds.length; i += 1) {
      await db.query('UPDATE program_modules SET sort_order = ? WHERE id = ? AND program_id = ?', [i + 1, orderedIds[i], req.params.id]);
    }
    res.json({ message: 'Modules reordered.' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to reorder modules.' });
  }
});

// Admin: Delete program (blocks accidental deletion if active enrollments exist unless force=1)
router.delete('/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    const db = getPool();
    const [enr] = await db.query('SELECT COUNT(*) AS cnt FROM enrollments WHERE program_id = ?', [req.params.id]);
    if (enr[0].cnt > 0 && req.query.force !== '1') {
      return res.status(409).json({
        error: `This course has ${enr[0].cnt} student enrollments. Archive it instead to preserve student records, or pass force=1.`
      });
    }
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
