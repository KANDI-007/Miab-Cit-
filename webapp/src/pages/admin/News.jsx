import React, { useState, useEffect, useCallback } from 'react';
import { announcements } from '../../api/client';
import { resolveApiUrl } from '../../utils/resolveApiUrl';

const emptyForm = {
  title: '',
  content: '',
  type: 'event',
  eventDate: '',
  isPinned: false,
};

export default function AdminNews() {
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');
  const [form, setForm] = useState(emptyForm);
  const [imageFile, setImageFile] = useState(null);
  const [editingId, setEditingId] = useState(null);

  const load = useCallback(() => {
    setLoading(true);
    announcements
      .list({ limit: 80 })
      .then((rows) => setList(Array.isArray(rows) ? rows : []))
      .catch(() => setList([]))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const resetForm = () => {
    setForm(emptyForm);
    setImageFile(null);
    setEditingId(null);
    setMsg('');
  };

  const startEdit = (item) => {
    setEditingId(item.id);
    setForm({
      title: item.title || '',
      content: item.content || '',
      type: item.type || 'announcement',
      eventDate: item.eventDate ? String(item.eventDate).slice(0, 16) : '',
      isPinned: !!item.isPinned,
    });
    setImageFile(null);
    setMsg('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.content.trim()) {
      setMsg('Titre et texte sont requis.');
      return;
    }
    setSaving(true);
    setMsg('');
    try {
      const fd = new FormData();
      fd.append('title', form.title.trim());
      fd.append('content', form.content.trim());
      fd.append('type', form.type);
      if (form.eventDate) fd.append('eventDate', new Date(form.eventDate).toISOString());
      else fd.append('eventDate', '');
      fd.append('isPinned', form.isPinned ? 'true' : 'false');
      if (imageFile) fd.append('image', imageFile, imageFile.name);

      if (editingId) {
        if (imageFile) {
          await announcements.updateWithForm(editingId, fd);
        } else {
          await announcements.update(editingId, {
            title: form.title.trim(),
            content: form.content.trim(),
            type: form.type,
            eventDate: form.eventDate ? new Date(form.eventDate).toISOString() : null,
            isPinned: form.isPinned,
          });
        }
        setMsg('Publication mise à jour. Elle apparaît sur l’accueil des résidents.');
      } else {
        if (imageFile) {
          await announcements.createWithForm(fd);
        } else {
          await announcements.create({
            title: form.title.trim(),
            content: form.content.trim(),
            type: form.type,
            eventDate: form.eventDate ? new Date(form.eventDate).toISOString() : null,
            isPinned: form.isPinned,
          });
        }
        setMsg('Publication créée. Visible dans l’onglet Accueil des résidents.');
      }
      resetForm();
      load();
    } catch (err) {
      setMsg(err.message || 'Erreur');
    } finally {
      setSaving(false);
    }
  };

  const remove = async (id) => {
    if (!window.confirm('Supprimer cette publication ?')) return;
    try {
      await announcements.delete(id);
      load();
    } catch (err) {
      alert(err.message || 'Erreur');
    }
  };

  return (
    <div className="admin-main">
      <h1 className="admin-page-title">Actus & événements</h1>
      <p className="admin-page-sub">
        Publiez annonces et événements avec photo et date : ils sont fusionnés avec le fil d’actualité de l’accueil
        résident (annonces API + événements locaux).
      </p>

      <form className="admin-form-card" onSubmit={submit}>
        <h2>{editingId ? 'Modifier la publication' : 'Nouvelle publication'}</h2>
        {editingId && (
          <button type="button" className="btn btn-secondary" style={{ marginBottom: 12 }} onClick={resetForm}>
            Annuler l’édition
          </button>
        )}
        <div className="admin-form-row cols-2">
          <div>
            <label className="admin-label">Titre</label>
            <input
              className="admin-input"
              value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              placeholder="Ex. Journée portes ouvertes"
              maxLength={255}
              required
            />
          </div>
          <div>
            <label className="admin-label">Type</label>
            <select
              className="admin-select"
              value={form.type}
              onChange={(e) => setForm((f) => ({ ...f, type: e.target.value }))}
            >
              <option value="event">Événement</option>
              <option value="announcement">Annonce</option>
              <option value="classified">Petite annonce</option>
            </select>
          </div>
        </div>
        <div className="admin-form-row">
          <div>
            <label className="admin-label">Texte complet</label>
            <textarea
              className="admin-textarea"
              value={form.content}
              onChange={(e) => setForm((f) => ({ ...f, content: e.target.value }))}
              placeholder="Lieu, horaires, informations pratiques…"
              required
            />
          </div>
        </div>
        <div className="admin-form-row cols-2">
          <div>
            <label className="admin-label">Date & heure de l’événement (optionnel)</label>
            <input
              className="admin-input"
              type="datetime-local"
              value={form.eventDate}
              onChange={(e) => setForm((f) => ({ ...f, eventDate: e.target.value }))}
            />
          </div>
          <div style={{ display: 'flex', alignItems: 'flex-end' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={form.isPinned}
                onChange={(e) => setForm((f) => ({ ...f, isPinned: e.target.checked }))}
              />
              <span className="admin-label" style={{ margin: 0 }}>
                Épingler en haut du fil
              </span>
            </label>
          </div>
        </div>
        <div className="admin-form-row">
          <div>
            <label className="admin-label">Photo (JPG, PNG, WebP — max. 5 Mo)</label>
            <input
              className="admin-input"
              type="file"
              accept="image/jpeg,image/png,image/gif,image/webp"
              onChange={(e) => setImageFile(e.target.files?.[0] || null)}
            />
          </div>
        </div>
        {msg && (msg.includes('Erreur') || msg.includes('requis') ? <p className="admin-error">{msg}</p> : <p className="admin-success">{msg}</p>)}
        <button type="submit" className="btn btn-primary" disabled={saving}>
          {saving ? '…' : editingId ? 'Enregistrer' : 'Publier'}
        </button>
      </form>

      <h2 className="admin-feed-title">Publications récentes</h2>
      {loading ? (
        <p className="admin-muted">Chargement…</p>
      ) : list.length === 0 ? (
        <p className="admin-muted">Aucune publication pour le moment.</p>
      ) : (
        list.map((item) => (
          <div key={item.id} className="admin-feed-item">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
              <div>
                <span className="admin-badge-soft">{item.type}</span>
                {item.isPinned && (
                  <span className="admin-badge-soft" style={{ marginLeft: 6 }}>
                    Épinglé
                  </span>
                )}
                <h3 style={{ marginTop: 8 }}>{item.title}</h3>
                <p className="admin-muted" style={{ fontSize: 12 }}>
                  {item.authorName} · {item.eventDate ? new Date(item.eventDate).toLocaleString('fr-FR') : new Date(item.createdAt).toLocaleDateString('fr-FR')}
                </p>
              </div>
              <div className="admin-actions-inline">
                <button type="button" className="btn btn-secondary" onClick={() => startEdit(item)}>
                  Modifier
                </button>
                <button type="button" className="btn btn-danger" onClick={() => remove(item.id)}>
                  Supprimer
                </button>
              </div>
            </div>
            <p style={{ marginTop: 8, fontSize: 14, lineHeight: 1.45 }}>{item.content.slice(0, 220)}{item.content.length > 220 ? '…' : ''}</p>
            {item.imageUrl && (
              <img
                className="admin-news-preview-img"
                src={resolveApiUrl(item.imageUrl)}
                alt=""
                onError={(e) => {
                  e.target.style.display = 'none';
                }}
              />
            )}
          </div>
        ))
      )}
    </div>
  );
}
