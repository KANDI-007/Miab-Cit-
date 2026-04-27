import React, { useState, useEffect, useCallback } from 'react';
import { study } from '../../api/client';

const LEVELS = ['L1', 'L2', 'L3', 'M1', 'M2', 'Autre'];
const RES_TYPES = [
  { value: 'pdf', label: 'Cours / PDF' },
  { value: 'td', label: 'TD / Exercices' },
  { value: 'exam', label: 'Examen' },
  { value: 'other', label: 'Autre' },
];

export default function StudyAdmin() {
  const [filieres, setFilieres] = useState([]);
  const [courses, setCourses] = useState([]);
  const [filiereFilter, setFiliereFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState('');

  const [courseForm, setCourseForm] = useState({
    filiereId: '',
    level: 'L1',
    semester: '',
    name: '',
    code: '',
    description: '',
  });

  const [expandedId, setExpandedId] = useState(null);
  const [resTitle, setResTitle] = useState('');
  const [resType, setResType] = useState('pdf');
  const [resFile, setResFile] = useState(null);
  const [resUrl, setResUrl] = useState('');
  const [resourcesByCourse, setResourcesByCourse] = useState({});
  const [loadingRes, setLoadingRes] = useState(null);

  const loadCourses = useCallback(async () => {
    const params = filiereFilter ? { filiereId: filiereFilter } : {};
    const list = await study.adminCourses(params);
    setCourses(Array.isArray(list) ? list : []);
  }, [filiereFilter]);

  useEffect(() => {
    study
      .filieres()
      .then((f) => {
        const list = Array.isArray(f) ? f : [];
        setFilieres(list);
        if (list.length) {
          setCourseForm((cf) => (cf.filiereId ? cf : { ...cf, filiereId: String(list[0].id) }));
        }
      })
      .catch(() => setFilieres([]));
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        await loadCourses();
      } catch {
        if (!cancelled) setCourses([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [loadCourses]);

  const loadResources = async (courseId) => {
    setLoadingRes(courseId);
    try {
      const rows = await study.resources(courseId);
      setResourcesByCourse((prev) => ({ ...prev, [courseId]: Array.isArray(rows) ? rows : [] }));
    } catch {
      setResourcesByCourse((prev) => ({ ...prev, [courseId]: [] }));
    } finally {
      setLoadingRes(null);
    }
  };

  const toggleCourse = (id) => {
    if (expandedId === id) {
      setExpandedId(null);
      return;
    }
    setExpandedId(id);
    if (!resourcesByCourse[id]) loadResources(id);
  };

  const createCourse = async (e) => {
    e.preventDefault();
    setMsg('');
    if (!courseForm.filiereId || !courseForm.name.trim()) {
      setMsg('Filière et nom du cours requis.');
      return;
    }
    try {
      await study.adminCreateCourse({
        filiereId: parseInt(courseForm.filiereId, 10),
        level: courseForm.level,
        semester: courseForm.semester.trim() || null,
        name: courseForm.name.trim(),
        code: courseForm.code.trim() || null,
        description: courseForm.description.trim() || null,
      });
      setCourseForm((f) => ({ ...f, name: '', code: '', description: '', semester: '' }));
      setMsg('Cours créé. Il apparaît dans le module Étude des résidents (même filière / niveau).');
      await loadCourses();
    } catch (err) {
      setMsg(err.message || 'Erreur');
    }
  };

  const deleteCourse = async (id) => {
    if (!window.confirm('Supprimer ce cours et toutes ses ressources ?')) return;
    try {
      await study.adminDeleteCourse(id);
      setExpandedId(null);
      await loadCourses();
    } catch (err) {
      alert(err.message || 'Erreur');
    }
  };

  const addResource = async (courseId) => {
    setMsg('');
    if (!resTitle.trim()) {
      setMsg('Titre de la ressource requis.');
      return;
    }
    try {
      if (resFile) {
        const fd = new FormData();
        fd.append('title', resTitle.trim());
        fd.append('type', resType);
        fd.append('file', resFile, resFile.name);
        await study.adminUploadResource(courseId, fd);
      } else if (resUrl.trim()) {
        await study.adminAddResource(courseId, {
          title: resTitle.trim(),
          type: resType,
          fileUrl: resUrl.trim(),
        });
      } else {
        setMsg('Ajoutez un fichier ou un lien (URL).');
        return;
      }
      setResTitle('');
      setResUrl('');
      setResFile(null);
      setMsg('Ressource ajoutée pour les résidents.');
      await loadResources(courseId);
    } catch (err) {
      setMsg(err.message || 'Erreur');
    }
  };

  const deleteResource = async (courseId, resId) => {
    if (!window.confirm('Supprimer cette ressource ?')) return;
    try {
      await study.adminDeleteResource(resId);
      await loadResources(courseId);
    } catch (err) {
      alert(err.message || 'Erreur');
    }
  };

  return (
    <div className="admin-main">
      <h1 className="admin-page-title">Cours & ressources</h1>
      <p className="admin-page-sub">
        Gérez les cours par filière et niveau. Les résidents voient la même liste dans <strong>Étude</strong> (filtrée
        selon leur profil).
      </p>

      <form className="admin-form-card" onSubmit={createCourse}>
        <h2>Nouveau cours</h2>
        <div className="admin-form-row cols-2">
          <div>
            <label className="admin-label">Filière</label>
            <select
              className="admin-select"
              value={courseForm.filiereId}
              onChange={(e) => setCourseForm((f) => ({ ...f, filiereId: e.target.value }))}
            >
              {filieres.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.code} — {f.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="admin-label">Niveau</label>
            <select
              className="admin-select"
              value={courseForm.level}
              onChange={(e) => setCourseForm((f) => ({ ...f, level: e.target.value }))}
            >
              {LEVELS.map((l) => (
                <option key={l} value={l}>
                  {l}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="admin-form-row cols-2">
          <div>
            <label className="admin-label">Nom du cours</label>
            <input
              className="admin-input"
              value={courseForm.name}
              onChange={(e) => setCourseForm((f) => ({ ...f, name: e.target.value }))}
              placeholder="Ex. Macroéconomie"
            />
          </div>
          <div>
            <label className="admin-label">Code (optionnel)</label>
            <input
              className="admin-input"
              value={courseForm.code}
              onChange={(e) => setCourseForm((f) => ({ ...f, code: e.target.value }))}
              placeholder="ECO301"
            />
          </div>
        </div>
        <div className="admin-form-row cols-2">
          <div>
            <label className="admin-label">Semestre (optionnel)</label>
            <input
              className="admin-input"
              value={courseForm.semester}
              onChange={(e) => setCourseForm((f) => ({ ...f, semester: e.target.value }))}
              placeholder="S1 / S2"
            />
          </div>
        </div>
        <div className="admin-form-row">
          <div>
            <label className="admin-label">Description</label>
            <textarea
              className="admin-textarea"
              style={{ minHeight: 72 }}
              value={courseForm.description}
              onChange={(e) => setCourseForm((f) => ({ ...f, description: e.target.value }))}
              placeholder="Résumé pour les résidents…"
            />
          </div>
        </div>
        <button type="submit" className="btn btn-primary">
          Créer le cours
        </button>
      </form>

      <div className="admin-toolbar">
        <label className="admin-label" style={{ margin: 0 }}>
          Filtrer :
        </label>
        <select className="admin-select" style={{ maxWidth: 220 }} value={filiereFilter} onChange={(e) => setFiliereFilter(e.target.value)}>
          <option value="">Toutes les filières</option>
          {filieres.map((f) => (
            <option key={f.id} value={f.id}>
              {f.code}
            </option>
          ))}
        </select>
        <button type="button" className="btn btn-secondary" onClick={() => loadCourses()}>
          Actualiser
        </button>
      </div>

      {msg && (
        <p className={msg.includes('Erreur') || msg.includes('requis') || msg.includes('lien') ? 'admin-error' : 'admin-success'}>
          {msg}
        </p>
      )}

      {loading ? (
        <p className="admin-muted">Chargement…</p>
      ) : courses.length === 0 ? (
        <p className="admin-muted">Aucun cours. Créez-en un ci-dessus (les filières viennent de la base).</p>
      ) : (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Filière</th>
                <th>Niveau</th>
                <th>Cours</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {courses.map((c) => (
                <React.Fragment key={c.id}>
                  <tr>
                    <td>{c.filiereCode}</td>
                    <td>{c.level}</td>
                    <td>
                      <strong>{c.name}</strong>
                      {c.code && <span className="admin-muted"> · {c.code}</span>}
                    </td>
                    <td>
                      <div className="admin-actions-inline">
                        <button type="button" className="btn btn-secondary" onClick={() => toggleCourse(c.id)}>
                          {expandedId === c.id ? 'Fermer' : 'Ressources'}
                        </button>
                        <button type="button" className="btn btn-danger" onClick={() => deleteCourse(c.id)}>
                          Supprimer
                        </button>
                      </div>
                    </td>
                  </tr>
                  {expandedId === c.id && (
                    <tr>
                      <td colSpan={4} style={{ background: 'rgba(45,70,150,0.04)', verticalAlign: 'top' }}>
                        <div style={{ padding: '12px 8px' }}>
                          <p className="admin-muted" style={{ marginBottom: 10 }}>
                            PDF, Word ou image (max. 15 Mo) — ou collez une URL publique (Drive, site UCAO, etc.).
                          </p>
                          <div className="admin-form-row cols-2" style={{ marginBottom: 10 }}>
                            <input
                              className="admin-input"
                              placeholder="Titre affiché aux résidents"
                              value={resTitle}
                              onChange={(e) => setResTitle(e.target.value)}
                            />
                            <select className="admin-select" value={resType} onChange={(e) => setResType(e.target.value)}>
                              {RES_TYPES.map((t) => (
                                <option key={t.value} value={t.value}>
                                  {t.label}
                                </option>
                              ))}
                            </select>
                          </div>
                          <div className="admin-form-row cols-2" style={{ marginBottom: 10 }}>
                            <input className="admin-input" type="file" onChange={(e) => setResFile(e.target.files?.[0] || null)} />
                            <input
                              className="admin-input"
                              placeholder="Ou URL du fichier"
                              value={resUrl}
                              onChange={(e) => setResUrl(e.target.value)}
                            />
                          </div>
                          <button type="button" className="btn btn-primary" onClick={() => addResource(c.id)}>
                            Ajouter la ressource
                          </button>
                          <h4 style={{ margin: '16px 0 8px', fontSize: 14 }}>Liste</h4>
                          {loadingRes === c.id ? (
                            <p className="admin-muted">Chargement…</p>
                          ) : (resourcesByCourse[c.id] || []).length === 0 ? (
                            <p className="admin-muted">Aucune ressource.</p>
                          ) : (
                            <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
                              {(resourcesByCourse[c.id] || []).map((r) => (
                                <li
                                  key={r.id}
                                  style={{
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    alignItems: 'center',
                                    padding: '8px 0',
                                    borderBottom: '1px solid rgba(0,0,0,0.06)',
                                  }}
                                >
                                  <span>
                                    <span className="admin-badge-soft">{r.type}</span> {r.title}
                                  </span>
                                  <button type="button" className="btn btn-danger" style={{ padding: '4px 10px', fontSize: 12 }} onClick={() => deleteResource(c.id, r.id)}>
                                    Retirer
                                  </button>
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
