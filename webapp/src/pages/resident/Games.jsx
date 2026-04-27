import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { games } from '../../api/client';
import QuitGameModal from '../../components/QuitGameModal.jsx';
import {
  QUIZ_THEMES,
  QUIZ_XP_PER_QUESTION,
  QUIZ_TIME_PER_QUESTION_SEC,
} from '../../data/quizQuestions';

const DEMO_LEADERBOARD = [
  { rank: 1, name: 'Amandine T.', totalScore: 1580 },
  { rank: 2, name: 'Jean D.', totalScore: 1240 },
  { rank: 3, name: 'Kevin L.', totalScore: 980 },
];

const DEMO_CHALLENGE = {
  id: 'demo-tournoi',
  title: 'Tournoi de la Semaine',
  description: 'Gagnez des points pour votre étage !',
  status: 'active',
  endAt: new Date(Date.now() + 2 * 24 * 3600 * 1000 + 4 * 3600 * 1000 + 12 * 60 * 1000).toISOString(),
  rewardPoints: 500,
};

const DEMO_BADGES = [
  { id: 'b1', name: 'Top Étudiant', code: 'top_etudiant', icon: 'bi-mortarboard-fill' },
  { id: 'b2', name: 'Résident Modèle', code: 'resident_modele', icon: 'bi-heart-fill' },
  { id: 'b3', name: 'Champion Quiz', code: 'champion_quiz', icon: 'bi-trophy-fill' },
];

const BADGE_LABELS = {
  champion_quiz: 'Champion Quiz',
  top_etudiant: 'Top Étudiant',
  resident_modele: 'Résident modèle',
};

const GAMES_LIST = [
  { id: 'quiz', name: 'Quiz Culture', subtitle: '6 thèmes • choisis ta série', icon: 'bi-question-square', color: '#962128', available: true },
  { id: 'ludo', name: 'Turbo Drift', subtitle: 'Course • Évite les obstacles', icon: 'bi-speedometer2', color: '#6ec8e8', cardTone: 'light', available: true },
  { id: 'gem-blitz', name: 'Gem Blitz', subtitle: 'Match 3 • Puzzle', icon: 'bi-gem', color: '#302b63', available: true },
  { id: 'chess', name: 'Echecs', subtitle: 'Joueur vs Joueur', icon: 'bi-diagram-3', color: '#2D4696', available: true },
];

function formatCountdown(endAt) {
  const end = new Date(endAt);
  const now = new Date();
  let ms = end - now;
  if (ms <= 0) return 'Terminé';
  const d = Math.floor(ms / 86400000);
  const h = Math.floor((ms % 86400000) / 3600000);
  const m = Math.floor((ms % 3600000) / 60000);
  return `${String(d).padStart(2, '0')}j ${String(h).padStart(2, '0')}h ${String(m).padStart(2, '0')}m`;
}

function QuizView({ onClose, onSubmitScore }) {
  const [phase, setPhase] = useState('pick');
  const [quitOpen, setQuitOpen] = useState(false);
  const [activeTheme, setActiveTheme] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState(null);
  const [timeLeft, setTimeLeft] = useState(QUIZ_TIME_PER_QUESTION_SEC);
  const [hintUsed, setHintUsed] = useState(false);
  const [answered, setAnswered] = useState(false);
  const [totalScore, setTotalScore] = useState(0);
  const [finished, setFinished] = useState(false);
  const [celebrate, setCelebrate] = useState(false);
  const timerRef = useRef(null);
  const totalScoreRef = useRef(0);

  const q = questions[index];
  const totalQ = questions.length;

  const resetPlayState = useCallback(() => {
    setIndex(0);
    setSelected(null);
    setTimeLeft(QUIZ_TIME_PER_QUESTION_SEC);
    setHintUsed(false);
    setAnswered(false);
    setTotalScore(0);
    totalScoreRef.current = 0;
    setFinished(false);
    setCelebrate(false);
    if (timerRef.current) clearInterval(timerRef.current);
  }, []);

  const startTheme = (theme) => {
    setActiveTheme(theme);
    setQuestions(theme.questions);
    setPhase('play');
    resetPlayState();
  };

  const handleQuizBack = () => {
    if (phase === 'pick') {
      onClose();
      return;
    }
    if (finished) return;
    setQuitOpen(true);
  };

  const confirmQuitQuiz = () => {
    setQuitOpen(false);
    setPhase('pick');
    setActiveTheme(null);
    setQuestions([]);
    resetPlayState();
  };

  useEffect(() => {
    totalScoreRef.current = totalScore;
  }, [totalScore]);

  useEffect(() => {
    setCelebrate(false);
  }, [index]);

  useEffect(() => {
    if (phase !== 'play' || finished || !q) return undefined;
    setTimeLeft(QUIZ_TIME_PER_QUESTION_SEC);
    setSelected(null);
    setAnswered(false);
    setHintUsed(false);
    timerRef.current = setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) {
          clearInterval(timerRef.current);
          return 0;
        }
        return t - 1;
      });
    }, 1000);
    return () => clearInterval(timerRef.current);
  }, [index, finished, phase, q]);

  const goNext = useCallback(() => {
    if (index >= totalQ - 1) {
      setFinished(true);
      if (timerRef.current) clearInterval(timerRef.current);
      onSubmitScore(totalScoreRef.current);
      return;
    }
    setIndex((i) => i + 1);
  }, [index, totalQ, onSubmitScore]);

  useEffect(() => {
    if (phase !== 'play' || timeLeft > 0 || answered) return;
    setAnswered(true);
    const t = setTimeout(() => goNext(), 800);
    return () => clearTimeout(t);
  }, [timeLeft, answered, phase, goNext]);

  const validate = () => {
    if (answered || selected === null || !q) return;
    setAnswered(true);
    const correct = selected === q.correctIndex;
    if (correct) {
      setTotalScore((s) => s + QUIZ_XP_PER_QUESTION);
      setCelebrate(true);
      window.setTimeout(() => setCelebrate(false), 850);
    }
    if (timerRef.current) clearInterval(timerRef.current);
    setTimeout(goNext, correct ? 1400 : 1100);
  };

  const useHint = () => {
    if (hintUsed || !q) return;
    setHintUsed(true);
    const letters = ['A', 'B', 'C', 'D'];
    const wrong = [0, 1, 2, 3].filter((i) => i !== q.correctIndex);
    const oneWrong = wrong[Math.floor(Math.random() * wrong.length)];
    alert(`Indice : la réponse n'est pas ${letters[oneWrong]}.`);
  };

  if (phase === 'pick') {
    return (
      <div className="games-quiz-view games-quiz-view--picker">
        <div className="games-quiz-top-fixed">
          <header className="games-quiz-header">
            <button type="button" className="games-quiz-back" onClick={onClose} aria-label="Retour">
              <i className="bi bi-chevron-left"></i>
            </button>
            <div className="games-quiz-header-center">
              <h1 className="games-quiz-title">Quiz Culture</h1>
              <p className="games-quiz-subtitle">UCAO - UUT</p>
            </div>
            <span className="games-quiz-header-spacer" aria-hidden />
          </header>
        </div>
        <div className="games-quiz-scroll">
          <div className="games-quiz-content-inner">
            <p className="games-quiz-picker-intro">
              Choisis un <strong>thème</strong> : chaque série a son propre lot de questions.
            </p>
            <div className="games-quiz-themes">
              {QUIZ_THEMES.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  className="games-quiz-theme-card"
                  style={{ '--quiz-theme-accent': t.accent }}
                  onClick={() => startTheme(t)}
                >
                  <span className="games-quiz-theme-emoji" aria-hidden>
                    {t.emoji}
                  </span>
                  <span className="games-quiz-theme-name">{t.name}</span>
                  <span className="games-quiz-theme-desc">{t.description}</span>
                  <span className="games-quiz-theme-count">{t.questions.length} questions</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (finished) {
    return (
      <div className="games-quiz-result">
        <div className="games-quiz-result-card">
          <i className="bi bi-trophy-fill"></i>
          <h2>Bravo !</h2>
          {activeTheme && <p className="games-quiz-result-theme">{activeTheme.emoji} {activeTheme.name}</p>}
          <p className="games-quiz-result-score">{totalScore} XP</p>
          <div className="games-quiz-result-actions">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => {
                setPhase('pick');
                setFinished(false);
                resetPlayState();
                setActiveTheme(null);
                setQuestions([]);
              }}
            >
              Autre thème
            </button>
            <button type="button" className="btn btn-primary" onClick={onClose}>
              Retour aux jeux
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!q) return null;

  const progressPct = totalQ ? ((index + 1) / totalQ) * 100 : 0;

  return (
    <div className={`games-quiz-view${celebrate ? ' games-quiz-view--celebrate' : ''}`}>
      {celebrate && (
        <div className="games-quiz-confetti" aria-hidden>
          {Array.from({ length: 18 }).map((_, i) => (
            <span key={i} className="games-quiz-confetti-piece" style={{ '--i': i }} />
          ))}
        </div>
      )}
      <div className="games-quiz-top-fixed">
        <header className="games-quiz-header">
          <button type="button" className="games-quiz-back" onClick={handleQuizBack} aria-label="Retour">
            <i className="bi bi-chevron-left"></i>
          </button>
          <div className="games-quiz-header-center">
            <h1 className="games-quiz-title">Quiz</h1>
            {activeTheme && (
              <p className="games-quiz-subtitle">
                {activeTheme.emoji} {activeTheme.name}
              </p>
            )}
          </div>
          <button type="button" className="games-quiz-help" aria-label="Aide" title="Une bonne réponse = +50 XP">
            <i className="bi bi-stars"></i>
          </button>
        </header>
        <div className="games-quiz-progress-wrap">
          <span className="games-quiz-progress-label">Progression</span>
          <div className="games-quiz-progress-bar">
            <div
              className="games-quiz-progress-fill"
              style={{
                width: `${progressPct}%`,
                ...(activeTheme?.accent ? { background: activeTheme.accent } : {}),
              }}
            />
          </div>
          <span className="games-quiz-progress-count">
            {index + 1} / {totalQ}
          </span>
        </div>
      </div>

      <div className="games-quiz-scroll">
        <div className="games-quiz-content-inner">
          {celebrate && (
            <div className="games-quiz-correct-banner" role="status">
              <span className="games-quiz-correct-icon">✓</span> Bonne réponse !
            </div>
          )}
          <div className="games-quiz-card">
            <span className="games-quiz-category">{q.category}</span>
            <p className="games-quiz-question">{q.question}</p>
          </div>
          <div className="games-quiz-options">
            {q.options.map((opt, i) => (
              <button
                key={`${q.id}-${i}`}
                type="button"
                className={`games-quiz-option ${selected === i ? 'selected' : ''} ${answered ? (i === q.correctIndex ? 'correct' : selected === i ? 'wrong' : '') : ''}`}
                onClick={() => !answered && setSelected(i)}
                disabled={answered}
              >
                <span className="games-quiz-option-letter">{['A', 'B', 'C', 'D'][i]}</span>
                <span className="games-quiz-option-text">{opt}</span>
                {answered && i === q.correctIndex && <i className="bi bi-check-circle-fill games-quiz-option-check" aria-hidden />}
                {selected === i && !answered && <i className="bi bi-circle-fill"></i>}
              </button>
            ))}
          </div>
          <div className="games-quiz-footer">
            <div className="games-quiz-timer">
              <span className="games-quiz-timer-label">Temps restant</span>
              <span className={`games-quiz-timer-value ${timeLeft <= 10 ? 'urgent' : ''}`}>
                <i className="bi bi-clock"></i>{' '}
                {String(Math.floor(timeLeft / 60)).padStart(2, '0')}:{String(timeLeft % 60).padStart(2, '0')}
              </span>
            </div>
            <button type="button" className="games-quiz-hint" onClick={useHint} disabled={hintUsed}>
              <i className="bi bi-lightbulb"></i> Indice
            </button>
          </div>
          <button type="button" className="games-quiz-validate" onClick={validate} disabled={answered || selected === null}>
            Valider la réponse
          </button>
        </div>
      </div>

      <QuitGameModal
        open={quitOpen}
        onCancel={() => setQuitOpen(false)}
        onConfirm={confirmQuitQuiz}
        title="Quitter le quiz ?"
        message="Ta progression sur cette série sera perdue. Tu pourras relancer un thème depuis l’écran Quiz."
        confirmLabel="Quitter"
        cancelLabel="Continuer le quiz"
      />
    </div>
  );
}

export default function Games() {
  const navigate = useNavigate();
  const [leaderboard, setLeaderboard] = useState([]);
  const [badges, setBadges] = useState([]);
  const [progress, setProgress] = useState(null);
  const [challenges, setChallenges] = useState([]);
  const [tab, setTab] = useState('global');
  const [loading, setLoading] = useState(true);
  const [gameMode, setGameMode] = useState(null);
  const [badgeMessage, setBadgeMessage] = useState('');
  const [quitMainOpen, setQuitMainOpen] = useState(false);

  useEffect(() => {
    Promise.all([
      games.leaderboard({ type: tab, limit: 20 }),
      games.myBadges(),
      games.myProgress(),
      games.challenges(),
    ])
      .then(([lb, b, p, c]) => {
        setLeaderboard(Array.isArray(lb) && lb.length > 0 ? lb : DEMO_LEADERBOARD);
        setBadges(Array.isArray(b) && b.length > 0 ? b : DEMO_BADGES);
        setProgress(p || { level: 5, totalPoints: 450, xpForNext: 500, currentXp: 450 });
        setChallenges(Array.isArray(c) && c.length > 0 ? c : [DEMO_CHALLENGE]);
      })
      .catch(() => {
        setLeaderboard(DEMO_LEADERBOARD);
        setBadges(DEMO_BADGES);
        setProgress({ level: 5, totalPoints: 450, xpForNext: 500, currentXp: 450 });
        setChallenges([DEMO_CHALLENGE]);
      })
      .finally(() => setLoading(false));
  }, [tab]);

  const handleQuizScore = async (score) => {
    try {
      const r = await games.submitScore('quiz_culture', score, {});
      const codes = r?.newBadges;
      if (Array.isArray(codes) && codes.length) {
        const labels = codes.map((c) => BADGE_LABELS[c] || c).join(', ');
        setBadgeMessage(`Nouveau(x) badge(s) : ${labels}`);
        window.setTimeout(() => setBadgeMessage(''), 8000);
      }
      const b = await games.myBadges();
      if (Array.isArray(b) && b.length > 0) setBadges(b);
    } catch {
      /* API indisponible : pas de blocage côté quiz */
    }
  };

  if (gameMode === 'quiz') {
    return (
      <QuizView
        onClose={() => setGameMode(null)}
        onSubmitScore={handleQuizScore}
      />
    );
  }

  const top3 = leaderboard.slice(0, 3);
  const mainChallenge = challenges[0];

  return (
    <div className="games-page">
      <header className="games-header">
        <button type="button" className="games-back" onClick={() => setQuitMainOpen(true)} aria-label="Retour">
          <i className="bi bi-chevron-left"></i>
        </button>
        <div className="games-header-title-wrap">
          <h1 className="games-header-title">Jeux & Défis</h1>
          <p className="games-header-sub">UCAO - UUT</p>
        </div>
        <Link to="/notifications" className="games-notif" aria-label="Notifications">
          <i className="bi bi-bell"></i>
          <span className="games-notif-dot" aria-hidden></span>
        </Link>
      </header>

      {badgeMessage ? (
        <div className="games-badge-toast" role="status">
          <i className="bi bi-award-fill" aria-hidden />
          {badgeMessage}
        </div>
      ) : null}

      <div className="games-tabs">
        {[
          { id: 'global', label: 'Global' },
          { id: 'floor', label: 'Par Étage' },
          { id: 'bloc', label: 'Par Bloc' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            className={`games-tab ${tab === t.id ? 'active' : ''}`}
            onClick={() => setTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>

      <main className="games-main">
        <section className="games-section">
          <h2 className="games-section-title">Classement hebdomadaire</h2>
          {loading ? (
            <p className="games-loading">Chargement...</p>
          ) : (
            <div className="games-podium">
              {top3[1] && (
                <div className="games-podium-item second">
                  <span className="games-podium-avatar" style={{ background: '#e0e0e0' }}>{top3[1].name.charAt(0)}</span>
                  <span className="games-podium-badge">2</span>
                  <span className="games-podium-name">{top3[1].name}</span>
                  <span className="games-podium-pts">{top3[1].totalScore} pts</span>
                </div>
              )}
              {top3[0] && (
                <div className="games-podium-item first">
                  <span className="games-podium-avatar crown" style={{ background: '#f5d042' }}>{top3[0].name.charAt(0)}</span>
                  <span className="games-podium-badge gold">1</span>
                  <span className="games-podium-name">{top3[0].name}</span>
                  <span className="games-podium-pts">{top3[0].totalScore} pts</span>
                </div>
              )}
              {top3[2] && (
                <div className="games-podium-item third">
                  <span className="games-podium-avatar" style={{ background: '#e8b86d' }}>{top3[2].name.charAt(0)}</span>
                  <span className="games-podium-badge">3</span>
                  <span className="games-podium-name">{top3[2].name}</span>
                  <span className="games-podium-pts">{top3[2].totalScore} pts</span>
                </div>
              )}
            </div>
          )}
        </section>

        <section className="games-section">
          <h2 className="games-section-title">
            <i className="bi bi-controller"></i> Nos Jeux
          </h2>
          <div className="games-grid">
            {GAMES_LIST.map((g) => (
              g.id === 'chess' ? (
                <Link key={g.id} to="/games/chess" className="games-game-card" style={{ background: g.color }}>
                  <span className="games-game-icon"><i className={`bi ${g.icon}`}></i></span>
                  <span className="games-game-name">{g.name}</span>
                  <span className="games-game-sub">{g.subtitle}</span>
                </Link>
              ) : g.id === 'ludo' ? (
                <Link
                  key={g.id}
                  to="/games/turbo-drift"
                  className={`games-game-card${g.cardTone === 'light' ? ' games-game-card--light' : ''}`}
                  style={{ background: g.color }}
                >
                  <span className="games-game-icon"><i className={`bi ${g.icon}`}></i></span>
                  <span className="games-game-name">{g.name}</span>
                  <span className="games-game-sub">{g.subtitle}</span>
                </Link>
              ) : g.id === 'gem-blitz' ? (
                <Link key={g.id} to="/games/gem-blitz" className="games-game-card" style={{ background: g.color }}>
                  <span className="games-game-icon"><i className={`bi ${g.icon}`}></i></span>
                  <span className="games-game-name">{g.name}</span>
                  <span className="games-game-sub">{g.subtitle}</span>
                </Link>
              ) : (
                <button
                  key={g.id}
                  type="button"
                  className="games-game-card"
                  style={{ background: g.color }}
                  onClick={() => g.available && g.id === 'quiz' && setGameMode('quiz')}
                  disabled={!g.available}
                >
                  <span className="games-game-icon"><i className={`bi ${g.icon}`}></i></span>
                  <span className="games-game-name">{g.name}</span>
                  <span className="games-game-sub">{g.subtitle}</span>
                </button>
              )
            ))}
          </div>
        </section>

        <section className="games-section">
          <div className="games-section-head">
            <h2 className="games-section-title">
              <i className="bi bi-people-fill"></i> Défis Sociaux
            </h2>
            <button type="button" className="games-link">Voir tout</button>
          </div>
          {mainChallenge && (
            <div className="games-challenge-card">
              <span className="games-challenge-badge">En cours</span>
              <div className="games-challenge-timer">
                <i className="bi bi-clock"></i> {formatCountdown(mainChallenge.endAt)}
              </div>
              <h3 className="games-challenge-title">{mainChallenge.title}</h3>
              <p className="games-challenge-desc">{mainChallenge.description}</p>
              <button type="button" className="games-challenge-join">Rejoindre</button>
            </div>
          )}
        </section>

        <section className="games-section">
          <h2 className="games-section-title">
            <i className="bi bi-award"></i> Mes Badges
          </h2>
          <div className="games-badges">
            {badges.slice(0, 6).map((b) => (
              <div key={b.id} className="games-badge-item">
                <span className="games-badge-icon" title={b.name}>
                  <i className={`bi ${b.icon || 'bi-award-fill'}`}></i>
                </span>
                <span className="games-badge-label">{b.name}</span>
              </div>
            ))}
          </div>
        </section>

        {progress && (
          <section className="games-progress-card">
            <h2 className="games-progress-title">Ma progression</h2>
            <div className="games-progress-row">
              <div className="games-progress-level">
                <i className="bi bi-award"></i>
                <span className="games-progress-level-value">Niveau {progress.level}</span>
                <span className="games-progress-xp">{progress.totalPoints} / {progress.xpForNext || (progress.level * 100)} XP pour Niv {progress.level + 1}</span>
              </div>
              <div className="games-progress-points">
                <i className="bi bi-gem"></i>
                <span className="games-progress-points-value">{(progress.totalPoints || 0).toLocaleString('fr-FR')}</span>
                <span className="games-progress-points-label">Points de Cité</span>
              </div>
            </div>
          </section>
        )}
      </main>

      <QuitGameModal
        open={quitMainOpen}
        onCancel={() => setQuitMainOpen(false)}
        onConfirm={() => navigate(-1)}
        title="Quitter les jeux ?"
        message="Tu quitteras l’espace Jeux et défis. Tu pourras y revenir depuis le menu."
        confirmLabel="Quitter"
        cancelLabel="Rester"
      />
    </div>
  );
}
