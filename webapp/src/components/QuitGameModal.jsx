import React from 'react';

/**
 * Modale de confirmation pour quitter un jeu (design léger, cohérent MaCité+).
 */
export default function QuitGameModal({
  open,
  onCancel,
  onConfirm,
  title = 'Quitter le jeu ?',
  message = 'Ta partie en cours sera interrompue. Es-tu sûr de vouloir quitter ?',
  confirmLabel = 'Quitter',
  cancelLabel = 'Continuer à jouer',
}) {
  if (!open) return null;
  return (
    <div className="quit-game-overlay" role="dialog" aria-modal="true" aria-labelledby="quit-game-title">
      <div className="quit-game-modal">
        <div className="quit-game-icon" aria-hidden>
          <i className="bi bi-controller" />
        </div>
        <h3 id="quit-game-title" className="quit-game-title">
          {title}
        </h3>
        <p className="quit-game-text">{message}</p>
        <div className="quit-game-actions">
          <button type="button" className="btn btn-secondary quit-game-btn" onClick={onCancel}>
            {cancelLabel}
          </button>
          <button type="button" className="btn btn-primary quit-game-btn" onClick={onConfirm}>
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
