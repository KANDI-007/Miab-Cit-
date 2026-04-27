import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { study } from '../../api/client';
import { resolveApiUrl } from '../../utils/resolveApiUrl';
import {
  DEMO_PARCOURS,
  getDemoFilieres,
  getDemoCourses,
  getDemoCourseById,
  getDemoRecent,
} from '../../data/studyDemo';

const FILIERE_STYLES = [
  { color: '#2D4696', icon: 'bi-code-slash', label: 'DGI' },
  { color: '#962128', icon: 'bi-journal-text', label: 'ISEG' },
  { color: '#8e8e93', icon: 'bi-bank', label: 'ISSJ' },
  { color: '#27ae60', icon: 'bi-cpu', label: 'Autre' },
];

function getFiliereStyle(filiere, index) {
  if (filiere?.color && filiere?.icon) return { color: filiere.color, icon: filiere.icon };
  const i = (index ?? 0) % FILIERE_STYLES.length;
  const s = FILIERE_STYLES[i];
  return { color: s.color, icon: s.icon };
}

function formatLastAccess(dateStr) {
  if (!dateStr) return 'Consulté récemment';
  const d = new Date(dateStr);
  const now = new Date();
  const diffMs = now - d;
  const diffM = Math.floor(diffMs / 60000);
  const diffH = Math.floor(diffMs / 3600000);
  const diffD = Math.floor(diffMs / 86400000);
  if (diffM < 60) return `Consulté il y a ${diffM} min`;
  if (diffH < 24) return `Consulté il y a ${diffH} heure${diffH > 1 ? 's' : ''}`;
  if (diffD === 1) return 'Consulté hier';
  if (diffD < 7) return `Consulté il y a ${diffD} jours`;
  return d.toLocaleDateString('fr-FR');
}

function downloadText(content, filename) {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = (filename || 'document') + '.txt';
  a.click();
  URL.revokeObjectURL(url);
}

function getResourceName(r) {
  return r?.name || r?.title || '—';
}

function getResourceBadge(r) {
  // Demo : { type: 'cours' | 'exercice', content: '...' }
  // API :  { type: 'pdf' | 'td' | 'exam' | 'other', fileUrl: '...' }
  const t = r?.type;
  if (t === 'exercice') return { className: 'exercice', label: 'Exercice' };
  if (t === 'cours') return { className: 'cours', label: 'Cours' };
  if (t === 'td') return { className: 'exercice', label: 'TD' };
  if (t === 'exam') return { className: 'exercice', label: 'Examen' };
  if (t === 'pdf') return { className: 'cours', label: 'PDF' };
  return { className: 'cours', label: 'Ressource' };
}

function isPdfResource(r) {
  const url = (r?.fileUrl || '').toLowerCase();
  return r?.type === 'pdf' || url.includes('.pdf');
}

function downloadResource(r) {
  // Démo : téléchargement d'un texte
  if (typeof r?.content === 'string' && r.content.length > 0) {
    downloadText(r.content, getResourceName(r));
    return;
  }
  // API : téléchargement/open via URL
  if (r?.fileUrl) {
    const a = document.createElement('a');
    a.href = resolveApiUrl(r.fileUrl);
    a.target = '_blank';
    a.rel = 'noopener';
    a.click();
  }
}

export default function Study() {
  const navigate = useNavigate();
  const [filieres, setFilieres] = useState([]);
  const [courses, setCourses] = useState([]);
  const [recent, setRecent] = useState([]);
  const [search, setSearch] = useState('');
  const [selectedFiliere, setSelectedFiliere] = useState(null);
  const [selectedParcours, setSelectedParcours] = useState(null);
  const [selectedCourse, setSelectedCourse] = useState(null);
  const [viewResource, setViewResource] = useState(null);
  const [selectedCourseResources, setSelectedCourseResources] = useState(null); // null = pas chargé (API)
  const [loadingResources, setLoadingResources] = useState(false);
  const [loading, setLoading] = useState(true);
  const [isDemoMode, setIsDemoMode] = useState(false);

  useEffect(() => {
    Promise.all([study.filieres(), study.courses({}), study.recent()])
      .then(([f, c, r]) => {
        const fList = Array.isArray(f) ? f : [];
        const cList = Array.isArray(c) ? c : [];
        const rList = Array.isArray(r) ? r : [];
        if (fList.length === 0) {
          setIsDemoMode(true);
          setFilieres(getDemoFilieres());
          setRecent(getDemoRecent());
          setCourses(getDemoCourses(null, null));
        } else {
          setFilieres(fList);
          setCourses(cList);
          setRecent(rList);
        }
      })
      .catch(() => {
        setIsDemoMode(true);
        setFilieres(getDemoFilieres());
        setRecent(getDemoRecent());
        setCourses(getDemoCourses(null, null));
      })
      .finally(() => setLoading(false));
  }, []);

  const loadCourses = (filiereId, level) => {
    setSelectedFiliere(filiereId);
    if (isDemoMode) {
      setCourses(getDemoCourses(filiereId || null, level ?? selectedParcours));
    } else {
      study
        .courses(filiereId ? { filiereId: filiereId, level } : {})
        .then((c) => setCourses(Array.isArray(c) ? c : []))
        .catch(() => setCourses([]));
    }
  };

  useEffect(() => {
    if (!isDemoMode || selectedFiliere == null) return;
    setCourses(getDemoCourses(selectedFiliere, selectedParcours));
  }, [selectedParcours, isDemoMode, selectedFiliere]);

  const openCourse = (course) => {
    if (isDemoMode) {
      setSelectedCourse(getDemoCourseById(course.id) || course);
      setSelectedCourseResources(null);
      setLoadingResources(false);
    } else {
      setSelectedCourse(course);
      setSelectedCourseResources(null);
      setLoadingResources(true);
      study
        .resources(course.id)
        .then((r) => setSelectedCourseResources(Array.isArray(r) ? r : []))
        .catch(() => setSelectedCourseResources([]))
        .finally(() => setLoadingResources(false));
    }
  };

  const closeCourseDetail = () => {
    setSelectedCourse(null);
    setViewResource(null);
    setSelectedCourseResources(null);
    setLoadingResources(false);
  };

  const displayFilieres = filieres.slice(0, 6);
  const displayRecent = recent.slice(0, 5);
  const filteredCourses = search.trim()
    ? courses.filter(
        (c) =>
          (c.name || '').toLowerCase().includes(search.toLowerCase()) ||
          (c.code || '').toLowerCase().includes(search.toLowerCase())
      )
    : courses;

  const levelLabel = (level) => (isDemoMode && level ? DEMO_PARCOURS.find((p) => p.id === level)?.label || level : level);

  // Vue détail d'un cours (ressources consultables / téléchargeables)
  if (selectedCourse) {
    const course = selectedCourse;
    const resources = isDemoMode ? (course.resources || []) : (selectedCourseResources || []);
    return (
      <div className="study-page">
        <header className="study-header">
          <button
            type="button"
            className="study-back"
            onClick={closeCourseDetail}
            aria-label="Retour"
          >
            <i className="bi bi-chevron-left"></i>
          </button>
          <div className="study-header-title-wrap">
            <h1 className="study-header-title study-header-title-long">{course.name}</h1>
            <p className="study-header-sub">
              {course.code} • {levelLabel(course.level)}
            </p>
          </div>
          <Link to="/notifications" className="study-notif" aria-label="Notifications">
            <i className="bi bi-bell"></i>
          </Link>
        </header>
        <main className="study-main">
          <section className="study-section">
            <h2 className="study-section-title">Ressources</h2>
            <div className="study-resources-list">
              {!isDemoMode && selectedCourseResources === null && loadingResources ? (
                <p className="study-empty">Chargement des ressources...</p>
              ) : resources.length === 0 ? (
                <p className="study-empty">Aucune ressource.</p>
              ) : (
                resources.map((r) => {
                  const badge = getResourceBadge(r);
                  return (
                    <div key={r.id} className="study-resource-card">
                      <div className="study-resource-head">
                        <span className={`study-resource-badge ${badge.className}`}>{badge.label}</span>
                        <strong>{getResourceName(r)}</strong>
                      </div>
                      <div className="study-resource-actions">
                        <button
                          type="button"
                          className="study-resource-btn study-resource-btn-view"
                          onClick={() => setViewResource(r)}
                        >
                          <i className="bi bi-eye"></i> Consulter
                        </button>
                        <button
                          type="button"
                          className="study-resource-btn study-resource-btn-dl"
                          onClick={() => downloadResource(r)}
                        >
                          <i className="bi bi-download"></i> Télécharger
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </section>
        </main>

        {viewResource && (
          <div className="study-viewer-overlay" onClick={() => setViewResource(null)}>
            <div className="study-viewer" onClick={(e) => e.stopPropagation()}>
              <div className="study-viewer-header">
                <h3>{getResourceName(viewResource)}</h3>
                <button
                  type="button"
                  className="study-viewer-close"
                  onClick={() => setViewResource(null)}
                  aria-label="Fermer"
                >
                  <i className="bi bi-x-lg"></i>
                </button>
              </div>
              <div className="study-viewer-body">
                {typeof viewResource?.content === 'string' ? (
                  <pre className="study-viewer-content">{viewResource.content || '—'}</pre>
                ) : viewResource?.fileUrl ? (
                  isPdfResource(viewResource) ? (
                    <iframe
                      className="study-viewer-content"
                      title={getResourceName(viewResource)}
                      src={resolveApiUrl(viewResource.fileUrl)}
                    />
                  ) : (
                    <div className="study-viewer-content">
                      <a href={resolveApiUrl(viewResource.fileUrl)} target="_blank" rel="noopener">
                        Ouvrir la ressource
                      </a>
                    </div>
                  )
                ) : (
                  <pre className="study-viewer-content">—</pre>
                )}
              </div>
              <div className="study-viewer-footer">
                <button
                  type="button"
                  className="study-resource-btn study-resource-btn-dl"
                  onClick={() => {
                    downloadResource(viewResource);
                    setViewResource(null);
                  }}
                >
                  <i className="bi bi-download"></i> Télécharger
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  if (loading) {
    return (
      <div className="study-page">
        <div className="study-loading">
          <i className="bi bi-journal-bookmark" aria-hidden></i>
          <p>Chargement...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="study-page">
      <header className="study-header">
        <button type="button" className="study-back" onClick={() => navigate(-1)} aria-label="Retour">
          <i className="bi bi-chevron-left"></i>
        </button>
        <div className="study-header-title-wrap">
          <h1 className="study-header-title">Études</h1>
          <p className="study-header-sub">UCAO - UUT</p>
        </div>
        <Link to="/notifications" className="study-notif" aria-label="Notifications">
          <i className="bi bi-bell"></i>
        </Link>
      </header>

      <div className="study-search-wrap">
        <i className="bi bi-search" aria-hidden></i>
        <input
          type="search"
          className="study-search"
          placeholder="Rechercher un cours, un prof..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          autoComplete="off"
        />
      </div>

      <main className="study-main">
        {isDemoMode && (
          <section className="study-section">
            <h2 className="study-section-title">Parcours</h2>
            <div className="study-parcours">
              <button
                type="button"
                className={`study-parcours-btn ${selectedParcours === null ? 'active' : ''}`}
                onClick={() => {
                  setSelectedParcours(null);
                  if (selectedFiliere) loadCourses(selectedFiliere, null);
                }}
              >
                Tous
              </button>
              {DEMO_PARCOURS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  className={`study-parcours-btn ${selectedParcours === p.id ? 'active' : ''}`}
                  onClick={() => {
                    setSelectedParcours(p.id);
                    if (selectedFiliere) loadCourses(selectedFiliere, p.id);
                  }}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </section>
        )}

        <section className="study-section">
          <div className="study-section-head">
            <h2 className="study-section-title">Filières</h2>
            <button type="button" className="study-link">Tout voir</button>
          </div>
          <div className="study-filieres">
            {displayFilieres.length === 0 ? (
              <p className="study-empty">Aucune filière.</p>
            ) : (
              displayFilieres.map((f, i) => {
                const style = getFiliereStyle(f, i);
                return (
                  <button
                    key={f.id}
                    type="button"
                    className={`study-filiere-card ${selectedFiliere === f.id ? 'active' : ''}`}
                    onClick={() => loadCourses(f.id)}
                  >
                    <span className="study-filiere-icon" style={{ background: style.color }}>
                      <i className={`bi ${style.icon}`}></i>
                    </span>
                    <span className="study-filiere-label">{f.code || f.name}</span>
                  </button>
                );
              })
            )}
          </div>
        </section>

        <section className="study-section">
          <h2 className="study-section-title">Derniers accès</h2>
          <div className="study-recent-list">
            {displayRecent.length === 0 ? (
              <p className="study-empty">Aucun cours récent.</p>
            ) : (
              displayRecent.map((r, i) => {
                const style = getFiliereStyle(r, i);
                return (
                  <button
                    key={r.id}
                    type="button"
                    className="study-recent-card"
                    onClick={() => openCourse(r)}
                  >
                    <span className="study-recent-icon" style={{ background: style.color }}>
                      <i className={`bi ${style.icon}`}></i>
                    </span>
                    <div className="study-recent-info">
                      <strong>{r.name}</strong>
                      <span>{formatLastAccess(r.lastAccessedAt || r.updatedAt || r.createdAt)}</span>
                    </div>
                    <i className="bi bi-chevron-right" aria-hidden></i>
                  </button>
                );
              })
            )}
          </div>
        </section>

        {filteredCourses.length > 0 && (
          <section className="study-section">
            <h2 className="study-section-title">Cours</h2>
            <div className="study-courses-list">
              {filteredCourses.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  className="study-course-card study-course-card-click"
                  onClick={() => openCourse(c)}
                >
                  <strong>{c.name}</strong>
                  <span>{c.code} • {levelLabel(c.level)}</span>
                </button>
              ))}
            </div>
          </section>
        )}

      </main>

      <button
        type="button"
        className="study-kandi-bar"
        onClick={() => navigate('/study/kandi')}
      >
        <span className="study-kandi-icon" aria-hidden>
          <i className="bi bi-robot"></i>
        </span>
        <div className="study-kandi-text">
          <strong>KANDI IA</strong>
          <span className="study-kandi-hint">Pose ta question étude...</span>
        </div>
        <i className="bi bi-chevron-right study-kandi-arrow" aria-hidden></i>
      </button>
    </div>
  );
}
