import React, { useState, useEffect } from 'react';
import { rent } from '../../api/client';
import { resolveApiUrl } from '../../utils/resolveApiUrl';

const MONTHS = ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'];

const FILTERS = [
  { value: 'unpaid', label: 'Impayés' },
  { value: 'pending_verification', label: 'Reçus à valider' },
  { value: 'paid', label: 'Payés' },
  { value: 'partial', label: 'Partiels' },
];

export default function AdminRent() {
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('unpaid');

  useEffect(() => {
    setLoading(true);
    rent
      .list({ status: filter })
      .then((r) => setPayments(r.payments || []))
      .catch(() => setPayments([]))
      .finally(() => setLoading(false));
  }, [filter]);

  const validateReceipt = async (id) => {
    try {
      await rent.update(id, { status: 'paid' });
      setPayments((prev) => prev.filter((p) => p.id !== id));
    } catch (_) {}
  };

  const rejectReceipt = async (id) => {
    if (!window.confirm('Refuser ce reçu ? Le résident pourra en envoyer un autre.')) return;
    try {
      await rent.update(id, { rejectProof: true });
      setPayments((prev) => prev.filter((p) => p.id !== id));
    } catch (_) {}
  };

  const markPaidManual = async (id) => {
    try {
      await rent.update(id, { status: 'paid' });
      setPayments((prev) => prev.map((p) => (p.id === id ? { ...p, status: 'paid' } : p)));
    } catch (_) {}
  };

  return (
    <div className="admin-main">
      <h1 className="admin-page-title">Loyers</h1>
      <p className="admin-page-sub">
        15 000 FCFA / mois · synchronisé avec l’app résident. Validez les reçus scannés ou marquez un paiement reçu
        autrement.
      </p>
      <div className="admin-toolbar" style={{ flexWrap: 'wrap' }}>
        {FILTERS.map((f) => (
          <button
            key={f.value}
            type="button"
            className={'btn ' + (filter === f.value ? 'btn-primary' : 'btn-secondary')}
            onClick={() => setFilter(f.value)}
          >
            {f.label}
          </button>
        ))}
      </div>
      {loading ? (
        <p className="admin-muted">Chargement…</p>
      ) : payments.length === 0 ? (
        <p className="admin-muted">Aucun enregistrement pour ce filtre.</p>
      ) : (
        <ul style={{ listStyle: 'none', padding: 0 }}>
          {payments.map((p) => (
            <li key={p.id} className="card" style={{ marginBottom: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
                <div style={{ flex: 1, minWidth: 200 }}>
                  <p style={{ fontWeight: 700, margin: '0 0 6px' }}>
                    {p.residentName}{' '}
                    <span className="admin-muted" style={{ fontWeight: 500 }}>
                      {p.matricule}
                    </span>
                  </p>
                  <p style={{ fontSize: 13, color: 'var(--text-muted)', margin: 0 }}>
                    {p.roomLabel} — {MONTHS[p.periodMonth - 1]} {p.periodYear} —{' '}
                    <strong>{(p.amountCfa || 0).toLocaleString('fr-FR')} FCFA</strong>
                  </p>
                  <p style={{ marginTop: 8 }}>
                    <span
                      className={
                        'badge ' +
                        (p.status === 'paid'
                          ? 'badge-success'
                          : p.status === 'pending_verification'
                            ? 'badge-warning'
                            : 'badge-error')
                      }
                    >
                      {p.status}
                    </span>
                  </p>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8, alignItems: 'stretch' }}>
                  {p.proofUrl && (
                    <a
                      href={resolveApiUrl(p.proofUrl)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-secondary"
                      style={{ fontSize: 13 }}
                    >
                      Voir le reçu
                    </a>
                  )}
                  {p.status === 'pending_verification' && (
                    <>
                      <button type="button" className="btn btn-primary" onClick={() => validateReceipt(p.id)}>
                        Valider le paiement
                      </button>
                      <button type="button" className="btn btn-danger" onClick={() => rejectReceipt(p.id)}>
                        Refuser le reçu
                      </button>
                    </>
                  )}
                  {p.status !== 'paid' && p.status !== 'pending_verification' && (
                    <button type="button" className="btn btn-primary" onClick={() => markPaidManual(p.id)}>
                      Marquer payé (hors ligne)
                    </button>
                  )}
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
