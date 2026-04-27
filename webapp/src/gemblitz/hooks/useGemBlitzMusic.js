import { useEffect, useRef } from 'react';

/** Si `src/gemblitz/music.mp3` existe, Vite le bundlera ; sinon tableau vide → fallback public. */
const musicGlob = import.meta.glob('../music.mp3', { eager: true, query: '?url', import: 'default' });
const musicBundled = Object.values(musicGlob)[0];
const MP3_PUBLIC = '/gemblitz/music.mp3';

/**
 * Musique : fichier bundlé (src/gemblitz/music.mp3) ou public/gemblitz/music.mp3, sinon arpège Web Audio.
 * @param {boolean} enabled
 * @param {React.MutableRefObject<HTMLAudioElement|null>} audioRef
 */
export function useGemBlitzMusic(enabled, audioRef) {
  const procRef = useRef(null);

  useEffect(() => {
    const audio = audioRef?.current;

    if (!enabled) {
      if (audio) {
        audio.pause();
        audio.currentTime = 0;
      }
      if (procRef.current) {
        clearInterval(procRef.current.interval);
        procRef.current.ctx?.close?.();
        procRef.current = null;
      }
      return;
    }

    let cancelled = false;

    const startProcedural = () => {
      if (cancelled) return;
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      try {
        const ctx = new Ctx();
        const master = ctx.createGain();
        master.gain.value = 0.07;
        master.connect(ctx.destination);
        const notes = [196, 246.94, 293.66, 349.23];
        let step = 0;
        const playNote = () => {
          if (cancelled || !procRef.current) return;
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.value = notes[step % notes.length];
          g.gain.setValueAtTime(0.14, ctx.currentTime);
          g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.42);
          osc.connect(g);
          g.connect(master);
          osc.start();
          osc.stop(ctx.currentTime + 0.45);
          step += 1;
        };
        playNote();
        const interval = setInterval(playNote, 480);
        procRef.current = { ctx, interval };
      } catch {
        /* ignore */
      }
    };

    const run = async () => {
      if (!audio) {
        startProcedural();
        return;
      }
      const bundled = typeof musicBundled === 'string' ? musicBundled : '';
      audio.preload = 'auto';
      audio.loop = true;
      audio.volume = 0.45;
      audio.setAttribute('playsinline', '');
      audio.setAttribute('webkit-playsinline', '');

      const tryPlayWithSrc = async (src) => {
        if (!src || cancelled) return false;
        audio.src = src;
        try {
          await audio.play();
          return true;
        } catch {
          return false;
        }
      };

      if (await tryPlayWithSrc(bundled)) return;
      if (await tryPlayWithSrc(MP3_PUBLIC)) return;
      if (!cancelled) startProcedural();
    };

    run();

    return () => {
      cancelled = true;
      if (audio) {
        audio.pause();
        audio.removeAttribute('src');
      }
      if (procRef.current) {
        clearInterval(procRef.current.interval);
        procRef.current.ctx?.close?.();
        procRef.current = null;
      }
    };
  }, [enabled, audioRef]);
}
