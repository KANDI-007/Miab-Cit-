import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { auth } from '../api/client';

const UCAO_BLUE = '#2D4696';
const UCAO_RED = '#962128';

export default function ResetPassword() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [token, setToken] = useState('');
  const [password, setPassword] = useState('');
  const [password2, setPassword2] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    const t = searchParams.get('token');
    if (t) setToken(t);
  }, [searchParams]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (password.length < 8) {
      setError('Le mot de passe doit contenir au moins 8 caractères.');
      return;
    }
    if (password !== password2) {
      setError('Les mots de passe ne correspondent pas.');
      return;
    }
    if (!token.trim()) {
      setError('Collez le jeton reçu après « mot de passe oublié » (mode dev).');
      return;
    }
    setLoading(true);
    try {
      await auth.resetPassword(token.trim(), password);
      setSuccess(true);
      setTimeout(() => navigate('/login', { replace: true }), 2000);
    } catch (err) {
      setError(err.message || 'Réinitialisation impossible');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page macite-dotted-bg">
      <div className="login-bg" aria-hidden />
      <div className="login-card">
        <div className="login-header">
          <img src="/logo.png" alt="MaCité+" className="login-logo" />
          <h1>Nouveau mot de passe</h1>
          <p>Saisissez le jeton (fourni en développement après la demande) puis votre nouveau mot de passe.</p>
        </div>

        {success ? (
          <p className="success-msg">Mot de passe mis à jour. Redirection vers la connexion…</p>
        ) : (
          <form onSubmit={handleSubmit} className="login-form">
            <div className="form-group">
              <label>Jeton de réinitialisation</label>
              <input
                type="text"
                placeholder="Collez le jeton ici"
                value={token}
                onChange={(e) => setToken(e.target.value)}
                autoComplete="off"
              />
            </div>
            <div className="form-group form-group-pwd">
              <label>Nouveau mot de passe</label>
              <input
                type={showPwd ? 'text' : 'password'}
                placeholder="Au moins 8 caractères"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="new-password"
                required
                minLength={8}
              />
              <button type="button" className="toggle-pwd" onClick={() => setShowPwd((v) => !v)} aria-label="Afficher">
                {showPwd ? '🙈' : '👁'}
              </button>
            </div>
            <div className="form-group">
              <label>Confirmer</label>
              <input
                type={showPwd ? 'text' : 'password'}
                placeholder="Répétez le mot de passe"
                value={password2}
                onChange={(e) => setPassword2(e.target.value)}
                autoComplete="new-password"
                required
                minLength={8}
              />
            </div>
            {error && <p className="error-msg">{error}</p>}
            <button type="submit" className="btn btn-primary full-width btn-login" disabled={loading}>
              {loading ? 'Enregistrement...' : 'Enregistrer'}
            </button>
          </form>
        )}

        <p className="forgot-link">
          <Link to="/login">Connexion</Link>
          {' · '}
          <Link to="/forgot-password">Mot de passe oublié</Link>
        </p>
        <p className="footer-ucao">UCAO · UUT</p>
      </div>

      <style>{`
        .login-page {
          min-height: 100vh;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 24px;
          position: relative;
        }
        .login-bg {
          display: none;
        }
        .login-card {
          position: relative;
          z-index: 1;
          max-width: 400px;
          width: 100%;
          background: rgba(255, 255, 255, 0.98);
          border-radius: 20px;
          padding: 32px 28px;
          box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.4);
          font-family: 'Times New Roman', Times, Georgia, serif;
        }
        .login-header { text-align: center; margin-bottom: 28px; }
        .login-logo {
          width: 160px;
          max-height: 82px;
          object-fit: contain;
          margin: 0 auto 20px;
          display: block;
        }
        .login-header h1 {
          font-size: 22px;
          font-weight: 700;
          color: ${UCAO_BLUE};
          margin: 0 0 8px 0;
        }
        .login-header p {
          color: var(--text-muted);
          font-size: 14px;
          margin: 0;
          line-height: 1.4;
        }
        .login-form .form-group { margin-bottom: 18px; position: relative; }
        .login-form .form-group label {
          display: block;
          font-size: 13px;
          font-weight: 600;
          margin-bottom: 8px;
        }
        .login-form .form-group input {
          width: 100%;
          padding: 14px 16px;
          border-radius: 12px;
          border: 1px solid var(--border);
          font-size: 15px;
          box-sizing: border-box;
        }
        .form-group-pwd input { padding-right: 48px; }
        .toggle-pwd {
          position: absolute;
          right: 12px;
          bottom: 10px;
          background: none;
          border: none;
          font-size: 18px;
          cursor: pointer;
          opacity: 0.7;
        }
        .error-msg {
          color: var(--error);
          font-size: 14px;
          margin-bottom: 12px;
          padding: 10px 12px;
          background: #fef2f2;
          border-radius: 10px;
        }
        .success-msg {
          color: var(--success);
          font-size: 15px;
          padding: 12px;
          background: #ecfdf5;
          border-radius: 10px;
          text-align: center;
        }
        .btn-login {
          width: 100%;
          padding: 14px 20px;
          font-size: 16px;
          font-weight: 600;
          border-radius: 12px;
          background: linear-gradient(135deg, ${UCAO_BLUE}, #3d5aab);
          color: #fff;
          margin-top: 8px;
          border: none;
          cursor: pointer;
        }
        .btn-login:disabled { opacity: 0.8; cursor: not-allowed; }
        .forgot-link { margin-top: 18px; text-align: center; }
        .forgot-link a { color: ${UCAO_RED}; font-size: 14px; text-decoration: none; }
        .forgot-link a:hover { text-decoration: underline; }
        .footer-ucao {
          margin-top: 20px;
          font-size: 12px;
          color: var(--text-muted);
          text-align: center;
        }
      `}</style>
    </div>
  );
}
