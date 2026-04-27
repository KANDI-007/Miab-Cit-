import React from 'react';
import { Outlet, NavLink, Link, useLocation } from 'react-router-dom';

export default function ResidentLayout() {
  const { pathname } = useLocation();
  const embedScrollLock = pathname === '/chat' || pathname === '/study/kandi';
  /* Tous les jeux sous /games/xxx (pas la liste /games) : plein cadre, sans scroll sur le main */
  const gameFullEmbed = /^\/games\/[^/]+/.test(pathname);

  return (
    <div className="app-shell">
      <header className="app-header">
        <Link to="/" className="header-brand" aria-label="Accueil MaCité+">
          <img className="header-logo" src="/logo.png" alt="MaCité+" width={120} height={40} decoding="async" />
          <div className="header-brand-text">
            <div className="header-subtitle">UCAO UUT</div>
          </div>
        </Link>
        <div className="header-actions">
          <NavLink to="/notifications" aria-label="Notifications" className="header-icon-wrap">
            <i className="bi bi-bell"></i>
            <span className="header-notif-dot" aria-hidden></span>
          </NavLink>
          <NavLink to="/profile" aria-label="Profil">
            <i className="bi bi-person-circle"></i>
          </NavLink>
        </div>
      </header>
      <main
        className={`app-main${embedScrollLock || gameFullEmbed ? ' app-main--embed-scroll' : ''}${
          gameFullEmbed ? ' app-main--game-full' : ''
        }`}
      >
        <Outlet />
      </main>
      <nav className="nav-bottom">
        <NavLink to="/" end className={({ isActive }) => (isActive ? 'active' : '')}>
          <i className="bi bi-house-door"></i>
          <span>Accueil</span>
        </NavLink>
        <NavLink to="/rent" className={({ isActive }) => (isActive ? 'active' : '')}>
          <i className="bi bi-receipt"></i>
          <span>Factures</span>
        </NavLink>
        <NavLink to="/chat" className={({ isActive }) => (isActive ? 'active' : '')}>
          <i className="bi bi-chat-dots"></i>
          <span>Chat</span>
        </NavLink>
        <NavLink to="/study" className={({ isActive }) => (isActive ? 'active' : '')}>
          <i className="bi bi-journal-bookmark"></i>
          <span>Étude</span>
        </NavLink>
        <NavLink to="/games" className={({ isActive }) => (isActive ? 'active' : '')}>
          <i className="bi bi-controller"></i>
          <span>Jeux</span>
        </NavLink>
      </nav>
    </div>
  );
}
