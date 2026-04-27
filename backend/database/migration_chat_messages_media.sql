-- Pièces jointes chat : images, documents, messages vocaux
-- À exécuter sur les bases déjà créées avant cette évolution.

ALTER TABLE chat_messages
  ADD COLUMN message_type VARCHAR(20) NOT NULL DEFAULT 'text' COMMENT 'text, image, file, audio' AFTER body,
  ADD COLUMN media_url VARCHAR(512) NULL AFTER message_type,
  ADD COLUMN media_mime VARCHAR(120) NULL AFTER media_url,
  ADD COLUMN media_filename VARCHAR(255) NULL AFTER media_mime;

-- body peut être une légende vide pour un média seul : autoriser chaîne vide
ALTER TABLE chat_messages MODIFY body TEXT NOT NULL DEFAULT '';
