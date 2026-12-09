import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
import { SEED_PROGRAMS } from './seedData.js';

dotenv.config();

const DB_CONFIG = {
  host: process.env.DB_HOST || '127.0.0.1',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || 'MySQL@2026New',
  waitForConnections: true,
  connectionLimit: 15,
  queueLimit: 0,
  multipleStatements: false
};

const DB_NAME = process.env.DB_NAME || 'brainovision_lms';

let pool;

export function getPool() {
  if (!pool) {
    pool = mysql.createPool({
      ...DB_CONFIG,
      database: DB_NAME
    });
  }
  return pool;
}

export async function initDatabase() {
  const adminConn = await mysql.createConnection(DB_CONFIG);
  await adminConn.query(
    `CREATE DATABASE IF NOT EXISTS \`${DB_NAME}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
  );
  await adminConn.end();

  const db = getPool();

  await db.query(`
    CREATE TABLE IF NOT EXISTS users (
      id INT AUTO_INCREMENT PRIMARY KEY,
      full_name VARCHAR(150) NOT NULL,
      email VARCHAR(190) NOT NULL UNIQUE,
      roll_no VARCHAR(80) DEFAULT NULL,
      college_name VARCHAR(255) DEFAULT NULL,
      phone VARCHAR(40) DEFAULT NULL,
      degree VARCHAR(120) DEFAULT NULL,
      branch VARCHAR(120) DEFAULT NULL,
      year_of_study VARCHAR(60) DEFAULT NULL,
      city VARCHAR(100) DEFAULT NULL,
      state VARCHAR(100) DEFAULT NULL,
      github_url VARCHAR(255) DEFAULT NULL,
      linkedin_url VARCHAR(255) DEFAULT NULL,
      bio TEXT DEFAULT NULL,
      password_hash VARCHAR(255) DEFAULT NULL,
      role ENUM('student', 'admin') NOT NULL DEFAULT 'student',
      approval_status ENUM('pending', 'approved', 'rejected', 'suspended') NOT NULL DEFAULT 'pending',
      rejection_reason TEXT DEFAULT NULL,
      registration_source ENUM('self', 'csv_bulk', 'admin_manual') NOT NULL DEFAULT 'self',
      requested_programs_json JSON DEFAULT NULL,
      approved_by VARCHAR(190) DEFAULT NULL,
      approved_at DATETIME DEFAULT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      INDEX idx_users_status (approval_status),
      INDEX idx_users_role (role),
      INDEX idx_users_roll (roll_no),
      INDEX idx_users_college (college_name)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  await db.query(`
    CREATE TABLE IF NOT EXISTS admin_otps (
      id INT AUTO_INCREMENT PRIMARY KEY,
      email VARCHAR(190) NOT NULL,
      otp_hash VARCHAR(255) NOT NULL,
      otp_plain_preview VARCHAR(16) DEFAULT NULL,
      delivery_mode ENUM('smtp', 'dev_outbox') NOT NULL DEFAULT 'dev_outbox',
      delivery_info VARCHAR(255) DEFAULT NULL,
      attempts INT NOT NULL DEFAULT 0,
      is_used TINYINT(1) NOT NULL DEFAULT 0,
      expires_at DATETIME NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_admin_otps_email (email)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  await db.query(`
    CREATE TABLE IF NOT EXISTS programs (
      id VARCHAR(80) PRIMARY KEY,
      title VARCHAR(255) NOT NULL,
      short_name VARCHAR(120) NOT NULL,
      tagline TEXT NOT NULL,
      category VARCHAR(120) NOT NULL,
      badge VARCHAR(60) NOT NULL DEFAULT 'Open',
      is_locked TINYINT(1) NOT NULL DEFAULT 0,
      duration VARCHAR(80) NOT NULL DEFAULT '12 Weeks',
      level VARCHAR(80) NOT NULL DEFAULT 'Beginner to Advanced',
      rating DECIMAL(3,2) NOT NULL DEFAULT 4.90,
      reviews_count INT NOT NULL DEFAULT 0,
      students_count VARCHAR(80) NOT NULL DEFAULT 'Open Cohort',
      icon VARCHAR(60) NOT NULL DEFAULT 'Bot',
      image VARCHAR(500) NOT NULL,
      program_url VARCHAR(255) DEFAULT NULL,
      overview TEXT NOT NULL,
      tech_stack_json JSON NOT NULL,
      career_roles_json JSON NOT NULL,
      projects_json JSON NOT NULL,
      sort_order INT NOT NULL DEFAULT 0,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  await db.query(`
    CREATE TABLE IF NOT EXISTS program_modules (
      id INT AUTO_INCREMENT PRIMARY KEY,
      program_id VARCHAR(80) NOT NULL,
      module_number VARCHAR(60) NOT NULL,
      title VARCHAR(255) NOT NULL,
      objective TEXT DEFAULT NULL,
      practical TEXT DEFAULT NULL,
      lesson_url VARCHAR(255) DEFAULT NULL,
      topics_json JSON DEFAULT NULL,
      status ENUM('active', 'locked', 'upcoming') NOT NULL DEFAULT 'active',
      sort_order INT NOT NULL DEFAULT 0,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (program_id) REFERENCES programs(id) ON DELETE CASCADE,
      INDEX idx_pm_program (program_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  await db.query(`
    CREATE TABLE IF NOT EXISTS enrollments (
      id INT AUTO_INCREMENT PRIMARY KEY,
      user_id INT NOT NULL,
      program_id VARCHAR(80) NOT NULL,
      status ENUM('requested', 'active', 'revoked', 'completed') NOT NULL DEFAULT 'active',
      completed_modules_json JSON DEFAULT NULL,
      progress_pct INT NOT NULL DEFAULT 0,
      granted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      UNIQUE KEY uniq_user_program (user_id, program_id),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (program_id) REFERENCES programs(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  await db.query(`
    CREATE TABLE IF NOT EXISTS quizzes (
      id INT AUTO_INCREMENT PRIMARY KEY,
      program_id VARCHAR(80) NOT NULL,
      title VARCHAR(255) NOT NULL,
      description TEXT DEFAULT NULL,
      duration_minutes INT NOT NULL DEFAULT 20,
      passing_score INT NOT NULL DEFAULT 60,
      max_attempts INT NOT NULL DEFAULT 3,
      is_published TINYINT(1) NOT NULL DEFAULT 1,
      created_by VARCHAR(190) DEFAULT 'it@brainovision.in',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      FOREIGN KEY (program_id) REFERENCES programs(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  await db.query(`
    CREATE TABLE IF NOT EXISTS quiz_questions (
      id INT AUTO_INCREMENT PRIMARY KEY,
      quiz_id INT NOT NULL,
      question_text TEXT NOT NULL,
      options_json JSON NOT NULL,
      correct_index INT NOT NULL DEFAULT 0,
      explanation TEXT DEFAULT NULL,
      marks INT NOT NULL DEFAULT 1,
      sort_order INT NOT NULL DEFAULT 0,
      FOREIGN KEY (quiz_id) REFERENCES quizzes(id) ON DELETE CASCADE,
      INDEX idx_qq_quiz (quiz_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  await db.query(`
    CREATE TABLE IF NOT EXISTS quiz_attempts (
      id INT AUTO_INCREMENT PRIMARY KEY,
      quiz_id INT NOT NULL,
      user_id INT NOT NULL,
      answers_json JSON NOT NULL,
      score_obtained INT NOT NULL DEFAULT 0,
      total_marks INT NOT NULL DEFAULT 0,
      percentage INT NOT NULL DEFAULT 0,
      passed TINYINT(1) NOT NULL DEFAULT 0,
      submitted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (quiz_id) REFERENCES quizzes(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  await db.query(`
    CREATE TABLE IF NOT EXISTS assignments (
      id INT AUTO_INCREMENT PRIMARY KEY,
      program_id VARCHAR(80) NOT NULL,
      title VARCHAR(255) NOT NULL,
      assignment_type ENUM('coding', 'project', 'theory') NOT NULL DEFAULT 'coding',
      language VARCHAR(60) DEFAULT 'Python',
      difficulty ENUM('Beginner', 'Intermediate', 'Advanced') NOT NULL DEFAULT 'Intermediate',
      description TEXT NOT NULL,
      starter_code TEXT DEFAULT NULL,
      evaluation_criteria TEXT DEFAULT NULL,
      max_marks INT NOT NULL DEFAULT 100,
      due_date DATE DEFAULT NULL,
      is_published TINYINT(1) NOT NULL DEFAULT 1,
      created_by VARCHAR(190) DEFAULT 'it@brainovision.in',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      FOREIGN KEY (program_id) REFERENCES programs(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  await db.query(`
    CREATE TABLE IF NOT EXISTS assignment_submissions (
      id INT AUTO_INCREMENT PRIMARY KEY,
      assignment_id INT NOT NULL,
      user_id INT NOT NULL,
      submission_code TEXT DEFAULT NULL,
      repo_url VARCHAR(500) DEFAULT NULL,
      notes TEXT DEFAULT NULL,
      status ENUM('submitted', 'under_review', 'graded', 'resubmit') NOT NULL DEFAULT 'submitted',
      marks_awarded INT DEFAULT NULL,
      feedback TEXT DEFAULT NULL,
      submitted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      graded_at DATETIME DEFAULT NULL,
      UNIQUE KEY uniq_assign_user (assignment_id, user_id),
      FOREIGN KEY (assignment_id) REFERENCES assignments(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  await db.query(`
    CREATE TABLE IF NOT EXISTS csv_import_batches (
      id INT AUTO_INCREMENT PRIMARY KEY,
      filename VARCHAR(255) NOT NULL,
      total_rows INT NOT NULL DEFAULT 0,
      inserted_count INT NOT NULL DEFAULT 0,
      updated_count INT NOT NULL DEFAULT 0,
      failed_count INT NOT NULL DEFAULT 0,
      imported_by VARCHAR(190) NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  await db.query(`
    CREATE TABLE IF NOT EXISTS app_settings (
      setting_key VARCHAR(120) PRIMARY KEY,
      setting_value TEXT DEFAULT NULL,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  // V2.0 safe non-breaking column upgrades on programs
  const [archCol] = await db.query(
    `SELECT COUNT(*) AS cnt FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'programs' AND COLUMN_NAME = 'is_archived'`,
    [DB_NAME]
  );
  if (archCol[0].cnt === 0) {
    await db.query('ALTER TABLE programs ADD COLUMN is_archived TINYINT(1) NOT NULL DEFAULT 0');
  }
  const [pubCol] = await db.query(
    `SELECT COUNT(*) AS cnt FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'programs' AND COLUMN_NAME = 'is_published'`,
    [DB_NAME]
  );
  if (pubCol[0].cnt === 0) {
    await db.query('ALTER TABLE programs ADD COLUMN is_published TINYINT(1) NOT NULL DEFAULT 1');
  }

  // =========================================================
  // LMS V2.0 TABLES (Internships, Batches, Zoom, Recordings)
  // =========================================================
  await db.query(`
    CREATE TABLE IF NOT EXISTS internships (
      id INT AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(255) NOT NULL,
      slug VARCHAR(150) NOT NULL UNIQUE,
      domain VARCHAR(120) NOT NULL,
      start_date DATE DEFAULT NULL,
      end_date DATE DEFAULT NULL,
      duration_label VARCHAR(80) DEFAULT '6 Weeks',
      training_mode ENUM('Online', 'Offline', 'Hybrid') NOT NULL DEFAULT 'Online',
      course_id VARCHAR(80) DEFAULT NULL,
      description TEXT DEFAULT NULL,
      status ENUM('draft', 'active', 'completed', 'archived') NOT NULL DEFAULT 'active',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      FOREIGN KEY (course_id) REFERENCES programs(id) ON DELETE SET NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  await db.query(`
    CREATE TABLE IF NOT EXISTS internship_batches (
      id INT AUTO_INCREMENT PRIMARY KEY,
      internship_id INT NOT NULL,
      batch_code VARCHAR(80) NOT NULL UNIQUE,
      name VARCHAR(150) NOT NULL,
      capacity INT NOT NULL DEFAULT 120,
      timing_label VARCHAR(120) DEFAULT '09:00 AM - 10:30 AM IST',
      college_name VARCHAR(255) DEFAULT NULL,
      department VARCHAR(120) DEFAULT NULL,
      status ENUM('upcoming', 'active', 'completed', 'archived') NOT NULL DEFAULT 'active',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      FOREIGN KEY (internship_id) REFERENCES internships(id) ON DELETE CASCADE,
      INDEX idx_ib_internship (internship_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  await db.query(`
    CREATE TABLE IF NOT EXISTS batch_students (
      id INT AUTO_INCREMENT PRIMARY KEY,
      batch_id INT NOT NULL,
      user_id INT NOT NULL,
      status ENUM('active', 'transferred', 'removed') NOT NULL DEFAULT 'active',
      joined_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      UNIQUE KEY uniq_batch_user (batch_id, user_id),
      FOREIGN KEY (batch_id) REFERENCES internship_batches(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  await db.query(`
    CREATE TABLE IF NOT EXISTS batch_courses (
      id INT AUTO_INCREMENT PRIMARY KEY,
      batch_id INT NOT NULL,
      program_id VARCHAR(80) NOT NULL,
      assigned_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      UNIQUE KEY uniq_batch_prog (batch_id, program_id),
      FOREIGN KEY (batch_id) REFERENCES internship_batches(id) ON DELETE CASCADE,
      FOREIGN KEY (program_id) REFERENCES programs(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  await db.query(`
    CREATE TABLE IF NOT EXISTS live_classes (
      id INT AUTO_INCREMENT PRIMARY KEY,
      internship_id INT NOT NULL,
      batch_id INT NOT NULL,
      session_title VARCHAR(255) NOT NULL,
      session_date DATE NOT NULL,
      start_time_ist VARCHAR(32) NOT NULL DEFAULT '09:00',
      duration_minutes INT NOT NULL DEFAULT 90,
      zoom_meeting_id VARCHAR(120) DEFAULT NULL,
      zoom_start_url TEXT DEFAULT NULL,
      zoom_join_url TEXT DEFAULT NULL,
      meeting_mode ENUM('zoom_api', 'example') NOT NULL DEFAULT 'example',
      auto_record TINYINT(1) NOT NULL DEFAULT 1,
      reminder_minutes INT NOT NULL DEFAULT 30,
      status ENUM('scheduled', 'live', 'completed', 'cancelled') NOT NULL DEFAULT 'scheduled',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      FOREIGN KEY (internship_id) REFERENCES internships(id) ON DELETE CASCADE,
      FOREIGN KEY (batch_id) REFERENCES internship_batches(id) ON DELETE CASCADE,
      INDEX idx_lc_batch (batch_id),
      INDEX idx_lc_date (session_date)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  await db.query(`
    CREATE TABLE IF NOT EXISTS class_recordings (
      id INT AUTO_INCREMENT PRIMARY KEY,
      live_class_id INT DEFAULT NULL,
      internship_id INT NOT NULL,
      batch_id INT NOT NULL,
      title VARCHAR(255) NOT NULL,
      recording_url TEXT NOT NULL,
      storage_provider ENUM('zoom_cloud', 'manual_url', 's3') NOT NULL DEFAULT 'zoom_cloud',
      duration_label VARCHAR(40) DEFAULT '1 hr 30 min',
      recorded_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      is_published TINYINT(1) NOT NULL DEFAULT 1,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (live_class_id) REFERENCES live_classes(id) ON DELETE SET NULL,
      FOREIGN KEY (internship_id) REFERENCES internships(id) ON DELETE CASCADE,
      FOREIGN KEY (batch_id) REFERENCES internship_batches(id) ON DELETE CASCADE,
      INDEX idx_cr_batch (batch_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  await db.query(`
    CREATE TABLE IF NOT EXISTS recording_progress (
      id INT AUTO_INCREMENT PRIMARY KEY,
      recording_id INT NOT NULL,
      user_id INT NOT NULL,
      watched_seconds INT NOT NULL DEFAULT 0,
      completed TINYINT(1) NOT NULL DEFAULT 0,
      last_watched_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      UNIQUE KEY uniq_rec_user (recording_id, user_id),
      FOREIGN KEY (recording_id) REFERENCES class_recordings(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  await db.query(`
    CREATE TABLE IF NOT EXISTS class_attendance (
      id INT AUTO_INCREMENT PRIMARY KEY,
      live_class_id INT NOT NULL,
      user_id INT NOT NULL,
      joined_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      duration_minutes INT NOT NULL DEFAULT 0,
      status ENUM('present', 'absent', 'excused') NOT NULL DEFAULT 'present',
      UNIQUE KEY uniq_att_lc_user (live_class_id, user_id),
      FOREIGN KEY (live_class_id) REFERENCES live_classes(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  await db.query(`
    CREATE TABLE IF NOT EXISTS email_logs (
      id INT AUTO_INCREMENT PRIMARY KEY,
      recipient_email VARCHAR(190) NOT NULL,
      recipient_name VARCHAR(150) DEFAULT NULL,
      subject VARCHAR(255) NOT NULL,
      body_html MEDIUMTEXT DEFAULT NULL,
      category VARCHAR(60) NOT NULL DEFAULT 'general',
      related_id VARCHAR(80) DEFAULT NULL,
      status ENUM('queued', 'sent', 'failed') NOT NULL DEFAULT 'queued',
      attempts INT NOT NULL DEFAULT 0,
      error_message TEXT DEFAULT NULL,
      sent_at DATETIME DEFAULT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_el_status (status),
      INDEX idx_el_category (category)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  await db.query(`
    CREATE TABLE IF NOT EXISTS notifications (
      id INT AUTO_INCREMENT PRIMARY KEY,
      user_id INT NOT NULL,
      title VARCHAR(255) NOT NULL,
      message TEXT NOT NULL,
      type VARCHAR(60) NOT NULL DEFAULT 'system',
      action_url VARCHAR(255) DEFAULT NULL,
      is_read TINYINT(1) NOT NULL DEFAULT 0,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      INDEX idx_notif_user (user_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  await db.query(`
    CREATE TABLE IF NOT EXISTS webhook_events (
      id INT AUTO_INCREMENT PRIMARY KEY,
      event_id VARCHAR(160) NOT NULL UNIQUE,
      event_type VARCHAR(120) NOT NULL,
      payload_json JSON DEFAULT NULL,
      status ENUM('received', 'processed', 'ignored', 'failed') NOT NULL DEFAULT 'received',
      processed_at DATETIME DEFAULT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  await db.query(`
    CREATE TABLE IF NOT EXISTS audit_logs (
      id INT AUTO_INCREMENT PRIMARY KEY,
      actor_email VARCHAR(190) NOT NULL,
      action VARCHAR(120) NOT NULL,
      entity_type VARCHAR(80) NOT NULL,
      entity_id VARCHAR(80) DEFAULT NULL,
      details_json JSON DEFAULT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_audit_entity (entity_type, entity_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  await db.query(`
    CREATE TABLE IF NOT EXISTS community_posts (
      id INT AUTO_INCREMENT PRIMARY KEY,
      user_id INT DEFAULT NULL,
      author_name VARCHAR(150) NOT NULL,
      author_role ENUM('student', 'admin') NOT NULL DEFAULT 'student',
      course_id VARCHAR(80) DEFAULT 'general',
      title VARCHAR(255) NOT NULL,
      content TEXT NOT NULL,
      tag VARCHAR(60) NOT NULL DEFAULT 'Discussion',
      likes_count INT NOT NULL DEFAULT 0,
      is_pinned TINYINT(1) NOT NULL DEFAULT 0,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
      INDEX idx_comm_course (course_id),
      INDEX idx_comm_created (created_at)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  await db.query(`
    CREATE TABLE IF NOT EXISTS community_replies (
      id INT AUTO_INCREMENT PRIMARY KEY,
      post_id INT NOT NULL,
      user_id INT DEFAULT NULL,
      author_name VARCHAR(150) NOT NULL,
      author_role ENUM('student', 'admin') NOT NULL DEFAULT 'student',
      content TEXT NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (post_id) REFERENCES community_posts(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
      INDEX idx_cr_post (post_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  await db.query(`
    CREATE TABLE IF NOT EXISTS community_likes (
      post_id INT NOT NULL,
      user_id INT NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (post_id, user_id),
      FOREIGN KEY (post_id) REFERENCES community_posts(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  await seedInitialAdminAndPrograms(db);
  await seedInitialInternshipsV2(db);
  await seedInitialCommunity(db);
  return db;
}

async function seedInitialAdminAndPrograms(db) {
  const adminEmail = (process.env.ADMIN_EMAIL || 'it@brainovision.in').toLowerCase();
  const [adminRows] = await db.query('SELECT id FROM users WHERE email = ?', [adminEmail]);
  if (adminRows.length === 0) {
    await db.query(
      `INSERT INTO users (full_name, email, roll_no, college_name, role, approval_status, registration_source, approved_by, approved_at)
       VALUES (?, ?, ?, ?, 'admin', 'approved', 'admin_manual', ?, NOW())`,
      ['Brainovision IT Admin', adminEmail, 'BOV-ADMIN-01', 'Brainovision Solutions India Pvt. Ltd.', adminEmail]
    );
  }

  const [progCountRows] = await db.query('SELECT COUNT(*) AS cnt FROM programs');
  if (progCountRows[0].cnt === 0) {
    for (let i = 0; i < SEED_PROGRAMS.length; i += 1) {
      const p = SEED_PROGRAMS[i];
      await db.query(
        `INSERT INTO programs (
          id, title, short_name, tagline, category, badge, is_locked, duration, level,
          rating, reviews_count, students_count, icon, image, program_url, overview,
          tech_stack_json, career_roles_json, projects_json, sort_order
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          p.id,
          p.title,
          p.shortName,
          p.tagline,
          p.category,
          p.badge || 'Open',
          p.isLocked ? 1 : 0,
          p.duration,
          p.level,
          p.rating,
          p.reviewsCount || 0,
          p.studentsCount || 'Active Cohort',
          p.icon || 'Bot',
          p.image,
          p.programUrl || null,
          p.overview,
          JSON.stringify(p.techStack || []),
          JSON.stringify(p.careerRoles || []),
          JSON.stringify(p.projects || []),
          i + 1
        ]
      );

      for (let m = 0; m < (p.modules || []).length; m += 1) {
        const mod = p.modules[m];
        await db.query(
          `INSERT INTO program_modules (program_id, module_number, title, objective, practical, lesson_url, topics_json, status, sort_order)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            p.id,
            mod.moduleNumber,
            mod.title,
            mod.objective || '',
            mod.practical || '',
            mod.url || null,
            JSON.stringify(mod.topics || []),
            mod.status || 'active',
            m + 1
          ]
        );
      }
    }
  } else {
    await syncCatalogPrograms(db);
  }
}

async function syncCatalogPrograms(db) {
  const managedIds = ['agentic-ai', 'gen-ai', 'python-ai-ml-dl', 'python-ds', 'mern-stack', 'java-fullstack'];
  for (let sortIdx = 0; sortIdx < SEED_PROGRAMS.length; sortIdx += 1) {
    const prog = SEED_PROGRAMS[sortIdx];
    if (!managedIds.includes(prog.id)) continue;

    const [existingMods] = await db.query(
      'SELECT COUNT(*) AS cnt FROM program_modules WHERE program_id = ?',
      [prog.id]
    );
    const targetCount = (prog.modules || []).length;
    const [progRows] = await db.query(
      'SELECT title, duration, tagline, program_url FROM programs WHERE id = ?',
      [prog.id]
    );
    const [staleUrls] = await db.query(
      "SELECT COUNT(*) AS cnt FROM program_modules WHERE program_id = ? AND lesson_url LIKE '%/agentic-ai/day-%'",
      [prog.id]
    );
    const [missingUrls] = await db.query(
      'SELECT COUNT(*) AS cnt FROM program_modules WHERE program_id = ? AND (lesson_url IS NULL OR lesson_url = "")',
      [prog.id]
    );

    const needsUpdate =
      progRows.length === 0 ||
      existingMods[0].cnt !== targetCount ||
      staleUrls[0].cnt > 0 ||
      missingUrls[0].cnt > 0 ||
      progRows[0].title !== prog.title ||
      progRows[0].duration !== prog.duration ||
      progRows[0].tagline !== prog.tagline ||
      progRows[0].program_url !== (prog.programUrl || null);

    if (!needsUpdate) continue;

    await db.query(
      `INSERT INTO programs (
        id, title, short_name, tagline, category, badge, is_locked, duration, level,
        rating, reviews_count, students_count, icon, image, program_url, overview,
        tech_stack_json, career_roles_json, projects_json, sort_order
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON DUPLICATE KEY UPDATE
        title = VALUES(title),
        short_name = VALUES(short_name),
        tagline = VALUES(tagline),
        category = VALUES(category),
        badge = VALUES(badge),
        is_locked = VALUES(is_locked),
        duration = VALUES(duration),
        level = VALUES(level),
        program_url = VALUES(program_url),
        overview = VALUES(overview),
        tech_stack_json = VALUES(tech_stack_json),
        career_roles_json = VALUES(career_roles_json),
        projects_json = VALUES(projects_json),
        sort_order = VALUES(sort_order)`,
      [
        prog.id,
        prog.title,
        prog.shortName,
        prog.tagline,
        prog.category,
        prog.badge || 'Open for Admission',
        prog.isLocked ? 1 : 0,
        prog.duration,
        prog.level,
        prog.rating,
        prog.reviewsCount || 0,
        prog.studentsCount || 'Active Cohort',
        prog.icon || 'Bot',
        prog.image,
        prog.programUrl || null,
        prog.overview,
        JSON.stringify(prog.techStack || []),
        JSON.stringify(prog.careerRoles || []),
        JSON.stringify(prog.projects || []),
        sortIdx + 1
      ]
    );

    await db.query('DELETE FROM program_modules WHERE program_id = ?', [prog.id]);
    for (let m = 0; m < targetCount; m += 1) {
      const mod = prog.modules[m];
      await db.query(
        `INSERT INTO program_modules (program_id, module_number, title, objective, practical, lesson_url, topics_json, status, sort_order)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          prog.id,
          mod.moduleNumber,
          mod.title,
          mod.objective || '',
          mod.practical || '',
          mod.url || null,
          JSON.stringify(mod.topics || []),
          mod.status || 'active',
          m + 1
        ]
      );
    }
  }
}

async function seedInitialInternshipsV2(db) {
  const [cntRows] = await db.query('SELECT COUNT(*) AS cnt FROM internships');
  if (cntRows[0].cnt > 0) return;

  const [agenticExists] = await db.query("SELECT id FROM programs WHERE id = 'agentic-ai' LIMIT 1");
  const linkedCourse = agenticExists.length ? 'agentic-ai' : null;

  const [resInt] = await db.query(
    `INSERT INTO internships (name, slug, domain, start_date, end_date, duration_label, training_mode, course_id, description, status)
     VALUES (?, ?, ?, DATE_ADD(CURDATE(), INTERVAL -10 DAY), DATE_ADD(CURDATE(), INTERVAL 35 DAY), ?, 'Online', ?, ?, 'active')`,
    [
      'Agentic AI Summer Internship',
      'agentic-ai-summer-internship',
      'Agentic AI',
      '45 Days',
      linkedCourse,
      'Industry-oriented internship featuring daily Zoom live sessions, batch-wise mentorship, hands-on RAG/Agentic projects, and practical assessments.'
    ]
  );
  const internshipId = resInt.insertId;

  const [b1] = await db.query(
    `INSERT INTO internship_batches (internship_id, batch_code, name, capacity, timing_label, college_name, department, status)
     VALUES (?, 'BOV-AI-2026-A', 'Batch A', 120, '09:00 AM - 10:30 AM IST', 'All Partner Colleges', 'CSE / AI & ML', 'active')`,
    [internshipId]
  );
  const [b2] = await db.query(
    `INSERT INTO internship_batches (internship_id, batch_code, name, capacity, timing_label, college_name, department, status)
     VALUES (?, 'BOV-AI-2026-B', 'Batch B', 150, '11:00 AM - 12:30 PM IST', 'All Partner Colleges', 'ECE / IT', 'active')`,
    [internshipId]
  );

  if (linkedCourse) {
    await db.query('INSERT IGNORE INTO batch_courses (batch_id, program_id) VALUES (?, ?), (?, ?)', [
      b1.insertId,
      linkedCourse,
      b2.insertId,
      linkedCourse
    ]);
  }

  // Sample upcoming & completed classes in example mode
  await db.query(
    `INSERT INTO live_classes (internship_id, batch_id, session_title, session_date, start_time_ist, duration_minutes, zoom_meeting_id, zoom_start_url, zoom_join_url, meeting_mode, auto_record, status)
     VALUES (?, ?, 'Agent Memory & Context Engineering', DATE_ADD(CURDATE(), INTERVAL 2 DAY), '09:00', 90, '88492014511', 'https://zoom.us/s/88492014511?zak=example-host-token', 'https://zoom.us/j/88492014511', 'example', 1, 'scheduled')`,
    [internshipId, b1.insertId]
  );
  const [compLc] = await db.query(
    `INSERT INTO live_classes (internship_id, batch_id, session_title, session_date, start_time_ist, duration_minutes, zoom_meeting_id, zoom_start_url, zoom_join_url, meeting_mode, auto_record, status)
     VALUES (?, ?, 'Day 01 - Introduction to Agentic AI', DATE_ADD(CURDATE(), INTERVAL -2 DAY), '09:00', 90, '88492014501', 'https://zoom.us/s/88492014501?zak=example-host-token', 'https://zoom.us/j/88492014501', 'example', 1, 'completed')`,
    [internshipId, b1.insertId]
  );
  await db.query(
    `INSERT INTO class_recordings (live_class_id, internship_id, batch_id, title, recording_url, storage_provider, duration_label, is_published)
     VALUES (?, ?, ?, 'Day 01 — Introduction to Agentic AI (Batch A)', 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4', 'zoom_cloud', '1 hr 24 min', 1)`,
    [compLc.insertId, internshipId, b1.insertId]
  );
}

async function seedInitialCommunity(db) {
  const [cntRows] = await db.query('SELECT COUNT(*) AS cnt FROM community_posts');
  if (cntRows[0].cnt > 0) return;

  await db.query(
    `INSERT INTO community_posts (user_id, author_name, author_role, course_id, title, content, tag, is_pinned)
     VALUES
     (NULL, 'Brainovision Mentors', 'admin', 'general', 'Welcome to the Brainovision Student Community!', 'Use this space to ask technical doubts, share project repos, discuss live classes, and connect with mentors and batchmates. Always stay respectful and share minimal reproducible code snippets when asking for debugging help.', 'Announcement', 1),
     (NULL, 'Brainovision Mentors', 'admin', 'agentic-ai', 'Agentic AI & RAG Capstone Discussion Thread', 'Share your multi-agent architectures, vector database benchmarks, or prompt engineering discoveries here. Mentors review top student builds every Friday!', 'Project', 0)`
  );
}
