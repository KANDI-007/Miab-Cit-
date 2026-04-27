import React, { useState, useEffect, useCallback } from 'react';
import { planning } from '../../api/client';

function formatTime(t) {
  if (t == null) return '';
  return String(t).slice(0, 5);
}

export default function Planning() {
  const [slots, setSlots] = useState([]);
  const [exchanges, setExchanges] = useState([]);
  const [loading, setLoading] = useState(true);
  const [remindersOn, setRemindersOn] = useState(true);

  const [exchangeModal, setExchangeModal] = useState(null); // { fromSlot } | null
  const [candidates, setCandidates] = useState([]);
  const [loadingCandidates, setLoadingCandidates] = useState(false);
  const [submittingExchange, setSubmittingExchange] = useState(false);
  const [exchangeError, setExchangeError] = useState('');
  const [exchangeSuccess, setExchangeSuccess] = useState('');

  const loadData = useCallback(async () => {
    const [s, e] = await Promise.all([planning.mySlots({}), planning.myExchanges()]);
    setSlots(Array.isArray(s) ? s : []);
    setExchanges(Array.isArray(e) ? e : []);
  }, []);

  useEffect(() => {
    loadData()
      .catch(() => {
        setSlots([]);
        setExchanges([]);
      })
      .finally(() => setLoading(false));
  }, [loadData]);

  const openExchangeModal = async (fromSlot) => {
    setExchangeError('');
    setExchangeSuccess('');
    setExchangeModal({ fromSlot });
    setCandidates([]);
    setLoadingCandidates(true);
    try {
      const list = await planning.exchangeCandidates(fromSlot.id);
      setCandidates(Array.isArray(list) ? list : []);
    } catch (err) {
      setExchangeError(err.message || 'Impossible de charger les créneaux');
      setCandidates([]);
    } finally {
      setLoadingCandidates(false);
    }
  };

  const closeExchangeModal = () => {
    setExchangeModal(null);
    setCandidates([]);
    setExchangeError('');
    setExchangeSuccess('');
    setLoadingCandidates(false);
    setSubmittingExchange(false);
  };

  const submitExchangeRequest = async (toSlotId) => {
    if (!exchangeModal?.fromSlot) return;
    setSubmittingExchange(true);
    setExchangeError('');
    setExchangeSuccess('');
    try {
      await planning.requestExchange(exchangeModal.fromSlot.id, toSlotId);
      setExchangeSuccess('Demande envoyée. En attente de la réponse du résident.');
      await loadData();
      setTimeout(closeExchangeModal, 1200);
    } catch (err) {
      setExchangeError(err.message || 'Échec de la demande');
    } finally {
      setSubmittingExchange(false);
    }
  };

  const handleAccept = async (id) => {
    try {
      await planning.acceptExchange(id);
      setExchanges((prev) => prev.filter((x) => x.id !== id));
      await loadData();
    } catch (_) {}
  };
  const handleRefuse = async (id) => {
    try {
      await planning.refuseExchange(id);
      setExchanges((prev) => prev.filter((x) => x.id !== id));
    } catch (_) {}
  };

  return (
    <>
      <h1 style={{ fontSize: 22, marginBottom: 16 }}>Mon Planning</h1>
      <p style={{ color: 'var(--text-muted)', fontSize: 14, marginBottom: 20 }}>UCAO UUT Planning</p>
      <div className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <div>
          <p style={{ fontWeight: 600 }}>Rappels de maintenance</p>
          <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>Notifications pour mes créneaux</p>
        </div>
        <button className={'btn ' + (remindersOn ? 'btn-primary' : 'btn-secondary')} style={{ minWidth: 48 }} onClick={() => setRemindersOn((v) => !v)}>
          {remindersOn ? 'ON' : 'OFF'}
        </button>
      </div>
      <h2 style={{ fontSize: 16, marginBottom: 12 }}>Mes Créneaux</h2>
      {loading ? (
        <p>Chargement...</p>
      ) : slots.length === 0 ? (
        <p style={{ color: 'var(--text-muted)' }}>Aucun créneau assigné.</p>
      ) : (
        slots.map((s) => (
          <div key={s.id} className="card" style={{ marginBottom: 12 }}>
            <p style={{ fontWeight: 600 }}>{s.zone}</p>
            <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>
              {s.location} • {s.slotDate} {formatTime(s.startTime)} - {formatTime(s.endTime)}
            </p>
            <button type="button" className="btn btn-secondary" style={{ marginTop: 12 }} onClick={() => openExchangeModal(s)}>
              Demander un échange
            </button>
          </div>
        ))
      )}
      {exchanges.length > 0 && (
        <>
          <h2 style={{ fontSize: 16, marginTop: 24, marginBottom: 12 }}>Échanges disponibles</h2>
          {exchanges.map((x) => (
            <div
              key={x.id}
              className="card"
              style={{ marginBottom: 8, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}
            >
              <div>
                <p style={{ fontWeight: 600 }}>{x.requesterName}</p>
                <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>
                  {x.zone} - {x.slotDate}
                </p>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button type="button" className="btn btn-primary" onClick={() => handleAccept(x.id)}>
                  Accepter
                </button>
                <button type="button" className="btn btn-secondary" onClick={() => handleRefuse(x.id)}>
                  Refuser
                </button>
              </div>
            </div>
          ))}
        </>
      )}

      {exchangeModal && (
        <div
          className="planning-exchange-overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="planning-exchange-title"
          onClick={closeExchangeModal}
          onKeyDown={(e) => e.key === 'Escape' && closeExchangeModal()}
        >
          <div className="planning-exchange-modal" onClick={(e) => e.stopPropagation()}>
            <h2 id="planning-exchange-title" style={{ fontSize: 18, marginBottom: 8 }}>
              Échanger mon créneau
            </h2>
            <p style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 16 }}>
              Votre créneau : <strong>{exchangeModal.fromSlot.zone}</strong> — {exchangeModal.fromSlot.slotDate}{' '}
              {formatTime(exchangeModal.fromSlot.startTime)} - {formatTime(exchangeModal.fromSlot.endTime)}
            </p>
            {exchangeError && (
              <p style={{ color: 'var(--error)', fontSize: 14, marginBottom: 12 }}>{exchangeError}</p>
            )}
            {exchangeSuccess && (
              <p style={{ color: 'var(--success)', fontSize: 14, marginBottom: 12 }}>{exchangeSuccess}</p>
            )}
            {loadingCandidates ? (
              <p>Chargement des créneaux disponibles...</p>
            ) : candidates.length === 0 ? (
              <p style={{ color: 'var(--text-muted)' }}>Aucun autre créneau résident disponible pour un échange.</p>
            ) : (
              <ul style={{ listStyle: 'none', maxHeight: '50vh', overflowY: 'auto' }}>
                {candidates.map((c) => (
                  <li
                    key={c.id}
                    className="card"
                    style={{
                      marginBottom: 8,
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: 8,
                    }}
                  >
                    <div>
                      <p style={{ fontWeight: 600 }}>{c.zone}</p>
                      <p style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                        {c.residentName} ({c.matricule || '—'}) — {c.slotDate} {formatTime(c.startTime)} - {formatTime(c.endTime)}
                      </p>
                    </div>
                    <button
                      type="button"
                      className="btn btn-primary"
                      disabled={submittingExchange}
                      onClick={() => submitExchangeRequest(c.id)}
                    >
                      Proposer
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <button type="button" className="btn btn-secondary" style={{ marginTop: 16, width: '100%' }} onClick={closeExchangeModal}>
              Fermer
            </button>
          </div>
        </div>
      )}

      <style>{`
        .planning-exchange-overlay {
          position: fixed;
          inset: 0;
          z-index: 200;
          background: rgba(0, 0, 0, 0.45);
          display: flex;
          align-items: flex-end;
          justify-content: center;
          padding: 16px;
          padding-bottom: calc(16px + env(safe-area-inset-bottom, 0px));
        }
        @media (min-width: 480px) {
          .planning-exchange-overlay {
            align-items: center;
          }
        }
        .planning-exchange-modal {
          background: var(--card);
          color: var(--text);
          border-radius: var(--radius-lg);
          padding: 20px;
          width: 100%;
          max-width: 420px;
          max-height: 85vh;
          overflow: hidden;
          display: flex;
          flex-direction: column;
          box-shadow: 0 20px 50px rgba(0, 0, 0, 0.25);
        }
      `}</style>
    </>
  );
}
