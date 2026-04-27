import React from 'react';
import { useAuth } from '../../context/AuthContext';

export default function AdminSettings() {
  const { user } = useAuth();

  return (
    <div className="admin-main">
      <h1 className="admin-page-title">Réglages</h1>
      <p className="admin-page-sub">Préférences administration (notifications à brancher côté serveur).</p>
      <div className="card" style={{ marginBottom: 12 }}>
        <p style={{ fontWeight: 600 }}>Compte</p>
        <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>{user?.firstName} {user?.lastName}</p>
      </div>
      <div className="card" style={{ marginBottom: 12 }}>
        <p style={{ fontWeight: 600 }}>Notifications</p>
        <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>Gérer les préférences de notification</p>
      </div>
      <div className="card">
        <p style={{ fontWeight: 600 }}>À propos</p>
        <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>MaCité+ Admin • UCAO UUT • v1.0</p>
      </div>
    </div>
  );
}
