import React, { useState, useEffect } from 'react';
import { complaints } from '../../api/client';

const CATEGORIES = [
  { value: 'sanitaire', label: 'Sanitaire' },
  { value: 'electricite', label: 'Électricité' },
  { value: 'bruit', label: 'Bruit' },
  { value: 'proprete', label: 'Propreté' },
  { value: 'autre', label: 'Autre' },
];

export default function Complaints() {
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({ category: '', description: '' });
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState('');

  useEffect(() => {
    complaints.my()
      .then((r) => setList(Array.isArray(r) ? r : []))
      .catch(() => setList([]))
      .finally(() => setLoading(false));
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.category || !form.description.trim()) return;
    setSubmitting(true);
    setSuccess('');
    try {
      await complaints.create({ category: form.category, description: form.description.trim() });
      setSuccess('Plainte enregistrée. Vous serez notifié de son suivi.');
      setForm({ category: '', description: '' });
      const updated = await complaints.my();
      setList(Array.isArray(updated) ? updated : []);
    } catch (err) {
      setSuccess('Erreur: ' + (err.message || 'Réessayez.'));
    } finally {
      setSubmitting(false);
    }
  };

  const statusLabel = (s) => ({ submitted: 'Envoyée', in_progress: 'En cours', resolved: 'Résolue' }[s] || s);

  return (
    <>
      <h1 style={{ fontSize: 22, marginBottom: 16 }}>Mes Plaintes</h1>

      <form onSubmit={handleSubmit} className="card" style={{ marginBottom: 20 }}>
        <h2 style={{ fontSize: 16, marginBottom: 12 }}>Nouvelle plainte</h2>
        <div className="form-group">
          <label>Catégorie</label>
          <select
            value={form.category}
            onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
            required
          >
            <option value="">Choisir...</option>
            {CATEGORIES.map((c) => (
              <option key={c.value} value={c.value}>{c.label}</option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <label>Description</label>
          <textarea
            placeholder="Décrivez le problème..."
            value={form.description}
            onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
            rows={4}
            required
          />
        </div>
        {success && <p style={{ color: success.startsWith('Erreur') ? 'var(--error)' : 'var(--success)', marginBottom: 12 }}>{success}</p>}
        <button type="submit" className="btn btn-primary" disabled={submitting}>
          {submitting ? 'Envoi...' : 'Envoyer la plainte'}
        </button>
      </form>

      <h2 style={{ fontSize: 18, marginBottom: 12 }}>Historique</h2>
      {loading ? (
        <p>Chargement...</p>
      ) : list.length === 0 ? (
        <p style={{ color: 'var(--text-muted)' }}>Aucune plainte.</p>
      ) : (
        <ul style={{ listStyle: 'none' }}>
          {list.map((c) => (
            <li key={c.id} className="card" style={{ marginBottom: 8 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                  <span className={`badge ${c.status === 'resolved' ? 'badge-success' : c.status === 'in_progress' ? 'badge-warning' : 'badge-error'}`}>
                    {statusLabel(c.status)}
                  </span>
                  <span style={{ marginLeft: 8 }}>{c.category}</span>
                </div>
                <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>{new Date(c.createdAt).toLocaleDateString('fr-FR')}</span>
              </div>
              <p style={{ marginTop: 8, fontSize: 14 }}>{c.description}</p>
              {c.adminNotes && <p style={{ marginTop: 8, fontSize: 13, color: 'var(--text-muted)', fontStyle: 'italic' }}>Réponse: {c.adminNotes}</p>}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
