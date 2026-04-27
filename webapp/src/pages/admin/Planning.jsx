import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { planning, residents } from '../../api/client';

function weekRange(anchorDateStr) {
  const d = new Date(anchorDateStr + 'T12:00:00');
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  const monday = new Date(d);
  monday.setDate(diff);
  const from = monday.toISOString().slice(0, 10);
  const sunday = new Date(monday);
  sunday.setDate(sunday.getDate() + 6);
  const to = sunday.toISOString().slice(0, 10);
  return { from, to };
}

export default function AdminPlanning() {
  const [weekAnchor, setWeekAnchor] = useState(() => new Date().toISOString().slice(0, 10));
  const { from, to } = useMemo(() => weekRange(weekAnchor), [weekAnchor]);

  const [slots, setSlots] = useState([]);
  const [residentList, setResidentList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    zone: '',
    location: '',
    slotDate: new Date().toISOString().slice(0, 10),
    startTime: '08:00',
    endTime: '10:00',
    residentId: '',
  });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [s, r] = await Promise.all([
        planning.slots({ from, to }),
        residents.list({ limit: 250 }),
      ]);
      setSlots(Array.isArray(s) ? s : []);
      setResidentList(r?.residents || []);
    } catch {
      setSlots([]);
      setResidentList([]);
    } finally {
      setLoading(false);
    }
  }, [from, to]);

  useEffect(() => {
    load();
  }, [load]);

  const slotsByDate = useMemo(() => {
    const m = {};
    for (const s of slots) {
      const key = s.slotDate?.slice(0, 10) || '';
      if (!m[key]) m[key] = [];
      m[key].push(s);
    }
    Object.keys(m).forEach((k) => m[k].sort((a, b) => String(a.startTime).localeCompare(String(b.startTime))));
    return m;
  }, [slots]);

  const dayLabels = useMemo(() => {
    const out = [];
    const start = new Date(from + 'T12:00:00');
    for (let i = 0; i < 7; i++) {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      out.push(d.toISOString().slice(0, 10));
    }
    return out;
  }, [from]);

  const createSlot = async (e) => {
    e.preventDefault();
    if (!form.zone.trim()) return;
    setSaving(true);
    try {
      await planning.createSlot({
        zone: form.zone.trim(),
        location: form.location.trim() || null,
        slotDate: form.slotDate,
        startTime: form.startTime.length === 5 ? form.startTime + ':00' : form.startTime,
        endTime: form.endTime.length === 5 ? form.endTime + ':00' : form.endTime,
        residentId: form.residentId ? parseInt(form.residentId, 10) : null,
      });
      setForm((f) => ({ ...f, zone: '', location: '' }));
      await load();
    } catch (err) {
      alert(err.message || 'Erreur');
    } finally {
      setSaving(false);
    }
  };

  const assignResident = async (slotId, residentId) => {
    try {
      await planning.updateSlot(slotId, {
        residentId: residentId ? parseInt(residentId, 10) : null,
      });
      await load();
    } catch (err) {
      alert(err.message || 'Erreur');
    }
  };

  const deleteSlot = async (id) => {
    if (!window.confirm('Supprimer ce créneau ?')) return;
    try {
      await planning.deleteSlot(id);
      await load();
    } catch (err) {
      alert(err.message || 'Erreur');
    }
  };

  return (
    <div className="admin-main">
      <h1 className="admin-page-title">Planning maintenance</h1>
      <p className="admin-page-sub">
        Créneaux visibles par les résidents dans <strong>Planning</strong> : ils peuvent demander des échanges entre
        créneaux assignés.
      </p>

      <div className="admin-toolbar">
        <label className="admin-label" style={{ margin: 0 }}>
          Semaine du
        </label>
        <input
          className="admin-input"
          type="date"
          style={{ maxWidth: 160 }}
          value={weekAnchor}
          onChange={(e) => setWeekAnchor(e.target.value)}
        />
        <button type="button" className="btn btn-secondary" onClick={load}>
          Actualiser
        </button>
      </div>

      <form className="admin-form-card" onSubmit={createSlot}>
        <h2>Nouveau créneau</h2>
        <div className="admin-form-row cols-2">
          <div>
            <label className="admin-label">Zone</label>
            <input
              className="admin-input"
              value={form.zone}
              onChange={(e) => setForm((f) => ({ ...f, zone: e.target.value }))}
              placeholder="Ex. Bloc A — Sanitaires"
              required
            />
          </div>
          <div>
            <label className="admin-label">Lieu précis</label>
            <input
              className="admin-input"
              value={form.location}
              onChange={(e) => setForm((f) => ({ ...f, location: e.target.value }))}
              placeholder="Étage, couloir…"
            />
          </div>
        </div>
        <div className="admin-form-row cols-2">
          <div>
            <label className="admin-label">Date</label>
            <input
              className="admin-input"
              type="date"
              value={form.slotDate}
              onChange={(e) => setForm((f) => ({ ...f, slotDate: e.target.value }))}
              required
            />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            <div>
              <label className="admin-label">Début</label>
              <input
                className="admin-input"
                type="time"
                value={form.startTime}
                onChange={(e) => setForm((f) => ({ ...f, startTime: e.target.value }))}
              />
            </div>
            <div>
              <label className="admin-label">Fin</label>
              <input
                className="admin-input"
                type="time"
                value={form.endTime}
                onChange={(e) => setForm((f) => ({ ...f, endTime: e.target.value }))}
              />
            </div>
          </div>
        </div>
        <div className="admin-form-row">
          <div>
            <label className="admin-label">Résident assigné (optionnel)</label>
            <select
              className="admin-select"
              value={form.residentId}
              onChange={(e) => setForm((f) => ({ ...f, residentId: e.target.value }))}
            >
              <option value="">— Libre —</option>
              {residentList.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.firstName} {u.lastName} ({u.matricule})
                </option>
              ))}
            </select>
          </div>
        </div>
        <button type="submit" className="btn btn-primary" disabled={saving}>
          {saving ? '…' : 'Créer le créneau'}
        </button>
      </form>

      {loading ? (
        <p className="admin-muted">Chargement…</p>
      ) : (
        dayLabels.map((dateStr) => (
          <div key={dateStr} className="admin-form-card" style={{ padding: 12 }}>
            <h3 style={{ margin: '0 0 10px', fontSize: 15 }}>
              {new Date(dateStr + 'T12:00:00').toLocaleDateString('fr-FR', {
                weekday: 'long',
                day: 'numeric',
                month: 'long',
              })}
            </h3>
            {(slotsByDate[dateStr] || []).length === 0 ? (
              <p className="admin-muted" style={{ margin: 0 }}>
                Aucun créneau.
              </p>
            ) : (
              <div className="admin-table-wrap" style={{ margin: 0 }}>
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Horaire</th>
                      <th>Zone / lieu</th>
                      <th>Résident</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {(slotsByDate[dateStr] || []).map((s) => (
                      <tr key={s.id}>
                        <td>
                          {String(s.startTime).slice(0, 5)} – {String(s.endTime).slice(0, 5)}
                        </td>
                        <td>
                          <strong>{s.zone}</strong>
                          {s.location && <div className="admin-muted">{s.location}</div>}
                        </td>
                        <td>
                          <select
                            className="admin-select"
                            style={{ fontSize: 13, padding: '8px 10px' }}
                            value={s.residentId || ''}
                            onChange={(e) => assignResident(s.id, e.target.value)}
                          >
                            <option value="">— Libre —</option>
                            {residentList.map((u) => (
                              <option key={u.id} value={u.id}>
                                {u.firstName} {u.lastName}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td>
                          <button type="button" className="btn btn-danger" style={{ padding: '6px 12px', fontSize: 12 }} onClick={() => deleteSlot(s.id)}>
                            Supprimer
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        ))
      )}
    </div>
  );
}
