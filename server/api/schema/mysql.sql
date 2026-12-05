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
