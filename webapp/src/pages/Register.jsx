import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { GoogleLogin } from '@react-oauth/google';
import { useAuth } from '../context/AuthContext';
import './authShared.css';

const hasGoogle = Boolean(import.meta.env.VITE_GOOGLE_CLIENT_ID);

export default function Register() {
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { register, loginWithGoogle } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (password !== confirm) {
      setError('Les mots de passe ne correspondent pas');
      return;
    }
    setLoading(true);
    try {
      const user = await register({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        email: email.trim(),
        phone: phone.trim() || undefined,
        password,
      });
      if (user.role === 'resident') navigate('/', { replace: true });
      else navigate('/admin', { replace: true });
    } catch (err) {
      setError(err.message || 'Inscription impossible');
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
          <h1>Créer un compte</h1>
          <p>Rejoignez MaCité+ avec votre email ou Google</p>
        </div>

        {hasGoogle && (
          <>
            <div className="auth-google-wrap">
              <GoogleLogin
                text="signup_with"
                shape="rectangular"
                size="large"
                width="340"
                locale="fr"
                onSuccess={onGoogleSuccess}
                onError={() => setError('Connexion Google annulée ou erreur')}
              />
            </div>
            <div className="auth-divider">ou par email</div>
          </>
        )}

        <form onSubmit={handleSubmit} className="auth-form">
          <div className="form-group">
            <label htmlFor="reg-first">Prénom</label>
            <input
              id="reg-first"
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              autoComplete="given-name"
              required
            />
          </div>
          <div className="form-group">
            <label htmlFor="reg-last">Nom</label>
            <input
              id="reg-last"
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              autoComplete="family-name"
              required
            />
          </div>
          <div className="form-group">
            <label htmlFor="reg-email">Email</label>
            <input
              id="reg-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              required
            />
          </div>
          <div className="form-group">
            <label htmlFor="reg-phone">Téléphone (optionnel)</label>
            <input
              id="reg-phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              autoComplete="tel"
            />
          </div>
          <div className="form-group form-group-pwd">
            <label htmlFor="reg-pwd">Mot de passe</label>
            <input
              id="reg-pwd"
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="new-password"
              minLength={8}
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
          <div className="form-group">
            <label htmlFor="reg-pwd2">Confirmer le mot de passe</label>
            <input
              id="reg-pwd2"
              type={showPassword ? 'text' : 'password'}
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              autoComplete="new-password"
              minLength={8}
              required
            />
          </div>
          {error && <p className="auth-error">{error}</p>}
          <button type="submit" className="auth-submit" disabled={loading}>
            {loading ? 'Création…' : 'S’inscrire'}
          </button>
        </form>

        <p className="auth-footer-links">
          Déjà un compte ? <Link to="/login">Se connecter</Link>
        </p>
        <p className="auth-ucao">UCAO · UUT</p>
      </div>
    </div>
  );
}
