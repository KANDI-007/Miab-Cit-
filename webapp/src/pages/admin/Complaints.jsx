import React, { useState, useEffect } from 'react';
import { complaints } from '../../api/client';

export default function AdminComplaints() {
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('submitted');

  useEffect(() => {
    complaints.list({ status: filter })
      .then((r) => setList(Array.isArray(r) ? r : []))
      .catch(() => setList([]))
      .finally(() => setLoading(false));
  }, [filter]);

  const updateStatus = async (id, status) => {
    try {
      await complaints.update(id, { status });
      setList((prev) => prev.map((c) => (c.id === id ? { ...c, status } : c)));
    } catch (_) {}
  };

  return (
    <div className="admin-main">
      <h1 className="admin-page-title">Plaintes</h1>
      <p className="admin-page-sub">Synchronisé avec les signalements résidents · faites avancer le statut.</p>
      <div style={{ display: 'flex', gap: 8, marginBottom: 20 }}>
        {['submitted', 'in_progress', 'resolved'].map((f) => (
          <button key={f} className={"btn " + (filter === f ? 'btn-primary' : 'btn-secondary')} onClick={() => setFilter(f)}>
            {f === 'submitted' ? 'Nouvelles' : f === 'in_progress' ? 'En cours' : 'Résolues'}
          </button>
        ))}
      </div>
      {loading ? <p>Chargement...</p> : list.length === 0 ? <p style={{ color: 'var(--text-muted)' }}>Aucune plainte.</p> : (
        <ul style={{ listStyle: 'none' }}>{list.map((c) => (
          <li key={c.id} className="card" style={{ marginBottom: 12 }}>
            <p style={{ fontWeight: 600 }}>{c.residentName} - {c.roomLabel}</p>
            <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>{c.category}</p>
            <p style={{ marginTop: 8 }}>{c.description}</p>
            <div style={{ marginTop: 12, display: 'flex', gap: 8 }}>
              {c.status === 'submitted' && <button className="btn btn-primary" onClick={() => updateStatus(c.id, 'in_progress')}>En cours</button>}
              {c.status === 'in_progress' && <button className="btn btn-primary" onClick={() => updateStatus(c.id, 'resolved')}>Résoudre</button>}
            </div>
          </li>
        ))}</ul>
      )}
    </div>
  );
}
