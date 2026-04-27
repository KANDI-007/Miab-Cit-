import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { auth } from '../api/client';

const UCAO_BLUE = '#2D4696';
const UCAO_RED = '#962128';

export default function ForgotPassword() {
  const [login, setLogin] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  const [devToken, setDevToken] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setDevToken('');
    setLoading(true);
    try {
      const res = await auth.forgotPassword(login.trim());
      setDone(true);
      if (res?.devResetToken) setDevToken(res.devResetToken);
    } catch (err) {
      setError(err.message || 'Impossible d’envoyer la demande');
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
          <h1>Mot de passe oublié</h1>
          <p>Indiquez votre matricule ou votre email. Si le compte existe, vous pourrez réinitialiser votre mot de passe.</p>
        </div>

        {!done ? (
          <form onSubmit={handleSubmit} className="login-form">
            <div className="form-group">
              <label>Identifiant</label>
              <input
                type="text"
                placeholder="Matricule ou email"
                value={login}
                onChange={(e) => setLogin(e.target.value)}
                autoComplete="username"
                required
              />
            </div>
            {error && <p className="error-msg">{error}</p>}
            <button type="submit" className="btn btn-primary full-width btn-login" disabled={loading}>
              {loading ? 'Envoi...' : 'Continuer'}
            </button>
          </form>
        ) : (
          <div className="login-form">
            <p style={{ fontSize: 15, lineHeight: 1.5, marginBottom: 16 }}>
              Si un compte correspond, la réinitialisation est possible. En production, un lien serait envoyé par email.
            </p>
            {devToken && (
              <div
                style={{
                  fontSize: 12,
                  padding: 12,
                  background: '#f0f4ff',
                  borderRadius: 10,
                  marginBottom: 16,
                  wordBreak: 'break-all',
                  fontFamily: 'ui-monospace, monospace',
                }}
              >
                <strong>Mode développement</strong> — jeton (à utiliser sur la page « Nouveau mot de passe ») :<br />
                {devToken}
              </div>
            )}
            <Link
              to={devToken ? `/reset-password?token=${encodeURIComponent(devToken)}` : '/reset-password'}
              className="btn btn-primary full-width btn-login"
              style={{ display: 'block', textAlign: 'center', textDecoration: 'none' }}
            >
              Définir un nouveau mot de passe
            </Link>
          </div>
        )}

        <p className="forgot-link">
          <Link to="/login">Retour à la connexion</Link>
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
          overflow-x: hidden;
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
        .login-form .form-group { margin-bottom: 18px; }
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
        }
        .error-msg {
          color: var(--error);
          font-size: 14px;
          margin-bottom: 12px;
          padding: 10px 12px;
          background: #fef2f2;
          border-radius: 10px;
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
        .forgot-link a { color: ${UCAO_RED}; font-size: 14px; font-weight: 500; text-decoration: none; }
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
