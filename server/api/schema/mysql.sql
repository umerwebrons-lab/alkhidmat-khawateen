-- Alkhidmat Khawateen donor accounts. Import once in hPanel → phpMyAdmin → (your database) → Import.
-- All times are stored in UTC.

CREATE TABLE IF NOT EXISTS users (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(190) NOT NULL,
  phone VARCHAR(24) NULL,
  password_hash VARCHAR(255) NULL,
  google_sub VARCHAR(64) NULL,
  email_verified_at DATETIME NULL,
  role VARCHAR(16) NOT NULL DEFAULT 'donor',
  created_at DATETIME NOT NULL,
  last_login_at DATETIME NULL,
  UNIQUE KEY uq_users_email (email),
  UNIQUE KEY uq_users_google (google_sub)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS donations (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNSIGNED NULL,
  ref VARCHAR(24) NOT NULL,
  receipt_no VARCHAR(24) NULL,
  donor_name VARCHAR(120) NOT NULL,
  donor_email VARCHAR(190) NOT NULL,
  donor_phone VARCHAR(24) NULL,
  cause_id VARCHAR(60) NOT NULL,
  cause_name VARCHAR(120) NOT NULL,
  gift_label VARCHAR(160) NULL,
  amount BIGINT UNSIGNED NOT NULL,
  method VARCHAR(20) NOT NULL,
  status VARCHAR(12) NOT NULL DEFAULT 'pledged',
  anonymous TINYINT(1) NOT NULL DEFAULT 0,
  message VARCHAR(500) NULL,
  source VARCHAR(12) NOT NULL DEFAULT 'website',
  payment_ref VARCHAR(80) NULL,
  received_at DATE NULL,
  staff_note VARCHAR(500) NULL,
  created_at DATETIME NOT NULL,
  updated_at DATETIME NOT NULL,
  updated_by INT UNSIGNED NULL,
  UNIQUE KEY uq_donations_ref (ref),
  UNIQUE KEY uq_donations_receipt (receipt_no),
  KEY ix_donations_user (user_id),
  KEY ix_donations_email (donor_email),
  KEY ix_donations_status (status),
  CONSTRAINT fk_donations_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS tokens (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNSIGNED NOT NULL,
  type VARCHAR(12) NOT NULL,
  token_hash CHAR(64) NOT NULL,
  expires_at DATETIME NOT NULL,
  used_at DATETIME NULL,
  created_at DATETIME NOT NULL,
  UNIQUE KEY uq_tokens_hash (token_hash),
  KEY ix_tokens_user (user_id, type),
  CONSTRAINT fk_tokens_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS rate_limits (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  bucket VARCHAR(190) NOT NULL,
  created_at DATETIME NOT NULL,
  KEY ix_rate_bucket (bucket, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS messages (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  kind VARCHAR(12) NOT NULL,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(190) NOT NULL,
  phone VARCHAR(24) NULL,
  subject VARCHAR(160) NULL,
  body TEXT NOT NULL,
  ip VARCHAR(45) NULL,
  created_at DATETIME NOT NULL,
  KEY ix_messages_created (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------------------------------
-- Website CMS. These tables are also created automatically the first time the CMS is opened.
-- ---------------------------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS staff (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(60) NOT NULL,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(190) NULL,
  password_hash VARCHAR(255) NOT NULL,
  role VARCHAR(12) NOT NULL DEFAULT 'editor',
  totp_secret VARCHAR(64) NULL,
  totp_last BIGINT NULL,
  failed_count INT UNSIGNED NOT NULL DEFAULT 0,
  locked_until DATETIME NULL,
  last_login_at DATETIME NULL,
  last_login_ip VARCHAR(45) NULL,
  password_changed_at DATETIME NULL,
  disabled TINYINT(1) NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL,
  UNIQUE KEY uq_staff_username (username)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS content (
  ckey VARCHAR(60) NOT NULL PRIMARY KEY,
  data MEDIUMTEXT NOT NULL,
  version INT UNSIGNED NOT NULL DEFAULT 1,
  updated_at DATETIME NOT NULL,
  updated_by INT UNSIGNED NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS pages (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  slug VARCHAR(80) NOT NULL,
  title VARCHAR(160) NOT NULL,
  kind VARCHAR(8) NOT NULL DEFAULT 'custom',
  status VARCHAR(10) NOT NULL DEFAULT 'draft',
  draft MEDIUMTEXT NOT NULL,
  published MEDIUMTEXT NULL,
  seo TEXT NULL,
  version INT UNSIGNED NOT NULL DEFAULT 1,
  created_at DATETIME NOT NULL,
  updated_at DATETIME NOT NULL,
  updated_by INT UNSIGNED NULL,
  published_at DATETIME NULL,
  UNIQUE KEY uq_pages_slug (slug)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS revisions (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  kind VARCHAR(8) NOT NULL,
  ref VARCHAR(60) NOT NULL,
  data MEDIUMTEXT NOT NULL,
  note VARCHAR(160) NULL,
  created_at DATETIME NOT NULL,
  created_by INT UNSIGNED NULL,
  KEY ix_revisions_ref (kind, ref, id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS media (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  path VARCHAR(255) NOT NULL,
  name VARCHAR(160) NOT NULL,
  mime VARCHAR(40) NOT NULL,
  width INT UNSIGNED NULL,
  height INT UNSIGNED NULL,
  size INT UNSIGNED NOT NULL,
  alt VARCHAR(255) NULL,
  created_at DATETIME NOT NULL,
  created_by INT UNSIGNED NULL,
  UNIQUE KEY uq_media_path (path)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS audit_log (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  staff_id INT UNSIGNED NULL,
  action VARCHAR(40) NOT NULL,
  target VARCHAR(160) NULL,
  detail VARCHAR(500) NULL,
  ip VARCHAR(45) NULL,
  created_at DATETIME NOT NULL,
  KEY ix_audit_created (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Blog ("Latest Activity")
CREATE TABLE IF NOT EXISTS post_categories (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  slug VARCHAR(80) NOT NULL,
  name VARCHAR(80) NOT NULL,
  description VARCHAR(300) NULL,
  sort INT NOT NULL DEFAULT 0,
  UNIQUE KEY uq_post_categories_slug (slug)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS posts (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  slug VARCHAR(80) NOT NULL,
  title VARCHAR(200) NOT NULL,
  excerpt VARCHAR(600) NULL,
  body MEDIUMTEXT NOT NULL,
  cover VARCHAR(500) NULL,
  cover_alt VARCHAR(200) NULL,
  category_id INT UNSIGNED NULL,
  tags VARCHAR(600) NULL,
  author VARCHAR(120) NULL,
  status VARCHAR(10) NOT NULL DEFAULT 'draft',
  featured TINYINT(1) NOT NULL DEFAULT 0,
  publish_at DATETIME NULL,
  seo TEXT NULL,
  version INT UNSIGNED NOT NULL DEFAULT 1,
  created_at DATETIME NOT NULL,
  created_by INT UNSIGNED NULL,
  updated_at DATETIME NOT NULL,
  updated_by INT UNSIGNED NULL,
  UNIQUE KEY uq_posts_slug (slug),
  KEY ix_posts_live (status, publish_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO post_categories (slug, name, sort) VALUES
  ('relief', 'Relief', 1), ('impact', 'Impact', 2), ('health', 'Health', 3), ('education', 'Education', 4),
  ('wash', 'WASH', 5), ('aghosh', 'Aghosh', 6), ('events', 'Events', 7), ('press-releases', 'Press releases', 8);
-- Card payment attempts (one donation may be tried more than once)
CREATE TABLE IF NOT EXISTS payments (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  donation_id INT UNSIGNED NOT NULL,
  order_no VARCHAR(32) NOT NULL,
  gateway_id VARCHAR(80) NULL,
  token_hash CHAR(64) NOT NULL,
  amount BIGINT UNSIGNED NOT NULL,
  status VARCHAR(10) NOT NULL DEFAULT 'created',
  auth_ref VARCHAR(80) NULL,
  bank_status SMALLINT NULL,
  card_mask VARCHAR(24) NULL,
  bank_message VARCHAR(190) NULL,
  created_at DATETIME NOT NULL,
  updated_at DATETIME NOT NULL,
  UNIQUE KEY uq_payments_order (order_no),
  UNIQUE KEY uq_payments_token (token_hash),
  KEY ix_payments_donation (donation_id),
  CONSTRAINT fk_payments_donation FOREIGN KEY (donation_id) REFERENCES donations (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
