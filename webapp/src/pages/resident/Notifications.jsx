import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { notifications as notificationsApi } from '../../api/client';

const DEMO_USER_KEY = 'macite_demo_user';

const DEMO_NOTIFICATIONS = [
  {
    id: 'd1',
    title: 'Bienvenue sur MaCité+',
    body: 'Découvrez le chat, les études et vos factures depuis le menu.',
    type: 'info',
    link: '/',
    isRead: false,
    createdAt: new Date().toISOString(),
  },
  {
    id: 'd2',
    title: 'Rappel loyer',
    body: 'Pensez à consulter votre facture du mois dans l’onglet Factures.',
    type: 'rent',
    link: '/rent',
    isRead: false,
    createdAt: new Date(Date.now() - 86400000).toISOString(),
  },
];

function formatDate(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  return d.toLocaleString('fr-FR', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function Notifications() {
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [marking, setMarking] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    if (localStorage.getItem(DEMO_USER_KEY)) {
      setItems(DEMO_NOTIFICATIONS);
      setLoading(false);
      return;
    }
    try {
      const list = await notificationsApi.list({ limit: 50 });
      setItems(Array.isArray(list) ? list : []);
    } catch (e) {
      setError(e.message || 'Impossible de charger les notifications');
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleOpen = async (n) => {
    if (!n.isRead && !String(n.id).startsWith('d')) {
      try {
        await notificationsApi.markRead(n.id);
        setItems((prev) => prev.map((x) => (x.id === n.id ? { ...x, isRead: true } : x)));
      } catch {
        /* ignore */
      }
    } else if (n.isRead === false && String(n.id).startsWith('d')) {
      setItems((prev) => prev.map((x) => (x.id === n.id ? { ...x, isRead: true } : x)));
    }
    if (n.link && typeof n.link === 'string' && n.link.startsWith('/')) {
      navigate(n.link);
    }
  };

  const handleMarkAll = async () => {
    if (localStorage.getItem(DEMO_USER_KEY)) {
      setItems((prev) => prev.map((x) => ({ ...x, isRead: true })));
      return;
    }
    setMarking(true);
    try {
      await notificationsApi.markAllRead();
      setItems((prev) => prev.map((x) => ({ ...x, isRead: true })));
    } catch {
      /* ignore */
    } finally {
      setMarking(false);
    }
  };

  const unread = items.filter((n) => !n.isRead).length;

  return (
    <div className="notifications-page">
      <header className="study-header">
        <button type="button" className="study-back" onClick={() => navigate(-1)} aria-label="Retour">
          <i className="bi bi-chevron-left"></i>
        </button>
        <div className="study-header-title-wrap">
          <h1 className="study-header-title">Notifications</h1>
          <p className="study-header-sub">Messages et alertes</p>
        </div>
        <span className="rent-header-spacer" aria-hidden />
      </header>

      <div className="notifications-toolbar">
        {unread > 0 && (
          <button type="button" className="notifications-mark-all" onClick={handleMarkAll} disabled={marking}>
            {marking ? '…' : `Tout marquer comme lu (${unread})`}
          </button>
        )}
        <Link to="/" className="notifications-home-link">
          <i className="bi bi-house-door"></i> Accueil
        </Link>
      </div>

      <main className="notifications-main">
        {loading && (
          <p className="notifications-empty">
            <i className="bi bi-hourglass-split"></i> Chargement…
          </p>
        )}
        {!loading && error && <p className="notifications-error">{error}</p>}
        {!loading && !error && items.length === 0 && (
          <div className="notifications-empty-card">
            <i className="bi bi-bell-slash"></i>
            <p>Aucune notification pour le moment.</p>
            <Link to="/">Retour à l’accueil</Link>
          </div>
        )}
        {!loading && items.length > 0 && (
          <ul className="notifications-list">
            {items.map((n) => (
              <li key={n.id}>
                <button
                  type="button"
                  className={`notifications-item${n.isRead ? '' : ' notifications-item--unread'}`}
                  onClick={() => handleOpen(n)}
                >
                  <span className="notifications-item-dot" aria-hidden={n.isRead} />
                  <div className="notifications-item-body">
                    <strong>{n.title || 'Notification'}</strong>
                    {n.body && <p>{n.body}</p>}
                    <span className="notifications-item-meta">
                      {formatDate(n.createdAt)}
                      {n.link && <span className="notifications-item-link-hint"> · Ouvrir</span>}
                    </span>
                  </div>
                  <i className="bi bi-chevron-right notifications-item-chevron" aria-hidden></i>
                </button>
              </li>
            ))}
          </ul>
        )}
      </main>
    </div>
  );
}
