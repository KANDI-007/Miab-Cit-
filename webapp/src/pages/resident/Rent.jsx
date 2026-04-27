import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { rent } from '../../api/client';
import { useAuth } from '../../context/AuthContext';

const DEMO_KEY = 'macite_demo_user';
const MONTHS = ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'];

function getDemoRentPayload() {
  const now = new Date();
  const payments = [];
  for (let i = 0; i < 12; i++) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const pm = d.getMonth() + 1;
    const py = d.getFullYear();
    let status = 'paid';
    if (i === 0) status = 'unpaid';
    else if (i === 2) status = 'pending_verification';
    payments.push({
      id: `demo-${py}-${pm}`,
      periodMonth: pm,
      periodYear: py,
      period: `${py}-${String(pm).padStart(2, '0')}`,
      amountCfa: 15000,
      status,
      dueDate: `${py}-${String(pm).padStart(2, '0')}-28`,
      paidAt: status === 'paid' ? new Date().toISOString() : null,
      proofUrl: null,
      paymentMethod: status === 'paid' ? 'mixx' : null,
      verifiedAt: null,
    });
  }
  return { payments, defaultAmountCfa: 15000, currentPeriod: payments[0], nextDueDate: null };
}

function applyDemoPaidFromSession(payments) {
  const raw = sessionStorage.getItem('macite_demo_rent_paid');
  if (!raw) return payments;
  try {
    const { periodMonth, periodYear } = JSON.parse(raw);
    return payments.map((p) =>
      p.periodMonth === periodMonth && p.periodYear === periodYear
        ? { ...p, status: 'paid', paidAt: new Date().toISOString(), paymentMethod: 'mixx' }
        : p
    );
  } catch {
    return payments;
  }
}

function statusLabel(status) {
  if (status === 'paid') return 'Payé';
  if (status === 'pending_verification') return 'Reçu en attente';
  if (status === 'partial') return 'Partiel';
  return 'À payer';
}

export default function Rent() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [proofBusy, setProofBusy] = useState(null);
  const [msg, setMsg] = useState('');

  const load = useCallback(() => {
    if (localStorage.getItem(DEMO_KEY)) {
      let payload = getDemoRentPayload();
      payload = { ...payload, payments: applyDemoPaidFromSession(payload.payments) };
      setData(payload);
      setLoading(false);
      return;
    }
    setLoading(true);
    rent
      .me()
      .then(setData)
      .catch(() => setData({ payments: [], defaultAmountCfa: 15000 }))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const defaultAmount = data?.defaultAmountCfa ?? 15000;
  const payments = useMemo(() => {
    const list = data?.payments || [];
    return [...list].sort((a, b) => {
      if (a.periodYear !== b.periodYear) return b.periodYear - a.periodYear;
      return b.periodMonth - a.periodMonth;
    });
  }, [data?.payments]);

  const roomLabel = user?.room
    ? `Bloc ${user.room.bloc || ''} - N° ${user.room.number || ''}`.trim()
    : '';

  const sendProof = async (p, file) => {
    if (!file || !p.periodMonth || !p.periodYear) return;
    if (localStorage.getItem(DEMO_KEY)) {
      setMsg('Mode démo : envoi simulé. Connectez-vous avec un compte réel pour envoyer un vrai reçu.');
      return;
    }
    setProofBusy(p.id);
    setMsg('');
    try {
      const fd = new FormData();
      fd.append('periodMonth', String(p.periodMonth));
      fd.append('periodYear', String(p.periodYear));
      fd.append('proof', file, file.name);
      await rent.uploadProof(fd);
      setMsg('Reçu envoyé. Un administrateur validera votre paiement.');
      load();
    } catch (e) {
      setMsg(e.message || 'Envoi impossible');
    } finally {
      setProofBusy(null);
    }
  };

  const goPay = (p) => {
    navigate('/rent/payer', {
      state: {
        periodMonth: p.periodMonth,
        periodYear: p.periodYear,
        amountCfa: p.amountCfa || defaultAmount,
      },
    });
  };

  if (loading) {
    return (
      <div className="rent-page">
        <div className="rent-loading">
          <i className="bi bi-arrow-repeat" aria-hidden></i>
          <p>Chargement...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="rent-page">
      <header className="rent-header">
        <button type="button" className="rent-back" onClick={() => navigate(-1)} aria-label="Retour">
          <i className="bi bi-chevron-left"></i>
        </button>
        <div className="rent-header-title-wrap">
          <h1 className="rent-header-title">Mes factures</h1>
          <p className="rent-header-sub">Loyer mensuel · {defaultAmount.toLocaleString('fr-FR')} FCFA</p>
          <p className="rent-header-sub-bold">UCAO UUT · Miabé Cité</p>
        </div>
        <span className="rent-header-spacer" aria-hidden />
      </header>

      <main className="rent-main">
        {msg && (
          <p style={{ padding: '0 4px 12px', fontSize: 14, color: 'var(--ucao-blue)', fontWeight: 600 }}>{msg}</p>
        )}

        {roomLabel && (
          <section className="rent-card rent-card-invoice" style={{ marginBottom: 16 }}>
            <div className="rent-room">
              <span className="rent-room-icon" aria-hidden>
                <i className="bi bi-building"></i>
              </span>
              <div>
                <span className="rent-card-label">Chambre</span>
                <p className="rent-room-value">{roomLabel}</p>
              </div>
            </div>
          </section>
        )}

        <h2 className="rent-calendar-title">Loyers par mois</h2>
        <p className="rent-form-hint" style={{ marginTop: -4, marginBottom: 12 }}>
          Chaque mois : {defaultAmount.toLocaleString('fr-FR')} FCFA. Règle en ligne ou envoie ton reçu si tu as payé autrement
          (espèces, virement…).
        </p>

        <div className="rent-month-grid">
          {payments.map((p) => {
            const paid = p.status === 'paid';
            const pending = p.status === 'pending_verification';
            const cardClass = paid ? 'is-paid' : pending ? 'is-pending' : 'is-unpaid';
            return (
              <div key={p.id} className={`rent-month-card ${cardClass}`}>
                <div>
                  <div className="rent-month-label">
                    {MONTHS[(p.periodMonth || 1) - 1]} {p.periodYear}
                  </div>
                  <div className="rent-month-amount">{(p.amountCfa || defaultAmount).toLocaleString('fr-FR')} FCFA</div>
                </div>
                <span
                  className={`rent-badge rent-badge-status ${paid ? 'paid' : pending ? 'partial' : 'unpaid'}`}
                  style={{ alignSelf: 'flex-start' }}
                >
                  {statusLabel(p.status)}
                </span>

                <div className="rent-month-actions">
                  {paid && (
                    <p className="rent-form-hint" style={{ margin: 0 }}>
                      {p.paidAt && <>Réglé le {new Date(p.paidAt).toLocaleDateString('fr-FR')}</>}
                      {p.paymentMethod && ` · ${p.paymentMethod}`}
                    </p>
                  )}
                  {pending && (
                    <p className="rent-form-hint" style={{ margin: 0 }}>
                      Ton reçu est chez l’administration. Tu seras notifié après validation.
                    </p>
                  )}
                  {!paid && !pending && (
                    <>
                      <button type="button" className="btn btn-primary" onClick={() => goPay(p)}>
                        Payer en ligne
                      </button>
                      <div className="rent-proof-form">
                        <label className="rent-form-label">Déjà payé ? Envoie une photo ou PDF du reçu</label>
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/gif,image/webp,application/pdf"
                          disabled={proofBusy === p.id}
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            e.target.value = '';
                            if (f) sendProof(p, f);
                          }}
                        />
                      </div>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {payments.length === 0 && (
          <section className="rent-card rent-card-invoice">
            <p className="rent-no-data">Aucune période de loyer pour le moment.</p>
          </section>
        )}

        <footer className="rent-footer">
          <div className="rent-secure-badge">
            <i className="bi bi-check-circle-fill" aria-hidden></i>
            <span>Paiements et reçus traités de façon sécurisée</span>
          </div>
        </footer>
      </main>
    </div>
  );
}
