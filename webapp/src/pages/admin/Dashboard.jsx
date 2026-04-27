import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { dashboard } from '../../api/client';

function mergeTrends(complaintsByMonth = [], rentPaidByMonth = []) {
  const keys = new Set([
    ...complaintsByMonth.map((x) => x.month),
    ...rentPaidByMonth.map((x) => x.month),
  ]);
  return [...keys]
    .sort()
    .map((m) => ({
      mois: m,
      label: m.length >= 7 ? `${m.slice(5, 7)}/${m.slice(2, 4)}` : m,
      Plaintes: complaintsByMonth.find((x) => x.month === m)?.count ?? 0,
      Paiements: rentPaidByMonth.find((x) => x.month === m)?.count ?? 0,
    }));
}

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([dashboard.stats(), dashboard.activities()])
      .then(([s, a]) => {
        setStats(s || {});
        setActivities(Array.isArray(a?.activities) ? a.activities : []);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const chartData = useMemo(
    () => mergeTrends(stats?.trends?.complaintsByMonth, stats?.trends?.rentPaidByMonth),
    [stats?.trends]
  );

  if (loading) {
    return (
      <div className="admin-main">
        <p className="admin-muted" style={{ textAlign: 'center', padding: 32 }}>
          Chargement du tableau de bord…
        </p>
      </div>
    );
  }

  return (
    <div className="admin-main">
      <h1 className="admin-page-title">Tableau de bord</h1>
      <p className="admin-page-sub">Vue d’ensemble de la cité · synchronisée avec les modules résidents</p>

      <div className="admin-quick-links">
        <Link to="/admin/news" className="admin-chip-link">
          <i className="bi bi-megaphone" /> Actus & événements
        </Link>
        <Link to="/admin/study" className="admin-chip-link">
          <i className="bi bi-journal-bookmark" /> Cours & ressources
        </Link>
        <Link to="/admin/planning" className="admin-chip-link">
          <i className="bi bi-calendar3" /> Planning
        </Link>
      </div>

      <div className="admin-stat-grid">
        <div className="admin-stat-card admin-stat-card--accent">
          <p className="admin-stat-label">Résidents actifs</p>
          <p className="admin-stat-value">{stats?.totalResidents ?? 0}</p>
        </div>
        <div className="admin-stat-card">
          <p className="admin-stat-label">Présence / Absence</p>
          <p className="admin-stat-value" style={{ fontSize: 22 }}>
            {stats?.presence?.present ?? 0}{' '}
            <span style={{ opacity: 0.5, fontWeight: 600 }}>/</span> {stats?.presence?.absent ?? 0}
          </p>
        </div>
        <div className="admin-stat-card admin-stat-card--warn">
          <p className="admin-stat-label">Plaintes à traiter</p>
          <p className="admin-stat-value">{stats?.newComplaints ?? 0}</p>
        </div>
        <div className="admin-stat-card admin-stat-card--warn">
          <p className="admin-stat-label">Loyers en retard</p>
          <p className="admin-stat-value">{stats?.unpaidRent ?? 0}</p>
        </div>
      </div>

      <div className="admin-chart-card">
        <h2 className="admin-chart-title">Plaintes enregistrées (6 mois)</h2>
        <div className="admin-chart-h">
          {chartData.length === 0 ? (
            <p className="admin-muted" style={{ padding: 24, textAlign: 'center' }}>
              Pas encore de données sur la période.
            </p>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorPlaintes" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#c0392b" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#c0392b" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.06)" />
                <XAxis dataKey="label" tick={{ fontSize: 11 }} stroke="var(--text-muted)" />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} stroke="var(--text-muted)" />
                <Tooltip
                  contentStyle={{ borderRadius: 12, border: 'none', boxShadow: '0 4px 20px rgba(0,0,0,0.1)' }}
                />
                <Area
                  type="monotone"
                  dataKey="Plaintes"
                  stroke="#c0392b"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#colorPlaintes)"
                />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      <div className="admin-chart-card">
        <h2 className="admin-chart-title">Paiements de loyers enregistrés (6 mois)</h2>
        <div className="admin-chart-h">
          {chartData.length === 0 ? (
            <p className="admin-muted" style={{ padding: 24, textAlign: 'center' }}>
              Pas encore de données sur la période.
            </p>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorLoyers" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2D4696" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#2D4696" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.06)" />
                <XAxis dataKey="label" tick={{ fontSize: 11 }} stroke="var(--text-muted)" />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} stroke="var(--text-muted)" />
                <Tooltip
                  contentStyle={{ borderRadius: 12, border: 'none', boxShadow: '0 4px 20px rgba(0,0,0,0.1)' }}
                />
                <Area
                  type="monotone"
                  dataKey="Paiements"
                  stroke="#2D4696"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#colorLoyers)"
                />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      <h2 className="admin-feed-title">Activité récente</h2>
      {activities.length === 0 ? (
        <p className="admin-muted">Aucune activité récente.</p>
      ) : (
        activities.map((a, i) => (
          <div key={`${a.type}-${a.id}-${i}`} className="admin-feed-item">
            <h3>{a.title}</h3>
            <p>{a.subtitle}</p>
            {a.type === 'complaint' && (
              <div style={{ marginTop: 10 }}>
                <Link to="/admin/complaints" className="btn btn-primary" style={{ fontSize: 13, padding: '8px 14px' }}>
                  Traiter les plaintes
                </Link>
              </div>
            )}
          </div>
        ))
      )}
    </div>
  );
}
