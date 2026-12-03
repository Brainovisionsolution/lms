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

  await seedInitialAdminAndPrograms(db);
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
  }
}
