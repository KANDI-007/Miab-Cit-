import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { rent } from '../../api/client';

const DEMO_KEY = 'macite_demo_user';

const METHODS = [
  { id: 'mixx', label: 'Moov Money / Mixx', icon: 'bi-phone' },
  { id: 'moov', label: 'Moov Money', icon: 'bi-phone' },
  { id: 'tmoney', label: 'T-Money', icon: 'bi-phone' },
  { id: 'flooz', label: 'Flooz', icon: 'bi-phone' },
  { id: 'orange', label: 'Orange Money', icon: 'bi-wallet2' },
  { id: 'mtn', label: 'MTN Mobile Money', icon: 'bi-wallet2' },
  { id: 'card', label: 'Carte bancaire', icon: 'bi-credit-card-2-front' },
  { id: 'other', label: 'Autre moyen', icon: 'bi-three-dots' },
];

export default function RentPay() {
  const navigate = useNavigate();
  const { state } = useLocation();
  const { periodMonth, periodYear, amountCfa } = state || {};
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const monthNames = ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'];
  const label =
    periodMonth && periodYear ? `${monthNames[periodMonth - 1] || periodMonth} ${periodYear}` : '—';

  const handlePay = async (paymentMethod) => {
    if (!periodMonth || !periodYear) return;
    setBusy(true);
    setError('');
    try {
      if (localStorage.getItem(DEMO_KEY)) {
        sessionStorage.setItem(
          'macite_demo_rent_paid',
          JSON.stringify({ periodMonth, periodYear, paymentMethod, at: Date.now() })
        );
        navigate('/rent', { replace: true });
        return;
      }
      await rent.pay({ periodMonth, periodYear, paymentMethod });
      navigate('/rent', { replace: true });
    } catch (e) {
      setError(e.message || 'Paiement impossible');
    } finally {
      setBusy(false);
    }
  };

  if (!periodMonth || !periodYear) {
    return (
      <div className="rent-page rent-pay-page">
        <div className="rent-card rent-card-invoice" style={{ margin: 16 }}>
          <p className="rent-no-data">Période de facturation introuvable.</p>
          <button type="button" className="btn btn-primary" onClick={() => navigate('/rent')}>
            Retour aux factures
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="rent-page rent-pay-page">
      <header className="rent-header">
        <button type="button" className="rent-back" onClick={() => navigate(-1)} aria-label="Retour">
          <i className="bi bi-chevron-left"></i>
        </button>
        <div className="rent-header-title-wrap">
          <h1 className="rent-header-title">Paiement du loyer</h1>
          <p className="rent-header-sub">{label}</p>
        </div>
        <span className="rent-header-spacer" aria-hidden />
      </header>

      <main className="rent-main">
        <section className="rent-card rent-card-invoice">
          <p className="rent-card-label">Montant à régler</p>
          <p className="rent-amount">
            <strong>{(amountCfa || 15000).toLocaleString('fr-FR')}</strong> FCFA
          </p>
          <p className="rent-form-hint" style={{ marginTop: 12 }}>
            Choisis ton moyen de paiement. En environnement de démonstration, le règlement est enregistré tout de suite
            (en production, la confirmation viendra de l’opérateur ou de la banque).
          </p>
        </section>

        {error && <p style={{ color: 'var(--error)', padding: '0 16px' }}>{error}</p>}

        <section className="rent-card" style={{ padding: 16 }}>
          <h2 className="rent-payment-title" style={{ marginBottom: 4 }}>
            Moyens de paiement
          </h2>
          <div className="rent-pay-methods">
            {METHODS.map((m) => (
              <button
                key={m.id}
                type="button"
                className="rent-pay-method"
                disabled={busy}
                onClick={() => handlePay(m.id)}
              >
                <i className={`bi ${m.icon}`} aria-hidden />
                <span>{m.label}</span>
              </button>
            ))}
          </div>
        </section>

        <footer className="rent-footer">
          <div className="rent-secure-badge">
            <i className="bi bi-shield-lock-fill" aria-hidden></i>
            <span>Connexion sécurisée · Données protégées</span>
          </div>
        </footer>
      </main>
    </div>
  );
}
