-- Loyers : statut « en attente de validation » + méthode de paiement
ALTER TABLE rent_payments
  MODIFY COLUMN status ENUM('unpaid', 'partial', 'pending_verification', 'paid') NOT NULL DEFAULT 'unpaid';

ALTER TABLE rent_payments
  ADD COLUMN payment_method VARCHAR(40) NULL COMMENT 'mixx, card, tmoney, flooz, other…' AFTER status,
  ADD COLUMN verified_at TIMESTAMP NULL COMMENT 'Validation admin du reçu' AFTER paid_at;
