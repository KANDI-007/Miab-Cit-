import React, { useState, useEffect } from 'react';
import { residents } from '../../api/client';

export default function AdminResidents() {
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [form, setForm] = useState({ firstName: '', lastName: '', phone: '', filiere: '', level: '' });
  const [creating, setCreating] = useState(false);
  const [result, setResult] = useState(null);

  useEffect(() => {
    residents.list({ search: search || undefined, limit: 100 })
      .then((r) => setList(r.residents || []))
      .catch(() => setList([]))
      .finally(() => setLoading(false));
  }, [search]);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!form.firstName || !form.lastName) return;
    setCreating(true);
    setResult(null);
    try {
      const r = await residents.create(form);
      setResult(r);
      setForm({ firstName: '', lastName: '', phone: '', filiere: '', level: '' });
      const up = await residents.list({});
      setList(up.residents || []);
    } catch (err) {
      setResult({ error: err.message });
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="admin-main">
      <h1 className="admin-page-title">Résidents</h1>
      <p className="admin-page-sub">Comptes cité · liés aux profils (filière, chambre) visibles côté résident.</p>
      <input
        type="search"
        placeholder="Rechercher par nom ou matricule…"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className="admin-input"
        style={{ marginBottom: 16 }}
      />
      <form onSubmit={handleCreate} className="card" style={{ marginBottom: 20 }}>
        <h2 style={{ fontSize: 16, marginBottom: 12 }}>Créer un compte</h2>
        <div className="form-group"><label>Prénom</label><input value={form.firstName} onChange={(e) => setForm((f) => ({ ...f, firstName: e.target.value }))} required /></div>
        <div className="form-group"><label>Nom</label><input value={form.lastName} onChange={(e) => setForm((f) => ({ ...f, lastName: e.target.value }))} required /></div>
        <div className="form-group"><label>Téléphone</label><input value={form.phone} onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))} /></div>
        <div className="form-group"><label>Filière</label><input value={form.filiere} onChange={(e) => setForm((f) => ({ ...f, filiere: e.target.value }))} placeholder="ISEG" /></div>
        <div className="form-group"><label>Niveau</label><input value={form.level} onChange={(e) => setForm((f) => ({ ...f, level: e.target.value }))} placeholder="L3" /></div>
        {result && (result.error ? <p style={{ color: 'var(--error)' }}>{result.error}</p> : <p style={{ color: 'var(--success)' }}>Créé. Matricule: {result.matricule} / MDP: {result.password}</p>)}
        <button type="submit" className="btn btn-primary" disabled={creating}>{creating ? '...' : 'Créer'}</button>
      </form>
      <h2 style={{ fontSize: 18, marginBottom: 12 }}>Liste</h2>
      {loading ? <p>Chargement...</p> : list.length === 0 ? <p style={{ color: 'var(--text-muted)' }}>Aucun résident.</p> : (
        <ul style={{ listStyle: 'none' }}>{list.map((r) => (
          <li key={r.id} className="card" style={{ marginBottom: 8, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div><p style={{ fontWeight: 600 }}>{r.firstName} {r.lastName}</p><p style={{ fontSize: 13, color: 'var(--text-muted)' }}>{r.matricule}</p></div>
            <span className={"badge " + (r.presenceStatus === 'present' ? 'badge-success' : 'badge-warning')}>{r.presenceStatus === 'present' ? 'Présent' : 'Absent'}</span>
          </li>
        ))}</ul>
      )}
    </div>
  );
}
