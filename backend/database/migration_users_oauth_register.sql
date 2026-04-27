-- Inscription résident + Google OAuth : mot de passe optionnel, lien Google
-- Exécuter après schema.sql sur les bases existantes.

SET NAMES utf8mb4;

ALTER TABLE users
  MODIFY COLUMN password_hash VARCHAR(255) NULL COMMENT 'NULL si compte Google uniquement';

ALTER TABLE users
  ADD COLUMN google_id VARCHAR(255) NULL COMMENT 'Identifiant sub Google' AFTER email,
  ADD COLUMN auth_provider ENUM('local', 'google') NOT NULL DEFAULT 'local' AFTER google_id;

-- Index uniques (les emails NULL multiples restent autorisés en MySQL)
CREATE UNIQUE INDEX uk_users_google_id ON users (google_id);
CREATE UNIQUE INDEX uk_users_email ON users (email);
