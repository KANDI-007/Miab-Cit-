import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

function resolveAvatarSrc(url) {
  if (!url) return '';
  if (url.startsWith('data:') || url.startsWith('blob:')) return url;
  const base = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');
  return base ? `${base}${url}` : url;
}

export default function Profile() {
  const {
    user,
    logout,
    updatePresence,
    updateChatPseudo,
    uploadProfileAvatar,
    removeProfileAvatar,
  } = useAuth();
  const navigate = useNavigate();
  const fileRef = useRef(null);

  const [pseudoDraft, setPseudoDraft] = useState('');
  const [pseudoMsg, setPseudoMsg] = useState('');
  const [pseudoSaving, setPseudoSaving] = useState(false);
  const [avatarBusy, setAvatarBusy] = useState(false);
  const [imgBroken, setImgBroken] = useState(false);

  useEffect(() => {
    setPseudoDraft(user?.chatPseudo || '');
  }, [user?.chatPseudo]);

  useEffect(() => {
    setImgBroken(false);
  }, [user?.avatarUrl]);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const name =
    user?.firstName && user?.lastName
      ? `${user.firstName} ${user.lastName}`
      : user?.firstName || user?.lastName || 'Résident';
  const initials = `${user?.firstName?.charAt(0) || ''}${user?.lastName?.charAt(0) || ''}`.trim() || name.charAt(0);
  const roomLabel = user?.room
    ? `Chambre ${[user.room.bloc, user.room.number].filter(Boolean).join(' ')}`.trim()
    : '';
  const filiereLabel = [user?.filiere?.code, user?.level].filter(Boolean).join(' · ') || '';

  const avatarSrc = user?.avatarUrl && !imgBroken ? resolveAvatarSrc(user.avatarUrl) : '';
  const showAvatarImg = Boolean(avatarSrc);

  const onPickAvatar = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !file.type.startsWith('image/')) return;
    setAvatarBusy(true);
    try {
      await uploadProfileAvatar(file);
    } catch (err) {
      alert(err.message || 'Envoi de la photo impossible');
    } finally {
      setAvatarBusy(false);
    }
  };

  const onRemoveAvatar = async () => {
    if (!showAvatarImg && !user?.avatarUrl) return;
    setAvatarBusy(true);
    try {
      await removeProfileAvatar();
    } catch (err) {
      alert(err.message || 'Impossible de retirer la photo');
    } finally {
      setAvatarBusy(false);
    }
  };

  const onSavePseudo = async () => {
    const t = pseudoDraft.trim();
    if (t.length === 0) {
      setPseudoSaving(true);
      setPseudoMsg('');
      try {
        await updateChatPseudo(null);
        setPseudoMsg('Pseudo effacé. Un nom aléatoire sera utilisé en anonyme.');
      } catch (err) {
        setPseudoMsg(err.message || 'Erreur');
      } finally {
        setPseudoSaving(false);
      }
      return;
    }
    if (t.length < 2) {
      setPseudoMsg('Au moins 2 caractères.');
      return;
    }
    setPseudoSaving(true);
    setPseudoMsg('');
    try {
      await updateChatPseudo(t);
      setPseudoMsg('Pseudo enregistré.');
    } catch (err) {
      setPseudoMsg(err.message || 'Erreur');
    } finally {
      setPseudoSaving(false);
    }
  };

  return (
    <div className="profile-page">
      <header className="profile-top">
        <button type="button" className="profile-back" onClick={() => navigate(-1)} aria-label="Retour">
          <i className="bi bi-chevron-left" />
        </button>
        <h1 className="profile-top-title">Mon profil</h1>
        <Link to="/" className="profile-top-home" aria-label="Accueil">
          <i className="bi bi-house-door" />
        </Link>
      </header>

      <section className="profile-hero">
        <div className="profile-avatar-wrap">
          <button
            type="button"
            className="profile-avatar-ring"
            onClick={() => fileRef.current?.click()}
            disabled={avatarBusy}
            aria-label="Changer la photo de profil"
          >
            {showAvatarImg ? (
              <img
                src={avatarSrc}
                alt=""
                className="profile-avatar-img"
                onError={() => setImgBroken(true)}
              />
            ) : (
              <span className="profile-avatar-initials" aria-hidden>
                {initials.toUpperCase()}
              </span>
            )}
            <span className="profile-avatar-camera" aria-hidden>
              <i className="bi bi-camera-fill" />
            </span>
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="image/jpeg,image/png,image/gif,image/webp"
            className="profile-avatar-input"
            onChange={onPickAvatar}
          />
        </div>
        <h2 className="profile-name">{name}</h2>
        <p className="profile-sub">
          {[roomLabel, filiereLabel].filter(Boolean).join(' · ') || 'MaCité+ · UCAO UUT'}
        </p>
        {user?.matricule && <p className="profile-matricule">Matricule · {user.matricule}</p>}

        <div className="profile-avatar-actions">
          <button type="button" className="profile-btn secondary" onClick={() => fileRef.current?.click()} disabled={avatarBusy}>
            {avatarBusy ? '…' : 'Choisir une photo'}
          </button>
          {(user?.avatarUrl || showAvatarImg) && (
            <button type="button" className="profile-btn ghost" onClick={onRemoveAvatar} disabled={avatarBusy}>
              Retirer la photo
            </button>
          )}
        </div>
        <p className="profile-hint">JPG, PNG, GIF ou WebP — max. 2,5 Mo</p>
      </section>

      <section className="profile-card">
        <div className="profile-card-head">
          <span className="profile-card-icon" aria-hidden>
            <i className="bi bi-incognito" />
          </span>
          <div>
            <h3 className="profile-card-title">Pseudo en chat anonyme</h3>
            <p className="profile-card-desc">
              Quand vous activez l’anonymat dans un salon qui l’autorise, ce nom sera affiché à la place de votre identité.
              Sans pseudo, un nom d’animal est tiré au sort à chaque message.
            </p>
          </div>
        </div>
        <div className="profile-pseudo-row">
          <input
            type="text"
            className="profile-pseudo-input"
            placeholder="Ex. Étoile du soir"
            maxLength={32}
            value={pseudoDraft}
            onChange={(e) => setPseudoDraft(e.target.value)}
            autoComplete="nickname"
          />
          <button type="button" className="profile-btn primary" onClick={onSavePseudo} disabled={pseudoSaving}>
            {pseudoSaving ? '…' : 'Enregistrer'}
          </button>
        </div>
        {pseudoMsg && <p className="profile-feedback">{pseudoMsg}</p>}
      </section>

      <section className="profile-card profile-card--row">
        <div>
          <h3 className="profile-card-title">Présence au campus</h3>
          <p className="profile-card-desc">Indiquez si vous êtes sur site</p>
        </div>
        <button
          type="button"
          className={`profile-presence-btn ${user?.presenceStatus === 'present' ? 'is-present' : 'is-absent'}`}
          onClick={() => updatePresence(user?.presenceStatus === 'present' ? 'absent' : 'present')}
        >
          {user?.presenceStatus === 'present' ? 'Présent' : 'Absent'}
        </button>
      </section>

      <nav className="profile-links" aria-label="Raccourcis">
        <Link to="/planning" className="profile-link-row">
          <i className="bi bi-calendar3" />
          <span>Mon planning</span>
          <i className="bi bi-chevron-right" />
        </Link>
        <Link to="/notifications" className="profile-link-row">
          <i className="bi bi-bell" />
          <span>Notifications</span>
          <i className="bi bi-chevron-right" />
        </Link>
      </nav>

      <button type="button" className="profile-logout" onClick={handleLogout}>
        <i className="bi bi-box-arrow-right" />
        Déconnexion
      </button>
    </div>
  );
}
