/**
 * Layout : .kandi-page en colonne flex + .app-main--embed-scroll (ResidentLayout sur /study/kandi).
 * Défilement uniquement dans .kandi-messages — en-tête et .kandi-input-area restent fixes.
 */
import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { study } from '../../api/client';

const WELCOME_MSG = 'Bonjour ! Je suis Kandi, votre assistant d\'étude dédié à l\'UCAO UUT. Comment puis-je vous accompagner dans vos révisions aujourd\'hui ?';

const DEMO_USER_MSG = 'Peux-tu m\'expliquer le concept de microéconomie pour mon examen à l\'UCAO ? J\'ai un peu de mal avec l\'élasticité de la demande.';

const DEMO_KANDI_MSG = 'La **microéconomie** analyse les décisions des individus et des entreprises.';
const DEMO_DEFINITION = 'L\'élasticité-prix de la demande mesure comment la quantité demandée d\'un bien change suite à une variation de son prix.';
const DEMO_KANDI_MSG_2 = 'Souhaitez-vous un exemple concret basé sur le marché local ou préférez-vous un petit quiz pour tester vos bases ?';

function formatTime() {
  return new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
}

function parseContent(text) {
  if (!text) return [];
  const parts = [];
  let rest = text;
  while (rest.length) {
    const bold = rest.match(/^\*\*([^*]+)\*\*/);
    if (bold) {
      parts.push({ type: 'bold', text: bold[1] });
      rest = rest.slice(bold[0].length);
      continue;
    }
    const nextBold = rest.indexOf('**');
    if (nextBold === -1) {
      parts.push({ type: 'text', text: rest });
      break;
    }
    parts.push({ type: 'text', text: rest.slice(0, nextBold) });
    rest = rest.slice(nextBold);
  }
  return parts;
}

function SimulatedReply(question) {
  const q = (question || '').toLowerCase();
  if (q.includes('microéconomie') || q.includes('microeconomie') || q.includes('élasticité') || q.includes('elasticite')) {
    return {
      text: 'La **microéconomie** analyse les décisions des individus et des entreprises. Souhaitez-vous un exemple concret ou un petit quiz pour tester vos bases ?',
      definition: 'L\'élasticité-prix de la demande mesure comment la quantité demandée d\'un bien change suite à une variation de son prix.',
    };
  }
  if (q.includes('droit') || q.includes('loi')) {
    return {
      text: 'En **droit**, les sources du droit sont la Constitution, les lois, les règlements et la jurisprudence. La hiérarchie des normes (Kelsen) structure l\'ordre juridique.',
      definition: 'Le droit objectif désigne l\'ensemble des règles juridiques ; les droits subjectifs sont les prérogatives reconnues aux personnes.',
    };
  }
  if (q.includes('programmation') || q.includes('algo')) {
    return {
      text: 'En **programmation**, les variables stockent des valeurs et les types de base sont : nombre, chaîne, booléen, tableau, objet. L\'algorithmique étudie les structures de données (listes, arbres) et la complexité.',
      definition: 'Une variable est une zone mémoire nommée contenant une valeur modifiable au cours de l\'exécution du programme.',
    };
  }
  return {
    text: 'Je suis là pour vous aider dans vos révisions UCAO. Posez-moi une question précise sur un cours (microéconomie, droit, programmation, etc.) ou demandez « Aide-moi à réviser » pour des conseils.',
  };
}

const SUGGESTIONS = [
  { id: 'revise', label: 'Aide-moi à réviser', icon: 'bi-mortarboard' },
  { id: 'concept', label: 'Explique ce concept', icon: 'bi-lightbulb' },
];

export default function KandiChat() {
  const navigate = useNavigate();
  const [messages, setMessages] = useState(() => {
    const t1 = '09:41';
    const t2 = '09:42';
    const t3 = '09:45';
    return [
      { id: 'w', role: 'kandi', content: WELCOME_MSG, time: t1 },
      { id: 'u1', role: 'user', content: DEMO_USER_MSG, time: t2 },
      {
        id: 'k1',
        role: 'kandi',
        content: DEMO_KANDI_MSG,
        time: t3,
        definition: DEMO_DEFINITION,
        contentAfter: DEMO_KANDI_MSG_2,
      },
    ];
  });
  const [input, setInput] = useState('');
  const [typing, setTyping] = useState(false);
  const listRef = useRef(null);

  useEffect(() => {
    if (listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight;
  }, [messages, typing]);

  const sendMessage = async (text) => {
    const body = (text || input || '').trim();
    if (!body) return;
    setInput('');
    const userMsg = {
      id: 'u-' + Date.now(),
      role: 'user',
      content: body,
      time: formatTime(),
    };
    setMessages((prev) => [...prev, userMsg]);
    setTyping(true);

    try {
      const res = await study.kandiAsk(body, 'cours et études UCAO');
      const answer = (res?.answer || '').trim();
      setMessages((prev) => [
        ...prev,
        {
          id: 'k-' + Date.now(),
          role: 'kandi',
          content: answer || SimulatedReply(body).text,
          time: formatTime(),
        },
      ]);
    } catch (_) {
      const sim = SimulatedReply(body);
      setMessages((prev) => [
        ...prev,
        {
          id: 'k-' + Date.now(),
          role: 'kandi',
          content: sim.text,
          time: formatTime(),
          definition: sim.definition,
        },
      ]);
    } finally {
      setTyping(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    sendMessage(input);
  };

  const handleSuggestion = (s) => {
    if (s.id === 'revise') sendMessage('Aide-moi à réviser pour mes examens UCAO.');
    if (s.id === 'concept') setInput('Explique-moi le concept de ');
  };

  return (
    <div className="kandi-page">
      <header className="kandi-header">
        <button type="button" className="kandi-back" onClick={() => navigate(-1)} aria-label="Retour">
          <i className="bi bi-chevron-left"></i>
        </button>
        <div className="kandi-header-title-wrap">
          <h1 className="kandi-header-title">Kandi IA</h1>
          <p className="kandi-header-sub">Assistant étude UCAO</p>
          <p className="rent-header-sub-bold">UCAO UUT</p>
        </div>
        <button type="button" className="kandi-menu" aria-label="Menu">
          <i className="bi bi-three-dots-vertical"></i>
        </button>
      </header>

      <div ref={listRef} className="kandi-messages">
        {messages.map((m) => (
          <div key={m.id} className={`kandi-msg kandi-msg-${m.role}`}>
            {m.role === 'kandi' && (
              <span className="kandi-msg-avatar">
                <i className="bi bi-robot"></i>
              </span>
            )}
            <div className="kandi-msg-content">
              {m.role === 'kandi' && <span className="kandi-msg-sender">Kandi IA</span>}
              {m.role === 'user' && <span className="kandi-msg-sender">Étudiant</span>}
              <div className="kandi-msg-bubble">
                {m.role === 'kandi' && m.content ? (
                  <p className="kandi-msg-text">
                    {parseContent(m.content).map((part, i) =>
                      part.type === 'bold' ? <strong key={i}>{part.text}</strong> : <span key={i}>{part.text}</span>
                    )}
                  </p>
                ) : (
                  <p className="kandi-msg-text">{m.content}</p>
                )}
                {m.role === 'kandi' && m.definition && (
                  <div className="kandi-definition">
                    {m.definition}
                  </div>
                )}
                {m.role === 'kandi' && m.contentAfter && (
                  <p className="kandi-msg-text kandi-msg-after">{m.contentAfter}</p>
                )}
              </div>
              <span className="kandi-msg-time">
                {m.time}
                {m.role === 'user' && <i className="bi bi-check2" aria-hidden></i>}
              </span>
            </div>
          </div>
        ))}
        {typing && (
          <div className="kandi-msg kandi-msg-kandi kandi-typing">
            <span className="kandi-msg-avatar">
              <i className="bi bi-robot"></i>
            </span>
            <div className="kandi-msg-content">
              <span className="kandi-msg-sender">Kandi IA</span>
              <div className="kandi-msg-bubble kandi-typing-bubble">
                <span className="kandi-typing-dots">...</span>
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="kandi-input-area">
        <div className="kandi-suggestions">
          {SUGGESTIONS.map((s) => (
            <button
              key={s.id}
              type="button"
              className="kandi-suggestion-btn"
              onClick={() => handleSuggestion(s)}
            >
              <i className={`bi ${s.icon}`}></i>
              {s.label}
            </button>
          ))}
        </div>
        <form onSubmit={handleSubmit} className="kandi-input-form">
          <input
            type="text"
            className="kandi-input"
            placeholder="Posez votre question à Kandi..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={typing}
            autoComplete="off"
          />
          <button type="button" className="kandi-input-attach" aria-label="Joindre un fichier">
            <i className="bi bi-paperclip"></i>
          </button>
          <button
            type="submit"
            className="kandi-send"
            disabled={typing || !input.trim()}
            aria-label="Envoyer"
          >
            <i className="bi bi-send-fill"></i>
          </button>
        </form>
      </div>
    </div>
  );
}
