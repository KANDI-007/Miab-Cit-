import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { rent, announcements, complaints, planning } from '../../api/client';
import { HOME_NEWS } from '../../data/homeNews';
import { resolveApiUrl } from '../../utils/resolveApiUrl';

const AUTO_SCROLL_SPEED = 1; // px par frame (défilement fluide)

export default function Home() {
  const { user, updatePresence } = useAuth();
  const [rentData, setRentData] = useState(null);
  const [apiNews, setApiNews] = useState([]);
  const [lastComplaint, setLastComplaint] = useState(null);
  const [nextSlot, setNextSlot] = useState(null);
  const [loading, setLoading] = useState(true);
  const newsSectionRef = useRef(null);
  const newsScrollRef = useRef(null);
  const autoScrollRef = useRef(null);
  const newsPausedRef = useRef(false);
  const [newsPaused, setNewsPaused] = useState(false);
  const [selectedNews, setSelectedNews] = useState(null);
  newsPausedRef.current = newsPaused;

  useEffect(() => {
    const name = user?.firstName || user?.lastName ? `${user.firstName || ''} ${user.lastName || ''}`.trim() : 'Résident';
    document.title = name ? `Bonjour, ${name.split(' ')[0]} !` : 'MaCité+';
  }, [user]);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const [rentRes, newsRes, complaintsRes, slotsRes] = await Promise.all([
          rent.me().catch(() => null),
          announcements.list({ limit: 5 }).catch(() => []),
          complaints.my().catch(() => []),
          planning.mySlots({ from: new Date().toISOString().slice(0, 10) }).catch(() => []),
        ]);
        if (!cancelled) {
          setRentData(rentRes);
          setApiNews(Array.isArray(newsRes) ? newsRes : (newsRes.announcements || []));
          const complaintsList = Array.isArray(complaintsRes) ? complaintsRes : [];
          setLastComplaint(complaintsList.find((c) => c.status !== 'resolved') || complaintsList[0] || null);
          const slots = Array.isArray(slotsRes) ? slotsRes : (slotsRes.slots || []);
          const upcoming = slots.find((s) => new Date(s.slotDate) >= new Date());
          setNextSlot(upcoming || slots[0] || null);
        }
      } catch (_) {}
      if (!cancelled) setLoading(false);
    }
    load();
    return () => { cancelled = true; };
  }, [user]);

  const displayName = user?.firstName ? `Bonjour, ${user.firstName} !` : 'Bonjour !';
  const roomLabel = user?.room ? `Chambre ${[user.room.bloc, user.room.number].filter(Boolean).join(' ')}`.trim() : '';
  const filiereLabel = user?.filiere ? user.filiere.code : '';
  const levelLabel = user?.level || '';
  const subLabel = [roomLabel, [filiereLabel, levelLabel].filter(Boolean).join(' ')].filter(Boolean).join(' | ');

  const handlePresence = async (status) => {
    try {
      await updatePresence(status);
    } catch (_) {}
  };

  // Fusion des événements locaux (ImageNews) et API : on priorise les données locales pour les visuels
  const newsItems = HOME_NEWS.length > 0 ? HOME_NEWS : apiNews.map((n, i) => ({
    id: n.id || `api-${i}`,
    title: n.title,
    date: n.eventDate ? new Date(n.eventDate).toLocaleDateString('fr-FR', { weekday: 'short', day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : '',
    image: n.imageUrl ? resolveApiUrl(n.imageUrl) : null,
    type: 'event',
  }));

  // Défilement auto quand la section "Nouvelles & Événements" entre dans l'écran
  const [newsInView, setNewsInView] = useState(false);
  useEffect(() => {
    const section = newsSectionRef.current;
    if (!section) return;
    const obs = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => setNewsInView(entry.isIntersecting));
      },
      { threshold: 0.2, rootMargin: '0px' }
    );
    obs.observe(section);
    return () => obs.disconnect();
  }, []);

  // Défilement automatique : défile vers la droite, reset en début quand on a parcouru la première moitié (copie)
  useEffect(() => {
    const el = newsScrollRef.current;
    if (!el || newsItems.length === 0) return;
    let rafId = 0;
    function tick() {
      if (!el) return;
      const max = el.scrollWidth - el.clientWidth;
      if (max <= 0) {
        rafId = requestAnimationFrame(tick);
        return;
      }
      if (!newsPausedRef.current) {
        el.scrollLeft += AUTO_SCROLL_SPEED;
        // Boucle infinie : quand on a défilé la largeur du premier jeu d'annonces, on revient à 0
        if (el.scrollLeft >= el.scrollWidth / 2) el.scrollLeft = 0;
      }
      rafId = requestAnimationFrame(tick);
    }
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [newsItems.length]);

  if (loading && !rentData) {
    return (
      <div className="home-loading">
        <i className="bi bi-arrow-repeat" aria-hidden></i>
        <p>Chargement...</p>
      </div>
    );
  }

  const currentRent = rentData?.payments?.[0] || rentData?.currentPeriod;
  const rentStatus = currentRent?.status === 'paid' ? 'Payé' : currentRent?.status === 'partial' ? 'Partiel' : 'Impayé';
  const periodLabel = currentRent?.periodYear && currentRent?.periodMonth
    ? `${['Janvier','Février','Mars','Avril','Mai','Juin','Juillet','Août','Septembre','Octobre','Novembre','Décembre'][currentRent.periodMonth - 1]} ${currentRent.periodYear}`
    : '';
  const nextDue = rentData?.nextDueDate || rentData?.currentPeriod?.dueDate;
  const nextDueLabel = nextDue ? new Date(nextDue).toLocaleDateString('fr-FR', { day: '2-digit', month: 'long' }) : '';

  return (
    <div className="home-page">
      <header className="home-welcome">
        <h1 className="section-title home-title">{displayName}</h1>
        {subLabel && (
          <p className="home-subtitle">
            <i className="bi bi-journal-text"></i> {subLabel}
          </p>
        )}
      </header>

      <section className="home-card home-presence-card">
        <div className="home-card-head">
          <span className="section-label">Statut de présence</span>
          <span className="badge badge-success">Actualisé</span>
        </div>
        <div className="home-presence-buttons">
          <button
            type="button"
            className={`home-presence-btn ${user?.presenceStatus === 'present' ? 'active' : ''}`}
            onClick={() => handlePresence('present')}
          >
            <i className="bi bi-house-door-fill"></i> Présent
          </button>
          <button
            type="button"
            className={`home-presence-btn ${user?.presenceStatus === 'absent' ? 'active' : ''}`}
            onClick={() => handlePresence('absent')}
          >
            <i className="bi bi-box-arrow-right"></i> Absent
          </button>
        </div>
      </section>

      <section className="home-card home-rent-card">
        <div className="home-card-head">
          <span className="section-label">Mon loyer</span>
          <i className="bi bi-receipt" aria-hidden></i>
        </div>
        <p className="home-rent-status">
          Statut: <strong className="home-rent-paid">{rentStatus}</strong>
          {periodLabel && ` (${periodLabel})`}
        </p>
        {nextDueLabel && (
          <p className="home-rent-next">
            <i className="bi bi-calendar3"></i> Prochain: {nextDueLabel}
          </p>
        )}
        <Link to="/rent" className="home-rent-details">
          Détails <i className="bi bi-chevron-right"></i>
        </Link>
      </section>

      <section ref={newsSectionRef} className="home-news-section" aria-label="Nouvelles et événements">
        <h2 className="section-label">Nouvelles & Événements</h2>
        <div
          ref={newsScrollRef}
          className="home-news-scroll home-news-scroll-auto"
          onMouseEnter={() => setNewsPaused(true)}
          onMouseLeave={() => setNewsPaused(false)}
          onTouchStart={() => setNewsPaused(true)}
          onTouchEnd={() => setNewsPaused(false)}
        >
          {newsItems.length === 0 ? (
            <p className="home-news-empty">Aucune annonce pour le moment.</p>
          ) : (
            [...newsItems, ...newsItems].map((item, index) => (
              <button
                key={`${item.id}-${index}`}
                type="button"
                className="home-news-card home-news-card-btn"
                onClick={() => setSelectedNews(item)}
              >
                <div className="home-news-card-image-wrap">
                  {item.image && (
                    <img
                      src={item.image}
                      alt=""
                      className="home-news-card-image"
                      onError={(e) => {
                        e.target.style.display = 'none';
                        const pl = e.target.parentElement?.querySelector('.home-news-card-placeholder');
                        if (pl) pl.classList.add('visible');
                      }}
                    />
                  )}
                  <div className={`home-news-card-placeholder ${!item.image ? 'visible' : ''}`} aria-hidden />
                </div>
                <h3 className="home-news-card-title">{item.title}</h3>
                {item.date && (
                  <p className="home-news-card-date">
                    <i className="bi bi-calendar3"></i> {item.date}
                  </p>
                )}
              </button>
            ))
          )}
        </div>
      </section>

      {selectedNews && (
        <div
          className="home-news-modal-overlay"
          onClick={() => setSelectedNews(null)}
          onKeyDown={(e) => e.key === 'Escape' && setSelectedNews(null)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="home-news-modal-title"
        >
          <div className="home-news-modal" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              className="home-news-modal-close"
              onClick={() => setSelectedNews(null)}
              aria-label="Fermer"
            >
              <i className="bi bi-x-lg"></i>
            </button>
            <div className="home-news-modal-image-wrap">
              {selectedNews.image && (
                <img src={selectedNews.image} alt="" className="home-news-modal-image" />
              )}
              {!selectedNews.image && <div className="home-news-modal-placeholder" />}
            </div>
            <div className="home-news-modal-body">
              <h2 id="home-news-modal-title" className="home-news-modal-title">{selectedNews.title}</h2>
              {selectedNews.date && (
                <p className="home-news-modal-date">
                  <i className="bi bi-calendar3"></i> {selectedNews.date}
                </p>
              )}
              {selectedNews.description && (
                <p className="home-news-modal-desc">{selectedNews.description}</p>
              )}
            </div>
          </div>
        </div>
      )}

      <section className="home-updates-section">
        <h2 className="section-label">Dernières mises à jour</h2>
        <div className="home-updates-list">
          {lastComplaint && (
            <Link to="/complaints" className="home-update-row card-link">
              <span className="home-update-content">
                <i className="bi bi-exclamation-triangle-fill home-update-icon home-update-icon-warning" aria-hidden></i>
                <span>
                  <strong>Ma plainte</strong>
                  <span className="home-update-detail">
                    {lastComplaint.status === 'resolved' ? 'Résolue' : lastComplaint.status === 'in_progress' ? 'En cours' : 'Envoyée'}: {lastComplaint.category}
                  </span>
                </span>
              </span>
              <i className="bi bi-chevron-right" aria-hidden></i>
            </Link>
          )}
          {nextSlot && (
            <Link to="/planning" className="home-update-row card-link">
              <span className="home-update-content">
                <i className="bi bi-gear-fill home-update-icon home-update-icon-blue" aria-hidden></i>
                <span>
                  <strong>Maintenance</strong>
                  <span className="home-update-detail">
                    Passage: {new Date(nextSlot.slotDate).toLocaleDateString('fr-FR', { weekday: 'long' })} à {nextSlot.startTime || '14h00'}
                  </span>
                </span>
              </span>
              <i className="bi bi-chevron-right" aria-hidden></i>
            </Link>
          )}
          {!lastComplaint && !nextSlot && (
            <p className="home-news-empty">Rien de nouveau.</p>
          )}
        </div>
      </section>
    </div>
  );
}
