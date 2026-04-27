import React from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import '../styles/admin.css';

export default function AdminLayout() {
  const navigate = useNavigate();
  const { logout } = useAuth();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="app-shell">
      <header className="app-header">
        <NavLink to="/admin" className="header-brand" aria-label="Tableau de bord admin">
          <img className="header-logo" src="/logo.png" alt="MaCité+" width={120} height={40} decoding="async" />
          <div className="header-brand-text">
            <div className="header-title">MIABÉ CITÉ</div>
            <div className="header-subtitle">ADMIN · UCAO UUT</div>
          </div>
        </NavLink>
        <div className="header-actions">
        <button type="button" onClick={handleLogout} aria-label="Déconnexion">
          <i className="bi bi-box-arrow-right"></i>
        </button>
      </div>
      </header>
      <main className="app-main app-main--admin">
        <Outlet />
      </main>
      <nav className="nav-bottom nav-bottom-admin" aria-label="Navigation administration">
        <NavLink to="/admin" end className={({ isActive }) => (isActive ? 'active' : '')}>
          <i className="bi bi-grid-1x2"></i>
          <span>Accueil</span>
        </NavLink>
        <NavLink to="/admin/news" className={({ isActive }) => (isActive ? 'active' : '')}>
          <i className="bi bi-megaphone"></i>
          <span>Actus</span>
        </NavLink>
        <NavLink to="/admin/study" className={({ isActive }) => (isActive ? 'active' : '')}>
          <i className="bi bi-journal-bookmark"></i>
          <span>Cours</span>
        </NavLink>
        <NavLink to="/admin/residents" className={({ isActive }) => (isActive ? 'active' : '')}>
          <i className="bi bi-people"></i>
          <span>Résidents</span>
        </NavLink>
        <NavLink to="/admin/rent" className={({ isActive }) => (isActive ? 'active' : '')}>
          <i className="bi bi-wallet2"></i>
          <span>Loyers</span>
        </NavLink>
        <NavLink to="/admin/complaints" className={({ isActive }) => (isActive ? 'active' : '')}>
          <i className="bi bi-exclamation-triangle"></i>
          <span>Plaintes</span>
        </NavLink>
        <NavLink to="/admin/planning" className={({ isActive }) => (isActive ? 'active' : '')}>
          <i className="bi bi-calendar3"></i>
          <span>Planning</span>
        </NavLink>
        <NavLink to="/admin/settings" className={({ isActive }) => (isActive ? 'active' : '')}>
          <i className="bi bi-gear"></i>
          <span>Réglages</span>
        </NavLink>
      </nav>
    </div>
  );
}
