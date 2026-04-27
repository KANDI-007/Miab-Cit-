/**
 * Layout : .chat-page en colonne flex (voir index.css + .app-main--embed-scroll sur le layout).
 * Défilement uniquement dans .chat-messages — header, barre anonymat et formulaire restent fixes.
 */
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import EmojiPicker from 'emoji-picker-react';
import { chat } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { DEMO_ROOMS, getDemoMessages, pickRandomReply, pickRandomSender } from '../../data/chatDemo';

const AVATAR_COLORS = ['#e67e22', '#2D4696', '#27ae60', '#8e44ad', '#c0392b', '#16a085'];
const AVATAR_ICONS = ['bi-star-fill', 'bi-lightning-fill', 'bi-heart-fill', 'bi-gem', 'bi-flower1', 'bi-sun-fill'];

function getAvatarStyle(displayName) {
  const str = (displayName || '?').toString();
  let n = 0;
  for (let i = 0; i < str.length; i++) n += str.charCodeAt(i);
  return {
    bg: AVATAR_COLORS[Math.abs(n) % AVATAR_COLORS.length],
    icon: AVATAR_ICONS[Math.abs(n) % AVATAR_ICONS.length],
  };
}

function formatTime(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  return d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
}

/** URL absolue pour médias API (proxy /api en dev, VITE_API_URL en prod). */
function resolveChatMediaUrl(url) {
  if (!url) return '';
  if (url.startsWith('blob:') || url.startsWith('data:')) return url;
  const base = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');
  return base ? `${base}${url}` : url;
}

function mapIncomingMessage(m) {
  return {
    ...m,
    isOwn: m.isOwn === true,
    displayName: m.displayName || (m.isOwn ? 'Vous' : 'Résident'),
    messageType: m.messageType || 'text',
    mediaUrl: m.mediaUrl || null,
    mediaMime: m.mediaMime || null,
    mediaFilename: m.mediaFilename || null,
  };
}

function mapSentToMessage(sent, fallbackDisplayName) {
  const createdAt =
    sent.createdAt instanceof Date ? sent.createdAt.toISOString() : sent.createdAt || new Date().toISOString();
  const displayName =
    sent.displayName != null && String(sent.displayName).trim() !== '' ? sent.displayName : fallbackDisplayName;
  return {
    id: sent.id,
    body: sent.body ?? '',
    isOwn: true,
    createdAt,
    displayName,
    messageType: sent.messageType || 'text',
    mediaUrl: sent.mediaUrl || null,
    mediaMime: sent.mediaMime || null,
    mediaFilename: sent.mediaFilename || null,
  };
}

function ChatMessageBubble({ m }) {
  const src = m.mediaUrl ? resolveChatMediaUrl(m.mediaUrl) : null;
  const type = m.messageType || 'text';

  if (type === 'image' && src) {
    return (
      <div className="chat-msg-media">
        <a href={src} target="_blank" rel="noopener noreferrer" className="chat-msg-media-link">
          <img src={src} alt={m.mediaFilename || 'Image'} className="chat-msg-image" loading="lazy" />
        </a>
        {m.body?.trim() ? (
          <p className="chat-msg-caption">{m.body}</p>
        ) : null}
      </div>
    );
  }
  if (type === 'audio' && src) {
    return (
      <div className="chat-msg-media">
        <audio src={src} controls className="chat-msg-audio" preload="metadata" />
        {m.body?.trim() ? <p className="chat-msg-caption">{m.body}</p> : null}
      </div>
    );
  }
  if (type === 'file' && src) {
    return (
      <div className="chat-msg-media">
        <a href={src} download={m.mediaFilename || true} className="chat-msg-file" target="_blank" rel="noopener noreferrer">
          <i className="bi bi-file-earmark-arrow-down" aria-hidden />
          <span>{m.mediaFilename || 'Document'}</span>
        </a>
        {m.body?.trim() ? <p className="chat-msg-caption">{m.body}</p> : null}
      </div>
    );
  }
  return <p>{m.body}</p>;
}

export default function Chat() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [rooms, setRooms] = useState([]);
  const [currentRoom, setCurrentRoom] = useState(null);
  const [messages, setMessages] = useState([]);
  const [message, setMessage] = useState('');
  const [anonymous, setAnonymous] = useState(false);
  const [loading, setLoading] = useState(true);
  const [isDemoMode, setIsDemoMode] = useState(false);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [showAttachMenu, setShowAttachMenu] = useState(false);
  const [recording, setRecording] = useState(false);

  const listRef = useRef(null);
  const inputRef = useRef(null);
  const fileImageRef = useRef(null);
  const fileDocRef = useRef(null);
  const demoMessagesByRoom = useRef({});
  const attachMenuRef = useRef(null);
  const emojiWrapRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const recordChunksRef = useRef([]);
  const recordStreamRef = useRef(null);

  useEffect(() => {
    chat
      .rooms()
      .then((r) => {
        const list = Array.isArray(r) ? r : [];
        setRooms(list);
        if (list.length && !currentRoom) setCurrentRoom(list[0]);
        if (list.length === 0) {
          setRooms(DEMO_ROOMS);
          setCurrentRoom(DEMO_ROOMS[0]);
          setIsDemoMode(true);
        }
      })
      .catch(() => {
        setRooms(DEMO_ROOMS);
        setCurrentRoom(DEMO_ROOMS[0]);
        setIsDemoMode(true);
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!currentRoom?.slug) return;
    if (isDemoMode) {
      const slug = currentRoom.slug;
      if (!demoMessagesByRoom.current[slug]) {
        demoMessagesByRoom.current[slug] = getDemoMessages(slug).map((m) => ({
          ...m,
          displayName: m.displayName || 'Résident',
          messageType: 'text',
        }));
      }
      setMessages(demoMessagesByRoom.current[slug]);
      return;
    }
    chat
      .messages(currentRoom.slug, { limit: 50 })
      .then((raw) => {
        const list = Array.isArray(raw) ? raw : [];
        setMessages(list.map((m) => mapIncomingMessage(m)));
      })
      .catch(() => setMessages([]));
  }, [currentRoom?.slug, isDemoMode]);

  useEffect(() => {
    if (listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight;
  }, [messages]);

  useEffect(() => {
    const onDoc = (e) => {
      if (attachMenuRef.current && !attachMenuRef.current.contains(e.target)) setShowAttachMenu(false);
      if (emojiWrapRef.current && !emojiWrapRef.current.contains(e.target)) setShowEmojiPicker(false);
    };
    document.addEventListener('click', onDoc);
    return () => document.removeEventListener('click', onDoc);
  }, []);

  useEffect(() => {
    return () => {
      if (recordStreamRef.current) recordStreamRef.current.getTracks().forEach((t) => t.stop());
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        try {
          mediaRecorderRef.current.stop();
        } catch {
          /* ignore */
        }
      }
    };
  }, []);

  const pushDemoUserMessage = useCallback(
    (msg) => {
      const slug = currentRoom.slug;
      const roomMessages = demoMessagesByRoom.current[slug] || [];
      demoMessagesByRoom.current[slug] = [...roomMessages, msg];
      setMessages(demoMessagesByRoom.current[slug]);
    },
    [currentRoom?.slug]
  );

  const ownChatLabel = useCallback(() => {
    if (!anonymous) return 'Vous';
    const p = user?.chatPseudo?.trim();
    return p || 'Vous (Anonyme)';
  }, [anonymous, user?.chatPseudo]);

  const scheduleDemoReply = useCallback(() => {
    const slug = currentRoom.slug;
    setTimeout(() => {
      const replyMsg = {
        id: 'demo-reply-' + Date.now(),
        body: pickRandomReply(),
        isOwn: false,
        createdAt: new Date().toISOString(),
        displayName: pickRandomSender(),
        messageType: 'text',
      };
      demoMessagesByRoom.current[slug] = [...demoMessagesByRoom.current[slug], replyMsg];
      setMessages(demoMessagesByRoom.current[slug]);
    }, 1200 + Math.random() * 800);
  }, [currentRoom?.slug]);

  const sendAttachment = useCallback(
    async (file, messageType, caption = '') => {
      if (!currentRoom?.slug || !file) return;
      const slug = currentRoom.slug;
      const displayName = ownChatLabel();
      const cap = typeof caption === 'string' ? caption.trim() : '';

      if (isDemoMode) {
        const url = URL.createObjectURL(file);
        const userMsg = {
          id: 'demo-att-' + Date.now(),
          body: cap,
          isOwn: true,
          createdAt: new Date().toISOString(),
          displayName,
          messageType,
          mediaUrl: url,
          mediaMime: file.type,
          mediaFilename: file.name,
        };
        pushDemoUserMessage(userMsg);
        scheduleDemoReply();
        return;
      }

      try {
        const fd = new FormData();
        fd.append('body', cap);
        fd.append('isAnonymous', String(anonymous));
        fd.append('messageType', messageType);
        fd.append('file', file, file.name);
        const sent = await chat.sendWithAttachment(slug, fd);
        setMessages((prev) => [...prev, mapSentToMessage(sent, displayName)]);
      } catch (err) {
        alert(err.message || 'Envoi impossible');
      }
    },
    [ownChatLabel, currentRoom?.slug, isDemoMode, pushDemoUserMessage, scheduleDemoReply]
  );

  const stopRecordingAndSend = useCallback(() => {
    const mr = mediaRecorderRef.current;
    if (!mr || mr.state === 'inactive') {
      setRecording(false);
      return;
    }
    mr.onstop = () => {
      if (recordStreamRef.current) {
        recordStreamRef.current.getTracks().forEach((t) => t.stop());
        recordStreamRef.current = null;
      }
      const blob = new Blob(recordChunksRef.current, { type: mr.mimeType || 'audio/webm' });
      recordChunksRef.current = [];
      mediaRecorderRef.current = null;
      setRecording(false);
      if (blob.size < 200) return;
      const file = new File([blob], `vocal-${Date.now()}.webm`, { type: blob.type || 'audio/webm' });
      sendAttachment(file, 'audio', message.trim());
      setMessage('');
    };
    mr.stop();
  }, [message, sendAttachment]);

  const startRecording = useCallback(async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      alert('Enregistrement vocal non supporté sur cet appareil.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      recordStreamRef.current = stream;
      recordChunksRef.current = [];
      const mime = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : MediaRecorder.isTypeSupported('audio/webm')
          ? 'audio/webm'
          : '';
      const mr = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream);
      mr.ondataavailable = (e) => {
        if (e.data.size) recordChunksRef.current.push(e.data);
      };
      mr.start(200);
      mediaRecorderRef.current = mr;
      setRecording(true);
      setShowAttachMenu(false);
      setShowEmojiPicker(false);
    } catch {
      alert('Micro inaccessible ou refusé. Vérifiez les permissions du navigateur.');
    }
  }, []);

  const handleSend = async (e) => {
    e.preventDefault();
    if (recording) return;
    if (!message.trim() || !currentRoom?.slug) return;
    const body = message.trim();
    setMessage('');
    const slug = currentRoom.slug;
    const displayName = ownChatLabel();

    if (isDemoMode) {
      const userMsg = {
        id: 'demo-sent-' + Date.now(),
        body,
        isOwn: true,
        createdAt: new Date().toISOString(),
        displayName,
        messageType: 'text',
      };
      pushDemoUserMessage(userMsg);
      scheduleDemoReply();
      return;
    }

    try {
      const sent = await chat.send(slug, body, anonymous);
      setMessages((prev) => [...prev, mapSentToMessage(sent, displayName)]);
    } catch {
      setMessage(body);
    }
  };

  const insertEmoji = (emoji) => {
    setMessage((prev) => prev + emoji);
    inputRef.current?.focus();
  };

  const onPickImage = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    sendAttachment(file, 'image', message);
    setMessage('');
    setShowAttachMenu(false);
  };

  const onPickDocument = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    sendAttachment(file, 'file', message);
    setMessage('');
    setShowAttachMenu(false);
  };

  if (loading) {
    return (
      <div className="chat-page">
        <div className="chat-loading">
          <i className="bi bi-chat-dots" aria-hidden></i>
          <p>Chargement des salons...</p>
        </div>
      </div>
    );
  }

  if (!currentRoom) {
    return (
      <div className="chat-page">
        <header className="chat-header">
          <button type="button" className="chat-back" onClick={() => navigate(-1)} aria-label="Retour">
            <i className="bi bi-chevron-left"></i>
          </button>
          <div className="chat-header-title-wrap">
            <h1 className="chat-header-title">Chat</h1>
            <p className="chat-header-sub">Résidence UCAO UUT</p>
          </div>
          <span className="chat-header-spacer" aria-hidden />
        </header>
        <main className="chat-rooms-list">
          <p className="chat-rooms-hint">Choisissez un salon pour commencer.</p>
          {rooms.length === 0 ? (
            <p className="chat-empty">Aucun salon pour le moment.</p>
          ) : (
            <ul className="chat-rooms">
              {rooms.map((r) => (
                <li key={r.id}>
                  <button type="button" className="chat-room-card" onClick={() => setCurrentRoom(r)}>
                    <span className="chat-room-icon">
                      <i className="bi bi-chat-square-text"></i>
                    </span>
                    <div className="chat-room-info">
                      <strong>{r.name}</strong>
                      {r.description && <span>{r.description}</span>}
                    </div>
                    <i className="bi bi-chevron-right" aria-hidden></i>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </main>
      </div>
    );
  }

  return (
    <div className="chat-page">
      <header className="chat-header">
        <button type="button" className="chat-back" onClick={() => setCurrentRoom(null)} aria-label="Retour">
          <i className="bi bi-chevron-left"></i>
        </button>
        <div className="chat-header-title-wrap">
          <h1 className="chat-header-title">{currentRoom.name}</h1>
          <p className="chat-header-sub">Résidence UCAO UUT</p>
        </div>
        <button type="button" className="chat-info" aria-label="Informations">
          <i className="bi bi-info-circle"></i>
        </button>
      </header>

      <section className="chat-anonymity-bar">
        <div className="chat-anonymity-text">
          <strong>Passer en anonyme</strong>
          <span>Identité masquée aux autres résidents</span>
          {user?.chatPseudo?.trim() ? (
            <span className="chat-anonymity-pseudo-hint">Votre pseudo : « {user.chatPseudo.trim()} »</span>
          ) : (
            <span className="chat-anonymity-pseudo-hint">
              Définissez un pseudo dans <strong>Profil</strong> pour garder le même nom en anonyme.
            </span>
          )}
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={anonymous}
          className={`chat-toggle ${anonymous ? 'on' : ''}`}
          onClick={() => setAnonymous((a) => !a)}
        >
          <span className="chat-toggle-thumb" />
        </button>
      </section>

      <div ref={listRef} className="chat-messages">
        {anonymous && (
          <div className="chat-banner-anonymous">
            <i className="bi bi-incognito"></i>
            <span>
              {user?.chatPseudo?.trim()
                ? `Anonyme · ${user.chatPseudo.trim()}`
                : 'Vous discutez anonymement (nom tiré au sort si pas de pseudo)'}
            </span>
          </div>
        )}
        {messages.length === 0 && <p className="chat-welcome">Aucun message. Envoyez le premier !</p>}
        {messages.map((m) => (
          <div key={m.id} className={`chat-msg ${m.isOwn ? 'own' : 'other'}`}>
            {!m.isOwn && (
              <span className="chat-msg-avatar" style={{ background: getAvatarStyle(m.displayName).bg }}>
                <i className={`bi ${getAvatarStyle(m.displayName).icon}`}></i>
              </span>
            )}
            <div className="chat-msg-content">
              {m.isOwn ? (
                <>
                  <span className="chat-msg-meta">{formatTime(m.createdAt)}</span>
                  <span className="chat-msg-sender">{m.displayName || 'Vous'}</span>
                </>
              ) : (
                <span className="chat-msg-head">
                  <span className="chat-msg-sender">{m.displayName || 'Résident'}</span>
                  <span className="chat-msg-meta">{formatTime(m.createdAt)}</span>
                </span>
              )}
              <div className="chat-msg-bubble">
                <ChatMessageBubble m={m} />
              </div>
            </div>
          </div>
        ))}
      </div>

      <input ref={fileImageRef} type="file" accept="image/jpeg,image/png,image/gif,image/webp" className="chat-file-input-hidden" onChange={onPickImage} aria-hidden />
      <input
        ref={fileDocRef}
        type="file"
        accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
        className="chat-file-input-hidden"
        onChange={onPickDocument}
        aria-hidden
      />

      <div className="chat-input-outer">
        {recording && (
          <div className="chat-recording-banner" role="status">
            <span className="chat-recording-dot" aria-hidden />
            Enregistrement… Touchez le micro pour arrêter et envoyer
          </div>
        )}
        {showAttachMenu && (
          <div className="chat-attach-menu" ref={attachMenuRef} role="menu">
            <button type="button" className="chat-attach-item" role="menuitem" onClick={() => fileImageRef.current?.click()}>
              <i className="bi bi-image" aria-hidden />
              Photo
            </button>
            <button type="button" className="chat-attach-item" role="menuitem" onClick={() => fileDocRef.current?.click()}>
              <i className="bi bi-file-earmark-text" aria-hidden />
              Document
            </button>
          </div>
        )}
        {showEmojiPicker && (
          <div className="chat-emoji-popover" ref={emojiWrapRef}>
            <EmojiPicker
              theme="light"
              onEmojiClick={(emojiData) => {
                insertEmoji(emojiData.emoji);
              }}
              width="min(100vw - 48px, 320px)"
              height={360}
              lazyLoadEmojis
              previewConfig={{ showPreview: false }}
            />
          </div>
        )}

        <form onSubmit={handleSend} className="chat-input-bar">
          <button
            type="button"
            className="chat-input-action"
            aria-label="Joindre photo ou document"
            aria-expanded={showAttachMenu}
            onClick={(e) => {
              e.stopPropagation();
              setShowAttachMenu((v) => !v);
              setShowEmojiPicker(false);
            }}
          >
            <i className="bi bi-plus-lg"></i>
          </button>
          <input
            ref={inputRef}
            type="text"
            className="chat-input"
            placeholder={recording ? 'Enregistrement vocal…' : 'Message...'}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            autoComplete="off"
            disabled={recording}
          />
          <button
            type="button"
            className={`chat-input-action ${recording ? 'recording' : ''}`}
            aria-label={recording ? 'Arrêter et envoyer le vocal' : 'Enregistrer un message vocal'}
            onClick={(e) => {
              e.stopPropagation();
              if (recording) stopRecordingAndSend();
              else startRecording();
            }}
          >
            <i className="bi bi-mic-fill"></i>
          </button>
          <button
            type="button"
            className="chat-input-action"
            aria-label="Emojis"
            aria-expanded={showEmojiPicker}
            onClick={(e) => {
              e.stopPropagation();
              setShowEmojiPicker((v) => !v);
              setShowAttachMenu(false);
            }}
          >
            <i className="bi bi-emoji-smile"></i>
          </button>
          <button type="submit" className="chat-send" aria-label="Envoyer" disabled={!message.trim() || recording}>
            <i className="bi bi-send-fill"></i>
          </button>
        </form>
      </div>
    </div>
  );
}
