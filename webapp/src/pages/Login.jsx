import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { GoogleLogin } from '@react-oauth/google';
import { useAuth } from '../context/AuthContext';
import { DEMO_ACCOUNTS } from '../config/demoAccounts';
import './authShared.css';

const hasGoogle = Boolean(import.meta.env.VITE_GOOGLE_CLIENT_ID);

export default function Login() {
  const [login, setLogin] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showDemo, setShowDemo] = useState(false);
  const { login: doLogin, loginWithGoogle } = useAuth();
  const navigate = useNavigate();

  const fillDemo = (loginId, pwd) => {
    setLogin(loginId);
    setPassword(pwd);
    setShowDemo(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const user = await doLogin(login.trim(), password);
      if (user.role === 'resident') navigate('/', { replace: true });
      else navigate('/admin', { replace: true });
    } catch (err) {
      setError(err.message || 'Identifiant ou mot de passe incorrect');
    } finally {
      setLoading(false);
    }
  };

  const onGoogleSuccess = async (credentialResponse) => {
    setError('');
    const cred = credentialResponse.credential;
    if (!cred) {
      setError('Réponse Google incomplète');
      return;
    }
    setLoading(true);
    try {
      const user = await loginWithGoogle(cred);
      if (user.role === 'resident') navigate('/', { replace: true });
      else navigate('/admin', { replace: true });
    } catch (err) {
      setError(err.message || 'Connexion Google impossible');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page macite-dotted-bg">
      <div className="auth-card">
        <div className="auth-header">
          <img src="/logo.png" alt="MaCité+" className="auth-logo" />
          <h1>Bienvenue sur MaCité+</h1>
          <p>Connectez-vous pour accéder à votre espace</p>
        </div>

        {hasGoogle && (
          <>
            <div className="auth-google-wrap">
              <GoogleLogin
                text="continue_with"
                shape="rectangular"
                size="large"
                width="320"
                locale="fr"
                onSuccess={onGoogleSuccess}
                onError={() => setError('Connexion Google annulée ou erreur')}
              />
            </div>
            <div className="auth-divider">ou avec identifiant</div>
          </>
        )}

        <form onSubmit={handleSubmit} className="auth-form">
          <div className="form-group">
            <label htmlFor="login-id">Identifiant</label>
            <input
              id="login-id"
              type="text"
              placeholder="Matricule ou email"
              value={login}
              onChange={(e) => setLogin(e.target.value)}
              autoComplete="username"
              required
            />
          </div>
          <div className="form-group form-group-pwd">
            <label htmlFor="login-pwd">Mot de passe</label>
            <input
              id="login-pwd"
              type={showPassword ? 'text' : 'password'}
              placeholder="Mot de passe"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              required
            />
            <button
              type="button"
              className="auth-toggle-pwd"
              onClick={() => setShowPassword(!showPassword)}
              aria-label={showPassword ? 'Masquer' : 'Afficher'}
            >
              {showPassword ? '🙈' : '👁'}
            </button>
          </div>
          {error && <p className="auth-error">{error}</p>}
          <button type="submit" className="auth-submit" disabled={loading}>
            {loading ? 'Connexion…' : 'Se connecter'}
          </button>
        </form>

        <p className="auth-footer-links" style={{ marginTop: 16 }}>
          <Link to="/forgot-password">Mot de passe oublié ?</Link>
          {' · '}
          <Link to="/register">Créer un compte</Link>
        </p>

        <div className="demo-accounts" style={{ marginTop: 20, paddingTop: 18, borderTop: '1px solid var(--border)' }}>
          <button type="button" className="demo-toggle" onClick={() => setShowDemo(!showDemo)}>
            {showDemo ? 'Masquer' : 'Afficher'} les comptes de démo
          </button>
          {showDemo && (
            <div className="demo-list">
              <p className="demo-title">Identifiants de test (sans backend API) :</p>
              {DEMO_ACCOUNTS.map((a) => (
                <button key={a.role} type="button" className="demo-item" onClick={() => fillDemo(a.login, a.password)}>
                  <span className="demo-role">{a.label}</span>
                  <span className="demo-creds">
                    {a.login} / {a.password}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        <p className="auth-footer-links" style={{ marginTop: 16, fontSize: 13 }}>
          Besoin d’aide ? <span style={{ color: 'var(--ucao-blue)' }}>Contactez le concierge</span>
        </p>
        <p className="auth-ucao">UCAO · UUT</p>
      </div>

      <style>{`
        .demo-toggle {
          background: none;
          border: none;
          color: var(--ucao-blue);
          cursor: pointer;
          font-size: 13px;
          font-weight: 500;
          font-family: inherit;
        }
        .demo-toggle:hover { text-decoration: underline; }
        .demo-list { margin-top: 14px; text-align: left; }
        .demo-title { font-size: 12px; color: var(--text-muted); margin-bottom: 10px; }
        .demo-item {
          display: block;
          width: 100%;
          padding: 12px 14px;
          margin-bottom: 8px;
          text-align: left;
          background: #f3f4f6;
          border: 1px solid var(--border);
          border-radius: 10px;
          cursor: pointer;
          font-size: 13px;
          font-family: inherit;
          transition: background 0.2s, border-color 0.2s;
        }
        .demo-item:hover {
          background: #e8eaef;
          border-color: var(--ucao-blue);
        }
        .demo-role { font-weight: 600; display: block; margin-bottom: 4px; color: var(--text); }
        .demo-creds { font-size: 11px; color: var(--text-muted); font-family: ui-monospace, monospace; }
      `}</style>
    </div>
  );
}
