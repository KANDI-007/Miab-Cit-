-- MaCité+ - Schéma MySQL
-- Cité Universitaire UCAO UUT

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

-- Utilisateurs (admins + résidents)
CREATE TABLE IF NOT EXISTS users (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(255) NULL,
  google_id VARCHAR(255) NULL COMMENT 'Sub Google OAuth',
  auth_provider ENUM('local', 'google') NOT NULL DEFAULT 'local',
  password_hash VARCHAR(255) NULL COMMENT 'NULL si compte Google uniquement',
  role ENUM('super_admin', 'concierge', 'resident') NOT NULL DEFAULT 'resident',
  matricule VARCHAR(50) UNIQUE NULL COMMENT 'Identifiant résident (généré)',
  first_name VARCHAR(100) NOT NULL,
  last_name VARCHAR(100) NOT NULL,
  phone VARCHAR(30) NULL,
  avatar_url VARCHAR(500) NULL,
  chat_pseudo VARCHAR(32) NULL COMMENT 'Nom affiché en chat en mode anonyme',
  presence_status ENUM('present', 'absent') DEFAULT 'present',
  is_active TINYINT(1) DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uk_users_google_id (google_id),
  UNIQUE KEY uk_users_email (email),
  INDEX idx_role (role),
  INDEX idx_matricule (matricule),
  INDEX idx_active (is_active)
) ENGINE=InnoDB;

-- Chambres / Blocs
CREATE TABLE IF NOT EXISTS rooms (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  bloc VARCHAR(10) NOT NULL,
  floor INT UNSIGNED NOT NULL,
  number VARCHAR(20) NOT NULL,
  status ENUM('occupied', 'free', 'maintenance') DEFAULT 'free',
  resident_id INT UNSIGNED NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uk_room (bloc, floor, number),
  FOREIGN KEY (resident_id) REFERENCES users(id) ON DELETE SET NULL,
  INDEX idx_status (status)
) ENGINE=InnoDB;

-- Filières / Parcours (études)
CREATE TABLE IF NOT EXISTS filieres (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(20) NOT NULL UNIQUE,
  name VARCHAR(150) NOT NULL,
  description TEXT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- Résident : lien chambre + filière
CREATE TABLE IF NOT EXISTS resident_profiles (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNSIGNED NOT NULL UNIQUE,
  room_id INT UNSIGNED NULL,
  filiere_id INT UNSIGNED NULL,
  level VARCHAR(20) NULL COMMENT 'L1, L2, L3, M1, M2',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (room_id) REFERENCES rooms(id) ON DELETE SET NULL,
  FOREIGN KEY (filiere_id) REFERENCES filieres(id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- Loyers
CREATE TABLE IF NOT EXISTS rent_payments (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  resident_id INT UNSIGNED NOT NULL,
  period_month TINYINT UNSIGNED NOT NULL,
  period_year SMALLINT UNSIGNED NOT NULL,
  amount_cfa INT UNSIGNED NOT NULL,
  status ENUM('unpaid', 'partial', 'pending_verification', 'paid') NOT NULL DEFAULT 'unpaid',
  payment_method VARCHAR(40) NULL COMMENT 'mixx, card, tmoney, flooz, other…',
  due_date DATE NULL,
  paid_at TIMESTAMP NULL,
  verified_at TIMESTAMP NULL COMMENT 'Validation admin du reçu',
  proof_url VARCHAR(500) NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uk_rent (resident_id, period_month, period_year),
  FOREIGN KEY (resident_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_status (status),
  INDEX idx_period (period_year, period_month)
) ENGINE=InnoDB;

-- Plaintes
CREATE TABLE IF NOT EXISTS complaints (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  resident_id INT UNSIGNED NOT NULL,
  category VARCHAR(50) NOT NULL,
  description TEXT NOT NULL,
  photo_url VARCHAR(500) NULL,
  status ENUM('submitted', 'in_progress', 'resolved') DEFAULT 'submitted',
  admin_notes TEXT NULL,
  assigned_at TIMESTAMP NULL,
  resolved_at TIMESTAMP NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (resident_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_status (status),
  INDEX idx_category (category)
) ENGINE=InnoDB;

-- Planning entretien (créneaux)
CREATE TABLE IF NOT EXISTS maintenance_slots (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  zone VARCHAR(100) NOT NULL COMMENT 'Douches Bloc A, Toilettes Bloc B...',
  location VARCHAR(150) NULL COMMENT 'Premier étage, Aile Droite',
  slot_date DATE NOT NULL,
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  resident_id INT UNSIGNED NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (resident_id) REFERENCES users(id) ON DELETE SET NULL,
  INDEX idx_date (slot_date),
  INDEX idx_resident (resident_id)
) ENGINE=InnoDB;

-- Échanges de créneaux (demandes)
CREATE TABLE IF NOT EXISTS slot_exchanges (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  from_slot_id INT UNSIGNED NOT NULL,
  to_slot_id INT UNSIGNED NULL,
  requester_id INT UNSIGNED NOT NULL,
  target_resident_id INT UNSIGNED NULL,
  status ENUM('pending', 'accepted', 'refused') DEFAULT 'pending',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (from_slot_id) REFERENCES maintenance_slots(id) ON DELETE CASCADE,
  FOREIGN KEY (to_slot_id) REFERENCES maintenance_slots(id) ON DELETE SET NULL,
  FOREIGN KEY (requester_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (target_resident_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- Annonces / Fil d'actualité
CREATE TABLE IF NOT EXISTS announcements (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  author_id INT UNSIGNED NOT NULL,
  title VARCHAR(255) NOT NULL,
  content TEXT NOT NULL,
  type ENUM('announcement', 'event', 'classified') DEFAULT 'announcement',
  image_url VARCHAR(500) NULL,
  event_date DATETIME NULL,
  is_pinned TINYINT(1) DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (author_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_type (type),
  INDEX idx_created (created_at)
) ENGINE=InnoDB;

-- Chat - Salons
CREATE TABLE IF NOT EXISTS chat_rooms (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  slug VARCHAR(50) NOT NULL UNIQUE,
  is_anonymous_allowed TINYINT(1) DEFAULT 1,
  is_active TINYINT(1) DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- Chat - Messages
CREATE TABLE IF NOT EXISTS chat_messages (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  room_id INT UNSIGNED NOT NULL,
  user_id INT UNSIGNED NULL,
  is_anonymous TINYINT(1) DEFAULT 0,
  display_name VARCHAR(80) NULL COMMENT 'Pseudo généré si anonyme',
  body TEXT NOT NULL DEFAULT '' COMMENT 'Texte ou légende (peut être vide si média seul)',
  message_type VARCHAR(20) NOT NULL DEFAULT 'text' COMMENT 'text, image, file, audio',
  media_url VARCHAR(512) NULL,
  media_mime VARCHAR(120) NULL,
  media_filename VARCHAR(255) NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (room_id) REFERENCES chat_rooms(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
  INDEX idx_room_created (room_id, created_at)
) ENGINE=InnoDB;

-- Signalements de messages
CREATE TABLE IF NOT EXISTS message_reports (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  message_id INT UNSIGNED NOT NULL,
  reporter_id INT UNSIGNED NOT NULL,
  reason TEXT NULL,
  status ENUM('pending', 'reviewed', 'dismissed') DEFAULT 'pending',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (message_id) REFERENCES chat_messages(id) ON DELETE CASCADE,
  FOREIGN KEY (reporter_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- Module Étude - Cours
CREATE TABLE IF NOT EXISTS courses (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  filiere_id INT UNSIGNED NOT NULL,
  level VARCHAR(20) NOT NULL,
  semester VARCHAR(20) NULL,
  name VARCHAR(255) NOT NULL,
  code VARCHAR(50) NULL,
  description TEXT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (filiere_id) REFERENCES filieres(id) ON DELETE CASCADE,
  INDEX idx_filiere (filiere_id)
) ENGINE=InnoDB;

-- Ressources (PDF, TD, examens)
CREATE TABLE IF NOT EXISTS course_resources (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  course_id INT UNSIGNED NOT NULL,
  title VARCHAR(255) NOT NULL,
  type ENUM('pdf', 'td', 'exam', 'other') DEFAULT 'pdf',
  file_url VARCHAR(500) NOT NULL,
  file_size INT UNSIGNED NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE,
  INDEX idx_course (course_id)
) ENGINE=InnoDB;

-- Module Jeux - Scores / Classement
CREATE TABLE IF NOT EXISTS game_scores (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNSIGNED NOT NULL,
  game_type VARCHAR(50) NOT NULL COMMENT 'quiz, memory, crossword',
  score INT UNSIGNED NOT NULL,
  metadata JSON NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_game_user (game_type, user_id),
  INDEX idx_game_score (game_type, score DESC)
) ENGINE=InnoDB;

-- Badges
CREATE TABLE IF NOT EXISTS badges (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(50) NOT NULL UNIQUE,
  name VARCHAR(100) NOT NULL,
  description TEXT NULL,
  icon_url VARCHAR(500) NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS user_badges (
  user_id INT UNSIGNED NOT NULL,
  badge_id INT UNSIGNED NOT NULL,
  earned_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, badge_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (badge_id) REFERENCES badges(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- Défis / Tournois
CREATE TABLE IF NOT EXISTS challenges (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  description TEXT NULL,
  game_type VARCHAR(50) NOT NULL,
  start_at DATETIME NOT NULL,
  end_at DATETIME NOT NULL,
  reward_points INT UNSIGNED DEFAULT 0,
  status ENUM('draft', 'active', 'ended') DEFAULT 'draft',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_status_dates (status, start_at, end_at)
) ENGINE=InnoDB;

-- Notifications
CREATE TABLE IF NOT EXISTS notifications (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNSIGNED NOT NULL,
  title VARCHAR(255) NOT NULL,
  body TEXT NULL,
  type VARCHAR(50) NULL,
  link VARCHAR(500) NULL,
  is_read TINYINT(1) DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_user_read (user_id, is_read),
  INDEX idx_created (created_at)
) ENGINE=InnoDB;

-- Réinitialisation mot de passe (jeton à usage unique)
CREATE TABLE IF NOT EXISTS password_reset_tokens (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNSIGNED NOT NULL,
  token_hash CHAR(64) NOT NULL,
  expires_at DATETIME NOT NULL,
  used_at DATETIME NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_token_hash (token_hash),
  INDEX idx_user_id (user_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- Données initiales
INSERT IGNORE INTO filieres (code, name) VALUES
  ('DGI', 'Droit et Gestion'),
  ('ISEG', 'Sciences Économiques'),
  ('ISSJ', 'Sciences Sociales');

INSERT IGNORE INTO chat_rooms (name, slug) VALUES
  ('Salon Général', 'general');

INSERT IGNORE INTO badges (code, name, description) VALUES
  ('top_etudiant', 'Top Étudiant', 'Excellence académique'),
  ('resident_modele', 'Résident Modèle', 'Participation et respect'),
  ('champion_quiz', 'Champion Quiz', 'Victoires aux quiz');

SET FOREIGN_KEY_CHECKS = 1;
