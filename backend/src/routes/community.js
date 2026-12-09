import express from 'express';
import { getPool } from '../config/db.js';
import { requireAuth } from '../middleware/auth.js';

const router = express.Router();
router.use(requireAuth);

// Ensure only approved students or admins can participate in community
router.use((req, res, next) => {
  if (req.user.role !== 'admin' && req.user.approvalStatus !== 'approved') {
    return res.status(403).json({ error: 'Account approval required to access student community.' });
  }
  next();
});

// GET /api/community/posts — List community threads + replies + likedByMe
router.get('/posts', async (req, res) => {
  try {
    const db = getPool();
    const { courseId = '', tag = '', q = '' } = req.query;

    const where = [];
    const params = [];
    if (courseId) {
      where.push('cp.course_id = ?');
      params.push(courseId);
    }
    if (tag) {
      where.push('cp.tag = ?');
      params.push(tag);
    }
    if (q.trim()) {
      where.push('(cp.title LIKE ? OR cp.content LIKE ? OR cp.author_name LIKE ?)');
      const like = `%${q.trim()}%`;
      params.push(like, like, like);
    }

    const whereSql = where.length > 0 ? `WHERE ${where.join(' AND ')}` : '';
    const [posts] = await db.query(
      `SELECT cp.*, p.short_name AS course_name
       FROM community_posts cp
       LEFT JOIN programs p ON cp.course_id = p.id
       ${whereSql}
       ORDER BY cp.is_pinned DESC, cp.created_at DESC
       LIMIT 100`,
      params
    );

    const postIds = posts.map((p) => p.id);
    let replies = [];
    let likedSet = new Set();

    if (postIds.length > 0) {
      const ph = postIds.map(() => '?').join(',');
      const [rRows] = await db.query(
        `SELECT * FROM community_replies WHERE post_id IN (${ph}) ORDER BY created_at ASC`,
        postIds
      );
      replies = rRows;

      const [lRows] = await db.query(
        `SELECT post_id FROM community_likes WHERE user_id = ? AND post_id IN (${ph})`,
        [req.user.id, ...postIds]
      );
      likedSet = new Set(lRows.map((l) => l.post_id));
    }

    res.json({
      posts: posts.map((post) => ({
        ...post,
        likedByMe: likedSet.has(post.id),
        replies: replies.filter((r) => r.post_id === post.id),
      })),
    });
  } catch (err) {
    console.error('[Community Posts Error]', err);
    res.status(500).json({ error: 'Failed to load community posts.' });
  }
});

// POST /api/community/posts — Create new discussion/doubt/project post
router.post('/posts', async (req, res) => {
  try {
    const title = (req.body?.title || '').trim();
    const content = (req.body?.content || '').trim();
    const courseId = (req.body?.courseId || 'general').trim();
    const tag = (req.body?.tag || 'Discussion').trim();

    if (!title || !content) {
      return res.status(400).json({ error: 'Title and message content are required.' });
    }

    const db = getPool();
    const [ins] = await db.query(
      `INSERT INTO community_posts (user_id, author_name, author_role, course_id, title, content, tag)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [req.user.id, req.user.fullName, req.user.role, courseId, title, content, tag]
    );
    res.status(201).json({ id: ins.insertId, message: 'Discussion posted to community.' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to create post.' });
  }
});

// POST /api/community/posts/:id/replies — Add reply to thread
router.post('/posts/:id/replies', async (req, res) => {
  try {
    const content = (req.body?.content || '').trim();
    if (!content) return res.status(400).json({ error: 'Reply content cannot be empty.' });

    const db = getPool();
    const [exists] = await db.query('SELECT id FROM community_posts WHERE id = ?', [req.params.id]);
    if (exists.length === 0) return res.status(404).json({ error: 'Discussion not found.' });

    const [ins] = await db.query(
      `INSERT INTO community_replies (post_id, user_id, author_name, author_role, content)
       VALUES (?, ?, ?, ?, ?)`,
      [req.params.id, req.user.id, req.user.fullName, req.user.role, content]
    );
    res.status(201).json({ id: ins.insertId, message: 'Reply posted.' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to post reply.' });
  }
});

// POST /api/community/posts/:id/like — Toggle like on post
router.post('/posts/:id/like', async (req, res) => {
  try {
    const db = getPool();
    const [existing] = await db.query(
      'SELECT 1 FROM community_likes WHERE post_id = ? AND user_id = ?',
      [req.params.id, req.user.id]
    );
    if (existing.length > 0) {
      await db.query('DELETE FROM community_likes WHERE post_id = ? AND user_id = ?', [req.params.id, req.user.id]);
      await db.query('UPDATE community_posts SET likes_count = GREATEST(likes_count - 1, 0) WHERE id = ?', [req.params.id]);
      return res.json({ liked: false });
    }
    await db.query('INSERT INTO community_likes (post_id, user_id) VALUES (?, ?)', [req.params.id, req.user.id]);
    await db.query('UPDATE community_posts SET likes_count = likes_count + 1 WHERE id = ?', [req.params.id]);
    res.json({ liked: true });
  } catch (err) {
    res.status(500).json({ error: 'Failed to toggle like.' });
  }
});

// PATCH /api/community/posts/:id/pin — Admin pin/unpin
router.patch('/posts/:id/pin', async (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Admin privileges required.' });
  try {
    const db = getPool();
    await db.query('UPDATE community_posts SET is_pinned = NOT is_pinned WHERE id = ?', [req.params.id]);
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: 'Failed to toggle pin.' });
  }
});

// DELETE /api/community/posts/:id — Author or admin delete
router.delete('/posts/:id', async (req, res) => {
  try {
    const db = getPool();
    const [[post]] = await db.query('SELECT user_id FROM community_posts WHERE id = ?', [req.params.id]);
    if (!post) return res.status(404).json({ error: 'Post not found.' });
    if (req.user.role !== 'admin' && post.user_id !== req.user.id) {
      return res.status(403).json({ error: 'You can only delete your own posts.' });
    }
    await db.query('DELETE FROM community_posts WHERE id = ?', [req.params.id]);
    res.json({ message: 'Post deleted.' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete post.' });
  }
});

export default router;
