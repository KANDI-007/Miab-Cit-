-- Pseudo affiché en chat lorsque le mode anonyme est activé (salons qui l'autorisent).
-- Exécuter sur les bases existantes si la colonne n'existe pas encore.

ALTER TABLE users
  ADD COLUMN chat_pseudo VARCHAR(32) NULL DEFAULT NULL
  COMMENT 'Nom affiché en chat en mode anonyme (sinon nom animal aléatoire)'
  AFTER avatar_url;
