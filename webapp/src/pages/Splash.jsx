import React from 'react';

/**
 * Chargement — version chic & minimaliste : calme, une animation forte, zéro surcharge.
 */
export default function Splash() {
  return (
    <div className="splash-chic macite-dotted-bg">
      <div className="splash-chic-glow" aria-hidden />
      <div className="splash-chic-glow splash-chic-glow--2" aria-hidden />

      <main className="splash-chic-main">
        <div className="splash-chic-logo-shell">
          <img src="/logo.png" alt="" className="splash-chic-logo" width={200} height={90} decoding="async" />
        </div>

        <h1 className="splash-chic-title">MaCité+</h1>
        <p className="splash-chic-line" aria-hidden />
        <p className="splash-chic-tag">Résidences universitaires</p>

        <div className="splash-chic-spinner" role="status" aria-label="Chargement">
          <span className="splash-chic-spinner-arc" />
        </div>
      </main>

      <footer className="splash-chic-foot">UCAO · UUT</footer>

      <style>{`
        .splash-chic {
          position: fixed;
          inset: 0;
          min-height: 100dvh;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          padding: 32px 24px 40px;
          overflow: hidden;
          box-sizing: border-box;
          color: var(--text);
        }

        .splash-chic-glow {
          position: absolute;
          width: min(72vw, 420px);
          height: min(72vw, 420px);
          left: 50%;
          top: 42%;
          transform: translate(-50%, -50%);
          border-radius: 50%;
          background: radial-gradient(
            circle at 30% 30%,
            rgba(45, 70, 150, 0.14) 0%,
            rgba(150, 33, 40, 0.06) 45%,
            transparent 70%
          );
          filter: blur(40px);
          animation: splashGlowDrift 14s ease-in-out infinite;
          pointer-events: none;
        }

        .splash-chic-glow--2 {
          width: min(55vw, 280px);
          height: min(55vw, 280px);
          top: 48%;
          background: radial-gradient(circle at 70% 60%, rgba(150, 33, 40, 0.1) 0%, transparent 55%);
          animation: splashGlowDrift 11s ease-in-out infinite reverse;
          opacity: 0.85;
        }

        @keyframes splashGlowDrift {
          0%,
          100% {
            transform: translate(-50%, -50%) scale(1);
          }
          50% {
            transform: translate(-48%, -52%) scale(1.06);
          }
        }

        .splash-chic-main {
          position: relative;
          z-index: 1;
          display: flex;
          flex-direction: column;
          align-items: center;
          text-align: center;
          max-width: 320px;
          animation: splashChicUp 0.9s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }

        @keyframes splashChicUp {
          from {
            opacity: 0;
            transform: translateY(28px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        .splash-chic-logo-shell {
          position: relative;
          padding: 22px 28px;
          margin-bottom: 28px;
          border-radius: 28px;
          background: rgba(255, 255, 255, 0.72);
          backdrop-filter: blur(16px);
          -webkit-backdrop-filter: blur(16px);
          box-shadow:
            0 1px 0 rgba(255, 255, 255, 0.95) inset,
            0 24px 48px -20px rgba(45, 70, 150, 0.18),
            0 8px 24px -12px rgba(0, 0, 0, 0.06);
          animation: splashLogoFloat 5s ease-in-out infinite;
        }

        .splash-chic-logo-shell::before {
          content: '';
          position: absolute;
          inset: 0;
          border-radius: inherit;
          padding: 1.5px;
          background: linear-gradient(135deg, rgba(45, 70, 150, 0.45), rgba(150, 33, 40, 0.3), rgba(45, 70, 150, 0.25));
          -webkit-mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
          -webkit-mask-composite: xor;
          mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
          mask-composite: exclude;
          pointer-events: none;
        }

        @keyframes splashLogoFloat {
          0%,
          100% {
            transform: translateY(0);
          }
          50% {
            transform: translateY(-6px);
          }
        }

        .splash-chic-logo {
          position: relative;
          z-index: 1;
          display: block;
          width: min(52vw, 200px);
          height: auto;
          max-height: 88px;
          object-fit: contain;
        }

        .splash-chic-title {
          font-family: 'Playfair Display', 'Times New Roman', Times, serif;
          font-size: clamp(2rem, 7vw, 2.65rem);
          font-weight: 700;
          letter-spacing: 0.02em;
          margin: 0 0 14px;
          line-height: 1.05;
          background: linear-gradient(120deg, #1e3a7a 0%, #2d4696 38%, #962128 100%);
          -webkit-background-clip: text;
          background-clip: text;
          color: transparent;
        }

        .splash-chic-line {
          width: 48px;
          height: 2px;
          margin: 0 auto 14px;
          border-radius: 2px;
          background: linear-gradient(90deg, transparent, #2d4696, #962128, transparent);
          opacity: 0.85;
          animation: splashLineShine 2.4s ease-in-out infinite;
        }

        @keyframes splashLineShine {
          0%,
          100% {
            opacity: 0.45;
            transform: scaleX(0.85);
          }
          50% {
            opacity: 1;
            transform: scaleX(1);
          }
        }

        .splash-chic-tag {
          font-size: 11px;
          font-weight: 600;
          letter-spacing: 0.28em;
          text-transform: uppercase;
          color: var(--text-muted);
          margin: 0 0 36px;
        }

        /* Anneau fin type « premium » : dégradé qui tourne */
        .splash-chic-spinner {
          width: 40px;
          height: 40px;
          display: grid;
          place-items: center;
        }

        .splash-chic-spinner-arc {
          width: 100%;
          height: 100%;
          border-radius: 50%;
          background: conic-gradient(
            from 0deg,
            transparent 0deg,
            transparent 240deg,
            #2d4696 280deg,
            #962128 340deg,
            transparent 360deg
          );
          -webkit-mask: radial-gradient(farthest-side, transparent calc(100% - 3px), #000 calc(100% - 2.5px));
          mask: radial-gradient(farthest-side, transparent calc(100% - 3px), #000 calc(100% - 2.5px));
          animation: splashSpin 1.05s linear infinite;
        }

        @keyframes splashSpin {
          to {
            transform: rotate(360deg);
          }
        }

        .splash-chic-foot {
          position: absolute;
          bottom: max(24px, env(safe-area-inset-bottom));
          left: 0;
          right: 0;
          text-align: center;
          font-size: 10px;
          font-weight: 600;
          letter-spacing: 0.35em;
          text-transform: uppercase;
          color: var(--text-muted);
          opacity: 0.75;
        }
      `}</style>
    </div>
  );
}
