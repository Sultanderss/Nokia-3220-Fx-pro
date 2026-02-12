import React, { useState, useEffect, useRef, useCallback } from 'react';
console.log("📱 App.jsx EXECUTING");
import { Play, Mic, Phone, MessageSquare, BatteryCharging, Siren, Music, Settings, ChevronLeft, ChevronRight, Volume2, VolumeX, Wifi, Zap, Maximize2, Minimize2, Battery, Disc, Smartphone, Monitor, StopCircle, Upload, FileAudio, Edit3, Save, Trash2, Plus, X, Pause } from 'lucide-react';
import { Midi } from '@tonejs/midi';
import * as SF2 from './audioEngine.js';

window.SF2 = SF2;
const RINGTONES = {
  nokia: { n: "Nokia Tune", bpm: 150, pat: 'alt', notes: [[659, 0.5], [587, 0.5], [370, 1], [415, 1], [554, 0.5], [494, 0.5], [294, 1], [330, 1], [494, 0.5], [440, 0.5], [277, 1], [330, 1], [440, 2], [0, 2]] },
  escape: { n: "Escape", bpm: 200, pat: 'chase', notes: [[1568, 0.5], [0, 0.2], [1568, 0.5], [0, 0.2], [2093, 1], [1568, 0.5], [0, 0.2], [1568, 0.5], [0, 0.2], [1318, 1], [1046, 0.5], [1174, 0.5], [1318, 0.5], [1396, 0.5], [1568, 2], [0, 2]] },
  espionage: { n: "Espionage", bpm: 110, pat: 'pulse', notes: [[330, 1], [0, 0.2], [330, 1], [0, 0.2], [330, 1], [0, 0.2], [330, 1], [0, 1], [392, 1], [0, 0.2], [392, 1], [0, 0.2], [392, 1], [0, 0.2], [392, 1], [0, 1], [440, 2], [494, 1], [523, 3], [0, 2]] },
  badinerie: { n: "Badinerie", bpm: 140, pat: 'wave', notes: [[587, 0.5], [659, 0.5], [698, 0.5], [784, 0.5], [880, 0.5], [988, 0.5], [1175, 1], [988, 0.5], [880, 0.5], [784, 0.5], [698, 0.5], [659, 0.5], [587, 1], [0, 2]] },
  citybird: { n: "City Bird", bpm: 180, pat: 'bounce', notes: [[1568, 0.25], [0, 0.25], [1568, 0.25], [0, 0.25], [2093, 0.5], [0, 0.5], [1568, 0.25], [0, 0.25], [1568, 0.25], [0, 0.25], [1318, 1], [0, 1], [1568, 0.25], [0, 0.25], [1568, 0.25], [0, 0.25]] },
  jump: { n: "Jump", bpm: 140, pat: 'split', notes: [[392, 0.5], [494, 0.5], [587, 0.5], [494, 0.5], [392, 0.5], [494, 0.5], [587, 1], [0, 0.5], [523, 0.5], [659, 0.5], [784, 0.5], [659, 0.5], [523, 0.5], [659, 0.5], [784, 1], [0, 1]] },
  knots: { n: "Knots", bpm: 160, pat: 'wave', notes: [[440, 0.5], [554, 0.5], [659, 0.5], [880, 1], [659, 0.5], [554, 0.5], [440, 1], [330, 0.5], [415, 0.5], [494, 0.5], [659, 1], [494, 0.5], [415, 0.5], [330, 1]] },
  attraction: { n: "Attraction", bpm: 120, pat: 'chase', notes: [[262, 0.5], [330, 0.5], [392, 0.5], [523, 1], [392, 0.5], [330, 0.5], [262, 1], [294, 0.5], [349, 0.5], [440, 0.5], [587, 1], [440, 0.5], [349, 0.5], [294, 1]] },
  blue: { n: "Groovy Blue", bpm: 100, pat: 'bottom', notes: [[110, 1], [0, 0.5], [110, 0.5], [220, 1], [0, 1], [196, 1], [185, 0.5], [165, 0.5], [147, 1], [0, 1], [110, 1], [0, 0.5], [110, 0.5], [147, 1]] },
  rocket: { n: "Rocket", bpm: 200, pat: 'pulse', notes: [[220, 0.25], [262, 0.25], [330, 0.25], [440, 0.25], [523, 0.25], [659, 0.25], [880, 1], [0, 0.5], [880, 0.25], [659, 0.25], [523, 0.25], [440, 0.25], [330, 0.25], [262, 0.25], [220, 1]] }
};

const R_KEYS = Object.keys(RINGTONES);
const MODES = {
  call: { bpm: 180, col: '#ff5500', t: 30000 },
  chase: { bpm: 70, col: '#00ffff', t: 15000 },
  sos: { bpm: 120, col: '#ff0000', t: 10000 },
  battery: { bpm: 100, col: '#00ff00' },
  music: { bpm: 120, col: '#d946ef' },
  ringtone: { bpm: 0, col: '#ff9900' },
  midi: { bpm: 0, col: '#ff00ff' },
  mp3: { bpm: 0, col: '#00ff88' },
  custom: { bpm: 0, col: '#ffff00' }
};

// ============= MIDI UTILITIES =============
import { lightPat, getLEDsForNote, getColorForNote, analyzeMIDI, mapNoteLightsEditor, DESTINATION_MAP, COLOR_MAP, INTENSITY_MAP } from './visualEngine.js';
import { useMidiLogic } from './midiHandlers.js';


// ============= AUDIO ENGINE =============
const useAudio = (en) => {
  const oscs = useRef([]);
  const activeNotes = useRef(new Map());
  const anl = useRef(null);
  const strm = useRef(null);
  const mountedRef = useRef(true);
  const sf2Ready = useRef(false);

  const audioElement = useRef(null);
  const mediaSource = useRef(null);
  const mp3Analyser = useRef(null);

  useEffect(() => {
    if (audioElement.current) {
      audioElement.current.muted = !en;
    }
    SF2.setVolume(en ? 1.0 : 0.0);
  }, [en]);

  useEffect(() => {
    mountedRef.current = true;
    const unlock = () => {
      const ctx = SF2.getSharedContext();
      if (ctx && ctx.state === 'suspended') {
        ctx.resume().then(() => {
          console.log("🔊 Unified Audio Context Resumed");
          // Proactively load default SF2 on first interaction
          if (!SF2.estaCargado()) {
            SF2.cargarSoundFont().catch(e => console.warn("Auto-SF2 failed:", e));
          }
        });
      }
      // CRITICAL: Resume SF2 Engine Context too
      SF2.resumeContext && SF2.resumeContext();
    };
    document.addEventListener('touchstart', unlock, { once: true });
    document.addEventListener('click', unlock, { once: true });
    document.addEventListener('keydown', unlock, { once: true });
    return () => {
      mountedRef.current = false;
      document.removeEventListener('touchstart', unlock);
      document.removeEventListener('click', unlock);
      document.removeEventListener('keydown', unlock);
    };
  }, []);

  const init = useCallback(async () => {
    if (!en) return null;
    const ctx = SF2.getSharedContext();
    if (ctx && ctx.state === 'suspended') {
      await ctx.resume();
    }
    return ctx;
  }, [en]);

  // PLAYBACK MIDI CON SF2
  const playNote = useCallback(async (f, d = 0.5, midiNote = null, velocity = 0.8) => {
    if (f <= 0 || f > 20000) return;

    // INTENTAR USAR SF2 PRIMERO (sonido auténtico)
    if (en && midiNote !== null && SF2.estaCargado()) {
      SF2.tocarNota(midiNote, velocity, d, 0);
      return;
    }

    // FALLBACK: Usar oscillator si SF2 no está disponible
    const c = await init(); if (!c) return;

    try {
      if (midiNote !== null && activeNotes.current.has(midiNote)) {
        const prev = activeNotes.current.get(midiNote);
        try {
          prev.gain.gain.cancelScheduledValues(c.currentTime);
          prev.gain.gain.setValueAtTime(prev.gain.gain.value, c.currentTime);
          prev.gain.gain.exponentialRampToValueAtTime(0.001, c.currentTime + 0.05);
          prev.osc.stop(c.currentTime + 0.05);
        } catch { }
        activeNotes.current.delete(midiNote);
      }

      const o = c.createOscillator();
      const g = c.createGain();

      o.type = 'triangle';
      o.frequency.value = f;

      g.gain.setValueAtTime(0, c.currentTime);
      g.gain.linearRampToValueAtTime(0.25, c.currentTime + 0.015);
      g.gain.linearRampToValueAtTime(0.20, c.currentTime + 0.04);
      g.gain.setValueAtTime(0.20, c.currentTime + d - 0.08);
      g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + d);

      o.connect(g).connect(c.destination);

      oscs.current.push(o);
      if (midiNote !== null) {
        activeNotes.current.set(midiNote, { osc: o, gain: g });
      }

      o.onended = () => {
        oscs.current = oscs.current.filter(x => x !== o);
        if (midiNote !== null) activeNotes.current.delete(midiNote);
      };

      o.start();
      o.stop(c.currentTime + d);

    } catch (err) {
      console.error('Audio error:', err);
    }
  }, [init]);

  const play = useCallback(async (f, t = 'sine', d = 0.1) => {
    if (f <= 0) return;
    const c = await init(); if (!c) return;
    try {
      const o = c.createOscillator(), g = c.createGain();
      o.type = t;
      o.frequency.value = f;
      g.gain.setValueAtTime(0.5, c.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + d);
      o.connect(g).connect(c.destination);
      oscs.current.push(o);
      o.onended = () => oscs.current = oscs.current.filter(x => x !== o);
      o.start(); o.stop(c.currentTime + d);
    } catch (err) { }
  }, [init]);

  const loadMP3 = useCallback(async (file) => {
    const c = await init();
    if (!c) return null;

    try {
      if (!audioElement.current) {
        audioElement.current = new Audio();
        audioElement.current.crossOrigin = 'anonymous';
      }

      const url = URL.createObjectURL(file);
      audioElement.current.src = url;

      if (!mediaSource.current) {
        mediaSource.current = c.createMediaElementSource(audioElement.current);
        mp3Analyser.current = c.createAnalyser();
        mp3Analyser.current.fftSize = 2048; // Más resolución
        mp3Analyser.current.smoothingTimeConstant = 0.75;

        mediaSource.current.connect(mp3Analyser.current);
        mp3Analyser.current.connect(c.destination);
      }

      return {
        audio: audioElement.current,
        analyser: mp3Analyser.current,
        duration: 0
      };

    } catch (err) {
      console.error('Error loading MP3:', err);
      return null;
    }
  }, [init]);

  const playMP3 = useCallback(() => {
    if (audioElement.current) {
      audioElement.current.play().catch(e => console.error('Play error:', e));
    }
  }, []);

  const pauseMP3 = useCallback(() => {
    if (audioElement.current) {
      audioElement.current.pause();
    }
  }, []);

  const stopMP3 = useCallback(() => {
    if (audioElement.current) {
      audioElement.current.pause();
      audioElement.current.currentTime = 0;
    }
  }, []);

  const mic = useCallback(async () => {
    const c = await init();
    if (!c) return null;

    // Explicit resume for mobile
    if (c.state === 'suspended') await c.resume();

    if (anl.current) return anl.current;

    try {
      console.log("🎤 Requesting mic access...");
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!mountedRef.current) {
        stream.getTracks().forEach(t => t.stop());
        return null;
      }
      strm.current = stream;
      const a = c.createAnalyser();
      a.fftSize = 1024;
      a.smoothingTimeConstant = 0.2;

      const source = c.createMediaStreamSource(stream);
      source.connect(a);

      console.log("✅ Mic connected to analyser");
      return (anl.current = a);
    } catch (e) {
      console.error("🎤 Mic Error:", e);
      return null;
    }
  }, [init]);

  const stopMic = useCallback(() => {
    if (strm.current) {
      strm.current.getTracks().forEach(track => track.stop());
      strm.current = null;
    }
    anl.current = null;
  }, []);

  useEffect(() => () => {
    oscs.current.forEach(o => { try { o.stop(); o.disconnect() } catch { } });
    activeNotes.current.clear();
    if (strm.current) strm.current.getTracks().forEach(t => t.stop());
    if (audioElement.current) {
      audioElement.current.pause();
      audioElement.current.src = '';
    }
  }, []);
  return { play, playNote, init, mic, anl, stopMic, loadMP3, playMP3, pauseMP3, stopMP3, mp3Analyser };
};

// ============= UI COMPONENTS =============
// Pad: Renderiza un grupo de LEDs del Nokia 3220 con "Aura" AUTÉNTICA
// Soporta arrays de longitud variable (3 LEDs top, 2 LEDs bottom)
// Pad: Renderiza un grupo de LEDs del Nokia 3220 con "Aura" AUTÉNTICA
// Soporta arrays de longitud variable (3 LEDs top, 2 LEDs bottom)
const Pad = React.memo(({ s, p, v, zone, customColors, ia }) => {
  const intensities = v || [0];
  const count = intensities.length;
  const safeZone = zone || { r: 255, g: 150, b: 0 };

  // Calcular intensidad promedio del grupo
  const totalIntensity = intensities.reduce((sum, val) => sum + (val || 0), 0);
  const avgIntensity = count > 0 ? totalIntensity / count : 0;

  const isTop = p === 'top';
  const isLeft = s === 'left';

  // Proporciones reales del Nokia 3220
  const gripHeight = isTop ? '30%' : '18%';
  const gripWidth = '16px';

  // Altura de cada LED individual
  const ledHeight = count > 0 ? `${Math.floor(88 / count)}%` : '30%';

  // Helper para obtener color RGB de un LED específico
  const getLedRGB = (i) => {
    if (customColors && customColors[i]) {
      const c = customColors[i];
      if (typeof c === 'string' && c.startsWith('#')) {
        const hex = c.replace('#', '');
        return {
          r: parseInt(hex.substring(0, 2), 16) || 0,
          g: parseInt(hex.substring(2, 4), 16) || 0,
          b: parseInt(hex.substring(4, 6), 16) || 0
        };
      } else if (c && c.r !== undefined) {
        return c;
      }
    }
    return safeZone;
  };

  const gradientStops = intensities.map((intensity, i) => {
    const c = getLedRGB(i);
    const val = Math.max(0, Math.min(1, intensity || 0));
    const opacity = val * 0.95;
    const stopPos = count > 1 ? (i / (count - 1)) * 100 : 50;
    return `rgba(${c.r}, ${c.g}, ${c.b}, ${opacity}) ${stopPos}%`;
  }).join(', ');

  return (
    <div className="absolute" style={{
      width: gripWidth,
      height: gripHeight,
      top: isTop ? '15%' : 'auto',
      bottom: isTop ? 'auto' : '15%',
      [isLeft ? 'left' : 'right']: '-3px',
      pointerEvents: 'none',
      zIndex: 50,
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'space-evenly',
      alignItems: 'center',
      padding: '0'
    }}>
      {/* AURA (GELGRIPS): Ajustada para no ser tan ancha pero lo suficientemente brillante */}
      <div
        className="absolute transition-all duration-300"
        style={{
          inset: ia ? '-40px -60px' : '0',
          background: `radial-gradient(ellipse at center, rgba(${safeZone.r}, ${safeZone.g}, ${safeZone.b}, ${avgIntensity * 0.5}), transparent 85%)`,
          filter: ia ? 'blur(35px)' : 'blur(15px)',
          opacity: avgIntensity > 0.02 ? (ia ? 0.75 + avgIntensity * 0.25 : 0.5 + avgIntensity * 0.5) : 0,
          borderRadius: '50%',
          zIndex: -1,
          pointerEvents: 'none'
        }}
      />

      {/* Difusión interna del plástico */}
      <div
        className="absolute inset-0 transition-all duration-200"
        style={{
          background: `linear-gradient(${isTop ? 'to bottom' : 'to top'}, ${gradientStops})`,
          filter: ia ? 'blur(12px)' : 'blur(10px)',
          opacity: avgIntensity > 0.05 ? (ia ? 0.7 : 0.6) : 0,
          borderRadius: '12px',
          zIndex: -1
        }}
      />

      {/* LEDs individuales difuminados (Reflectores) */}
      {intensities.map((intensity, i) => {
        const c = getLedRGB(i);
        const val = Math.max(0, Math.min(1, intensity || 0));
        const isLit = val > 0.05;

        return (
          <div
            key={i}
            style={{
              width: '100%',
              height: ledHeight,
              borderRadius: '8px',
              backgroundColor: `rgba(${c.r}, ${c.g}, ${c.b}, ${isLit ? 0.95 : 0.02})`,
              boxShadow: isLit
                ? `0 0 ${ia ? 15 + val * 20 : 10 + val * 15}px ${ia ? 5 + val * 5 : val * 8}px rgba(${c.r}, ${c.g}, ${c.b}, ${val * 0.8})`
                : 'none',
              // Contorno definido (border) como pidió el usuario
              border: ia ? `2px solid rgba(${c.r}, ${c.g}, ${c.b}, ${isLit ? 0.9 : 0.05})` : `1px solid rgba(255,255,255,${isLit ? val * 0.8 : 0.05})`,
              filter: ia ? 'blur(1px)' : 'none',
              opacity: isLit ? 1 : 0.05,
              transition: isLit ? 'none' : 'all 0.4s cubic-bezier(0.4, 0, 0.2, 1)'
            }}
          />
        );
      })}
    </div>
  );
});



// Helper: MIDI velocity a intensidad LED con gamma correction
function velocityToIntensity(velocity) {
  const norm = Math.max(0, Math.min(127, velocity)) / 127;
  return Math.pow(norm, 0.7); // Gamma correction para percepción lineal
}

// FIX #3: Función para obtener LEDs activos según patrón y BPM
function getPatternLEDs(patternName, bpm = 120) {
  const now = Date.now();
  const beatMs = 60000 / bpm;
  const pos = (now % beatMs) / beatMs;

  switch (patternName) {
    case 'alt':
      if (pos < 0.45) return [0, 1, 2, 3, 4];
      if (pos < 0.55) return [];  // Gap
      if (pos < 0.95) return [5, 6, 7, 8, 9];
      return [];  // Gap final

    case 'chase':
      return [Math.floor(pos * 10)];

    case 'wave':
      const idx = Math.floor(pos * 10);
      return [idx, (idx + 1) % 10];

    case 'disco':
      return pos < 0.5 ? [0, 1, 2, 3, 4, 5, 6, 7, 8, 9] : [];

    case 'pulse':
      return pos < 0.5 ? [0, 1, 2, 3, 4, 5, 6, 7, 8, 9] : [];

    case 'bounce':
      const seq = [0, 1, 2, 3, 4, 4, 3, 2, 1, 0];
      const p = seq[Math.floor(pos * 10)];
      return [p, p + 5];

    case 'split':
      if (pos < 0.5) return [0, 4, 5, 9];
      return [2, 7];

    default:
      return [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
  }
}

const SimpleBtn = React.memo(({ icon, label, color, onClick, active }) => (
  <button onClick={onClick} className={`btn-tactile h-14 w-full flex-col gap-1.5 group ${active ? 'ring-1 ring-white/50 bg-neutral-900 shadow-inner' : ''}`}>
    <div className={`${color} opacity-80 group-hover:opacity-100 group-hover:scale-110 transition-all duration-300 drop-shadow-[0_0_8px_rgba(255,255,255,0.2)]`}>
      {React.cloneElement(icon, { size: 20, strokeWidth: 2.5 })}
    </div>
    <span className="text-[9px] font-bold text-neutral-400 group-hover:text-white tracking-widest uppercase transition-colors">{label}</span>
  </button>
));

// ============= CONTENT UI =============
// ============= CONTENT UI =============
const ContentUI = React.memo(({ go, cyc, rIdx, setCol, col, onMIDIUpload, midiFiles, onMP3Upload, mp3Files, openEditor, deleteMIDI, deleteMP3, sf2Info, onModeChange, snd, setSnd, mode }) => {
  const midiInputRef = useRef(null);
  const mp3InputRef = useRef(null);

  // Resume context on interaction
  const handleInteraction = () => {
    // Intentar reanudar audio en cualquier interacción
    if (window.AudioContext || window.webkitAudioContext) {
      // Acceder a la instancia global si existe (mala práctica pero efectiva para debug rápido)
      // Mejor: usar un evento global o simplemente confiar en que el usuario ya interactuó
    }
  };

  return (
    <div className="flex-1 flex flex-col h-full overflow-hidden screen-container text-shadow-sm select-none" onClickCapture={handleInteraction}>
      {/* Header Fijo - PREMIUM */}
      <header className="px-5 py-3 border-b border-white/5 flex items-center justify-between shrink-0 bg-black/60 backdrop-blur-md sticky top-0 z-30 ring-1 ring-white/5">
        <div className="flex flex-col">
          <h1 className="text-lg font-black tracking-tighter text-white drop-shadow-md flex items-center gap-1.5">
            NOKIA <span style={{ color: col, textShadow: `0 0 12px ${col}` }} className="transition-colors duration-500">FX</span>
          </h1>
          <span className="text-[7px] text-neutral-500 font-mono tracking-[0.2em] uppercase">Series 40 Emulator</span>
        </div>
        <button
          onClick={() => setSnd?.(!snd)}
          className={`w-8 h-8 rounded-full flex items-center justify-center transition-all duration-300 active:scale-95 ${snd ? 'bg-neutral-800 text-white shadow-[0_0_10px_rgba(255,255,255,0.05)] border border-white/10' : 'bg-red-900/10 text-red-500/70 border border-red-500/10'}`}
        >
          {snd ? <Volume2 size={14} /> : <VolumeX size={14} />}
        </button>
      </header>

      {/* Contenido Scrolleable */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 force-scroll relative z-10 pb-20 no-scrollbar">

        {/* Sección de Carga (Premium Cards) */}
        <section className="grid grid-cols-2 gap-4">
          <button onClick={() => mp3InputRef.current?.click()}
            className="btn-tactile h-20 flex-col gap-2 group hover:ring-1 hover:ring-emerald-500/30">
            <div className="w-8 h-8 rounded-full bg-emerald-500/10 flex items-center justify-center group-hover:bg-emerald-500/20 transition-colors shadow-inner">
              <Music size={18} className="text-emerald-400" />
            </div>
            <span className="text-[9px] font-bold text-neutral-500 group-hover:text-emerald-200 transition-colors tracking-widest uppercase">Import MP3</span>
          </button>

          <button onClick={() => midiInputRef.current?.click()}
            className="btn-tactile h-20 flex-col gap-2 group hover:ring-1 hover:ring-purple-500/30">
            <div className="w-8 h-8 rounded-full bg-purple-500/10 flex items-center justify-center group-hover:bg-purple-500/20 transition-colors shadow-inner">
              <FileAudio size={18} className="text-purple-400" />
            </div>
            <span className="text-[9px] font-bold text-neutral-500 group-hover:text-purple-200 transition-colors tracking-widest uppercase">Import MIDI</span>
          </button>
        </section>

        <input ref={mp3InputRef} type="file" accept=".mp3,audio/mpeg,audio/mp3" onChange={onMP3Upload} className="hidden" />
        <input ref={midiInputRef} type="file" accept="audio/midi,audio/x-midi,audio/mid,.mid,.midi,*/*" onChange={onMIDIUpload} className="hidden" />

        {/* Biblioteca Dinámica */}
        {(mp3Files.length > 0 || midiFiles.length > 0) ? (
          <section className="glass-panel rounded-xl overflow-hidden shadow-lg border-white/5">
            <div className="px-3 py-2 bg-white/5 border-b border-white/5 text-[9px] font-bold text-neutral-500 uppercase tracking-widest flex justify-between items-center backdrop-blur-md">
              <span>Library</span>
              <span className="bg-neutral-800 px-1.5 py-0.5 rounded text-neutral-300 text-[8px] font-mono border border-white/5">{mp3Files.length + midiFiles.length}</span>
            </div>
            <div className="max-h-32 overflow-y-auto custom-scrollbar bg-black/20">
              {mp3Files.map((f, i) => (
                <div key={`mp3-${i}`} className="flex items-center gap-3 px-3 py-2.5 border-b border-white/5 last:border-0 hover:bg-white/5 transition-colors group">
                  <div className="w-6 h-6 rounded bg-emerald-900/20 flex items-center justify-center shrink-0 border border-emerald-500/10">
                    <Music size={12} className="text-emerald-500/70" />
                  </div>
                  <button onClick={() => go('mp3', f.name, i)} className="flex-1 text-left min-w-0">
                    <div className="text-xs font-medium text-neutral-300 truncate group-hover:text-white transition-colors">{f.name}</div>
                  </button>
                  <button onClick={(e) => { e.stopPropagation(); deleteMP3(i); }} className="p-2 hover:bg-red-500/20 text-red-500 rounded transition-all shrink-0">
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
              {midiFiles.map((f, i) => (
                <div key={`midi-${i}`} className="flex items-center gap-3 px-3 py-2.5 border-b border-white/5 last:border-0 hover:bg-white/5 transition-colors group">
                  <div className="w-6 h-6 rounded bg-purple-900/20 flex items-center justify-center shrink-0 border border-purple-500/10">
                    <FileAudio size={12} className="text-purple-500/70" />
                  </div>
                  <button onClick={() => go('midi', f.name, i)} className="flex-1 text-left min-w-0">
                    <div className="text-xs font-medium text-neutral-300 truncate group-hover:text-white transition-colors">{f.name}</div>
                  </button>
                  <button onClick={(e) => { e.stopPropagation(); deleteMIDI(i); }} className="p-2 hover:bg-red-500/20 text-red-500 rounded transition-all shrink-0">
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          </section>
        ) : null}

        {/* Botones de Efectos (Compact Grid) */}
        <section className="space-y-1.5">
          <div className="flex items-center gap-2 mb-1 px-1">
            <h3 className="text-[9px] font-bold text-neutral-600 uppercase tracking-widest">System Modes</h3>
            <div className="h-px bg-white/5 flex-1"></div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <SimpleBtn icon={<Mic />} label="Party" color="text-fuchsia-400" onClick={() => go('music', 'Party Mode')} active={mode === 'music'} />
            <SimpleBtn icon={<Phone />} label="Call" color="text-orange-400" onClick={() => go('call', 'Incoming Call')} active={mode === 'call'} />
            <SimpleBtn icon={<BatteryCharging />} label="Charge" color="text-green-400" onClick={() => go('battery', 'Charging')} active={mode === 'battery'} />
            <SimpleBtn icon={<Siren />} label="SOS" color="text-red-500" onClick={() => go('sos', 'SOS Alert')} active={mode === 'sos'} />
          </div>
        </section>

        {/* Selector de Ringtone (Premium Compact) */}
        <section className="glass-panel rounded-xl p-1 relative overflow-hidden group">
          <div className="absolute inset-0 bg-blue-500/5 group-hover:bg-blue-500/10 transition-colors"></div>
          <div className="relative flex items-center justify-between z-10">
            <button onClick={(e) => cyc(e, -1)} className="p-3 text-white/40 hover:text-white active:scale-90 transition-all">
              <ChevronLeft size={20} />
            </button>
            <button onClick={() => go('ringtone', RINGTONES[R_KEYS[rIdx]].n)} className="flex-1 text-center py-2 flex flex-col items-center gap-0.5 active:scale-95 transition-transform">
              <span className="text-[8px] font-bold text-blue-400 uppercase tracking-[0.2em]">Ringtone</span>
              <span className="text-xs font-bold text-white tracking-wide truncate max-w-[150px]">{RINGTONES[R_KEYS[rIdx]].n}</span>
            </button>
            <button onClick={(e) => cyc(e, 1)} className="p-3 text-white/40 hover:text-white active:scale-90 transition-all">
              <ChevronRight size={20} />
            </button>
          </div>
        </section>

        {/* Editor y Color */}
        <section className="flex gap-3 pt-1 pb-6">
          <button onClick={openEditor} className="flex-1 btn-tactile h-14 gap-3 group">
            <Edit3 size={16} className="text-yellow-400 group-hover:text-yellow-200 transition-colors" />
            <div className="flex flex-col items-start">
              <span className="text-[10px] font-bold text-white">Editor</span>
              <span className="text-[8px] text-neutral-500 group-hover:text-neutral-400">Custom Lights</span>
            </div>
          </button>

          <div className="h-14 px-3 bg-neutral-900/80 border border-white/5 rounded-xl flex items-center gap-2 backdrop-blur-md shadow-inner">
            {['#ff0055', '#33ff00', '#00ffff', '#ff9900', '#aa00ff'].map(c => (
              <button key={c} onClick={() => setCol(c)}
                className={`w-5 h-5 rounded-full transition-all duration-300 hover:scale-125 ${col === c ? 'ring-1.5 ring-white scale-110 shadow-[0_0_10px_var(--color-shadow)]' : 'opacity-40 hover:opacity-100'}`}
                style={{ background: c, '--color-shadow': c }}
                aria-label={`Color ${c}`}
              />
            ))}
          </div>
        </section>
      </div>
    </div>
  );
});

// ============= PHONE CONTENT (Active State) =============
const PhoneContent = React.memo(({ on, txt, col, mode, handleStop, handleBack, go, cyc, rIdx, setCol, onMIDIUpload, midiFiles, onMP3Upload, mp3Files, openEditor, deleteMIDI, deleteMP3, mp3Playing, toggleMP3, midiPlaying, toggleMIDI, sf2Info, sf2Ready, sf2List, activeSF2Index, onChangeSF2, onSF2Upload, onSF2Delete, onModeChange, snd, setSnd, isAuthentic, setIsAuthentic, openLcOptions, lts }) => {
  const sf2InputRef = useRef(null);
  // Determinar si hay actividad visual para esconder los paneles (como pidió el usuario)
  const hidePanels = (mode === 'midi' && midiPlaying) || (mode === 'mp3' && mp3Playing) || (mode === 'music');

  if (on && txt) {
    return (
      <div className="flex-1 flex flex-col items-center p-6 screen-container h-full relative overflow-y-auto custom-scrollbar no-scrollbar scroll-smooth">
        <div className="absolute inset-0 opacity-15 overflow-hidden" style={{ background: `radial-gradient(circle at center, ${col}, transparent 70%)` }}></div>
        <div className="absolute inset-0 bg-black/40 backdrop-blur-[1px]"></div>

        <div className="w-full flex justify-between items-center relative z-10 pt-1 pb-4 opacity-50 shrink-0">
          <div className="flex gap-1.5">
            <div className="w-1 h-1 rounded-full bg-white"></div>
            <div className="w-1 h-1 rounded-full bg-white"></div>
            <div className="w-1 h-1 rounded-full bg-white/30"></div>
          </div>
          <Battery size={14} className="text-white" />
        </div>

        <div className="flex-1 flex flex-col items-center justify-center w-full relative z-10 py-4 gap-6 min-h-0">
          <div className={`transition-all duration-700 flex flex-col items-center ${hidePanels ? 'scale-90 -mt-8' : 'scale-100'}`}>
            <div className={`p-8 rounded-full border border-white/10 backdrop-blur-xl bg-gradient-to-br from-white/5 to-transparent shadow-2xl relative group mb-4`}>
              <div className="absolute inset-0 rounded-full opacity-40 blur-xl animate-glow" style={{ background: col }}></div>
              {mode === 'mp3' ? <Music size={48} style={{ color: col, filter: `drop-shadow(0 0 10px ${col})` }} /> :
                mode === 'midi' ? <FileAudio size={48} style={{ color: col, filter: `drop-shadow(0 0 10px ${col})` }} /> :
                  mode === 'music' ? <Mic size={56} style={{ color: col, filter: `drop-shadow(0 0 10px ${col})` }} /> :
                    <Play size={56} style={{ color: col, filter: `drop-shadow(0 0 10px ${col})` }} />}
            </div>

            <h2 className={`font-black text-center mb-1 text-white tracking-tight drop-shadow-xl max-w-[90%] leading-tight ${hidePanels ? 'text-lg opacity-40' : 'text-xl'}`}>{txt}</h2>
            <div className={`flex items-center gap-2 transition-opacity duration-700 ${hidePanels ? 'opacity-20' : 'opacity-100'}`}>
              <div className="w-1 h-1 rounded-full animate-ping" style={{ background: col }}></div>
              <span className="text-[9px] font-bold text-white/50 uppercase tracking-[0.2em]">{mode === 'midi' ? 'MIDI Engine' : 'Playback Active'}</span>
            </div>
          </div>

          {(mode === 'midi') && (
            <div className={`w-full flex flex-col gap-3 animate-slide-up transition-all duration-1000 ${hidePanels ? 'opacity-[0.02] scale-90 blur-lg pointer-events-none' : 'opacity-100 scale-100 blur-none'}`}>
              <div className={`w-full glass-panel rounded-xl p-3 border-purple-500/20`}>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[10px] font-bold text-purple-300 uppercase tracking-tighter">SoundFont Engine</span>
                  <span className={`text-[8px] font-black px-1.5 py-0.5 rounded ${sf2Ready ? 'bg-green-500/20 text-green-300' : 'bg-red-500/20 text-red-300'}`}>
                    {sf2Ready ? 'READY' : 'LOADING'}
                  </span>
                </div>
                <div className="flex gap-2 overflow-x-auto pb-1 custom-scrollbar">
                  {sf2List && sf2List.map((sf2, idx) => (
                    <div key={idx} className="relative flex-shrink-0 group/sf2">
                      <button onClick={() => onChangeSF2(idx)}
                        className={`px-3 py-1.5 rounded-lg text-[9px] font-bold border transition-all ${activeSF2Index === idx ? 'bg-purple-500 text-white border-purple-400 shadow-[0_0_8px_rgba(168,85,247,0.3)]' : 'bg-black/30 text-white/40 border-transparent hover:border-white/20'}`}>
                        {sf2.name}
                      </button>
                      {!sf2.isDefault && (
                        <button onClick={(e) => { e.stopPropagation(); onSF2Delete(idx); }} className="absolute -top-1 -right-1 bg-red-600 text-white rounded-full p-0.5 opacity-0 group-hover/sf2:opacity-100 hover:bg-red-500 transition-all shadow-lg z-20">
                          <X size={8} />
                        </button>
                      )}
                    </div>
                  ))}
                  <button onClick={() => sf2InputRef.current?.click()} className="flex-shrink-0 px-3 py-1.5 rounded-lg border border-white/10 text-white/30 text-[9px] font-bold hover:bg-white/5 hover:text-white transition-colors">
                    + LOAD
                  </button>
                </div>
                <input ref={sf2InputRef} type="file" accept="audio/x-soundfont,.sf2,.soundfont,*/*" onChange={onSF2Upload} className="hidden" />
              </div>

              <div className={`w-full glass-panel rounded-xl p-3 border-yellow-500/20`}>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[10px] font-bold text-yellow-300 uppercase tracking-tighter">LIGHTS CONTROL System</span>
                  <button onClick={openLcOptions} className="bg-white/10 p-1.5 rounded-lg hover:bg-white/20 transition-colors">
                    <Settings size={12} className="text-white/70" />
                  </button>
                </div>
                <div className="flex items-center justify-between bg-black/40 p-2 rounded-lg border border-white/5">
                  <span className="text-[9px] font-bold text-neutral-500">MODE</span>
                  <button onClick={() => setIsAuthentic(!isAuthentic)} className={`text-[8px] font-black px-3 py-1.5 rounded-md border transition-all uppercase tracking-widest ${isAuthentic ? 'bg-yellow-500/20 text-yellow-300 border-yellow-500/30' : 'bg-blue-500/20 text-blue-300 border-blue-500/30'}`}>
                    {isAuthentic ? 'Authentic LC' : 'Creative FX'}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className={`w-full max-w-[320px] flex gap-3 relative z-10 pt-4 pb-8 shrink-0 transition-all duration-1000 ${hidePanels ? 'opacity-20 blur-[1px]' : 'opacity-100 blur-none'}`}>
          <button onClick={handleBack} className="w-14 h-14 bg-neutral-800 hover:bg-neutral-700 rounded-2xl flex items-center justify-center transition-all active:scale-95 border border-white/10 shadow-lg group">
            <ChevronLeft size={28} className="text-white/60 group-hover:text-white transition-colors" />
          </button>

          {(mode === 'mp3' || mode === 'midi') && (
            <button onClick={mode === 'mp3' ? toggleMP3 : toggleMIDI} className="flex-1 btn-primary h-14 rounded-2xl font-black text-[10px] text-black flex items-center justify-center gap-2 transition-all hover:scale-[1.02] active:scale-95 shadow-lg tracking-widest uppercase">
              {((mode === 'mp3' && mp3Playing) || (mode === 'midi' && midiPlaying)) ? <Pause size={20} fill="black" /> : <Play size={20} fill="black" />}
              <span>{(mode === 'mp3' && mp3Playing) || (mode === 'midi' && midiPlaying) ? 'PAUSE' : 'PLAY'}</span>
            </button>
          )}

          <button onClick={handleStop} className="flex-1 btn-danger h-14 rounded-2xl font-black text-[10px] text-white flex items-center justify-center gap-2 transition-all hover:scale-[1.02] active:scale-95 shadow-lg tracking-widest uppercase">
            <StopCircle size={20} />
            <span>STOP</span>
          </button>
        </div>
      </div>
    );
  }

  return <ContentUI go={go} cyc={cyc} rIdx={rIdx} setCol={setCol} col={col} onMIDIUpload={onMIDIUpload} midiFiles={midiFiles} onMP3Upload={onMP3Upload} mp3Files={mp3Files} openEditor={openEditor} deleteMIDI={deleteMIDI} deleteMP3={deleteMP3} sf2Info={sf2Info} onModeChange={onModeChange} snd={snd} setSnd={setSnd} mode={mode} />;
});

// ============= LIGHTS EDITOR =============
const LightsEditor = ({ onClose, onPlay }) => {
  const [pattern, setPattern] = useState(Array(10).fill(0));

  const toggleLED = (idx) => {
    setPattern(prev => {
      const next = [...prev];
      next[idx] = next[idx] > 0 ? 0 : 1;
      return next;
    });
  };

  const allOn = () => setPattern(Array(10).fill(1));
  const allOff = () => setPattern(Array(10).fill(0));

  // LED button component
  const LEDButton = ({ idx, label }) => (
    <button
      onClick={() => toggleLED(idx)}
      className={`w-10 h-10 rounded-lg border-2 transition-all duration-150 flex items-center justify-center text-[8px] font-mono ${pattern[idx] > 0
        ? 'bg-green-500/80 border-green-400 shadow-[0_0_15px_4px_rgba(34,197,94,0.5)] text-white'
        : 'bg-neutral-800/50 border-white/10 text-neutral-600'
        }`}
    >
      {label}
    </button>
  );

  return (
    <div className="absolute inset-0 bg-black/95 z-40 flex flex-col p-6 animate-fade-in">
      <div className="flex justify-between items-center mb-6 pb-4 border-b border-white/10">
        <h2 className="text-xl font-black text-white tracking-tighter">LIGHTS EDITOR</h2>
        <button onClick={onClose} className="p-2 bg-white/10 rounded-full hover:bg-white/20 transition-colors">
          <X size={20} className="text-white" />
        </button>
      </div>

      {/* Nokia 3220 LED Grid (3-3-2-2 Layout) */}
      <div className="flex-1 flex flex-col items-center justify-center gap-8">
        <span className="text-[9px] text-neutral-500 uppercase tracking-widest">Top LEDs</span>
        <div className="flex gap-12">
          {/* Top Left (3 LEDs) */}
          <div className="flex flex-col gap-3">
            <LEDButton idx={0} label="V7" />
            <LEDButton idx={1} label="V5" />
            <LEDButton idx={2} label="V6" />
          </div>
          {/* Top Right (3 LEDs) */}
          <div className="flex flex-col gap-3">
            <LEDButton idx={3} label="V3" />
            <LEDButton idx={4} label="V2" />
            <LEDButton idx={5} label="V4" />
          </div>
        </div>

        <span className="text-[9px] text-neutral-500 uppercase tracking-widest">Bottom LEDs</span>
        <div className="flex gap-12">
          {/* Bottom Left (2 LEDs) */}
          <div className="flex flex-col gap-3">
            <LEDButton idx={6} label="V8" />
            <LEDButton idx={7} label="V11" />
          </div>
          {/* Bottom Right (2 LEDs) */}
          <div className="flex flex-col gap-3">
            <LEDButton idx={8} label="V10" />
            <LEDButton idx={9} label="V9" />
          </div>
        </div>
      </div>

      {/* Controls */}
      <div className="flex gap-3 mt-6">
        <button onClick={allOn} className="flex-1 py-3 bg-green-500/20 text-green-300 rounded-xl text-xs font-bold border border-green-500/20 hover:bg-green-500/30 transition-colors">
          ALL ON
        </button>
        <button onClick={allOff} className="flex-1 py-3 bg-red-500/20 text-red-300 rounded-xl text-xs font-bold border border-red-500/20 hover:bg-red-500/30 transition-colors">
          ALL OFF
        </button>
        <button onClick={() => onPlay?.(pattern)} className="flex-1 py-3 bg-purple-500/20 text-purple-300 rounded-xl text-xs font-bold border border-purple-500/20 hover:bg-purple-500/30 transition-colors flex items-center justify-center gap-2">
          <Play size={14} /> PLAY
        </button>
      </div>
    </div>
  );
};

// ============= LC OPTIONS PANEL =============
const LcOptionsPanel = ({ settings, setSettings, onClose }) => {
  return (
    <div className="absolute inset-0 bg-black/90 z-40 flex flex-col p-6 animate-fade-in custom-scrollbar overflow-y-auto">
      <div className="flex justify-between items-center mb-6 pb-4 border-b border-white/10">
        <h2 className="text-xl font-black text-white tracking-tighter">LC OPTIONS</h2>
        <button onClick={onClose} className="p-2 bg-white/10 rounded-full hover:bg-white/20 transition-colors">
          <X size={20} className="text-white" />
        </button>
      </div>

      {/* AUDIO STATUS & TROUBLESHOOT */}
      <div className="flex items-center justify-between p-3 bg-white/5 rounded-xl border border-white/5 mb-6">
        <div className="flex flex-col gap-0.5">
          <div className="flex items-center gap-2">
            <div className={`w-1.5 h-1.5 rounded-full ${SF2.estaCargado() ? 'bg-green-500 animate-pulse' : 'bg-red-500'}`} />
            <span className="text-[10px] font-black uppercase tracking-widest text-white/40">Engine Status</span>
          </div>
          <span className="text-[11px] font-mono text-white/80">{SF2.getInfo().contextState.toUpperCase()} / {SF2.getInfo().name}</span>
        </div>
        <button
          onClick={() => { SF2.resumeContext(); SF2.playTestTone(); }}
          className="px-4 py-2 bg-green-500/10 hover:bg-green-500/20 active:scale-95 transition-all text-[10px] font-black text-green-400 border border-green-500/30 rounded-lg uppercase tracking-tighter"
        >
          Fix & Test Audio
        </button>
      </div>

      <div className="space-y-6">
        {/* DESTINATION MAPPING */}
        <div className="bg-white/5 p-4 rounded-xl border border-white/5">
          <h3 className="text-xs font-bold text-neutral-400 uppercase tracking-widest mb-3">Target Lights</h3>
          <div className="grid gap-2">
            {[
              { id: DESTINATION_MAP.STANDARD_1, label: 'Standard 1' },
              { id: DESTINATION_MAP.STANDARD_2, label: 'Standard 2' },
              { id: DESTINATION_MAP.STANDARD_3, label: 'Standard 3' },
              { id: DESTINATION_MAP.ALL_LIGHTS, label: 'All Lights' },
              { id: DESTINATION_MAP.RANDOM, label: 'Random' },
            ].map(opt => (
              <label key={opt.id} className="flex items-center gap-3 p-2 rounded-lg hover:bg-white/5 cursor-pointer transition-colors">
                <div className={`w-4 h-4 rounded-full border flex items-center justify-center ${settings.destination === opt.id ? 'border-green-500 bg-green-500/20' : 'border-white/20'}`}>
                  {settings.destination === opt.id && <div className="w-2 h-2 rounded-full bg-green-500"></div>}
                </div>
                <input
                  type="radio"
                  name="destination"
                  className="hidden"
                  checked={settings.destination === opt.id}
                  onChange={() => setSettings(s => ({ ...s, destination: opt.id }))}
                />
                <span className={`text-xs font-medium ${settings.destination === opt.id ? 'text-white' : 'text-neutral-400'}`}>{opt.label}</span>
              </label>
            ))}
          </div>
        </div>

        {/* COLOR MAPPING */}
        <div className="bg-white/5 p-4 rounded-xl border border-white/5">
          <h3 className="text-xs font-bold text-neutral-400 uppercase tracking-widest mb-3">Color Mapping</h3>
          <div className="grid gap-2">
            {[
              { id: COLOR_MAP.STANDARD, label: 'Standard (Pitch)' },
              { id: COLOR_MAP.ALL_GREEN, label: 'All Green' },
              { id: COLOR_MAP.ALL_RED, label: 'All Red' },
              { id: COLOR_MAP.ALL_YELLOW, label: 'All Yellow' },
              { id: COLOR_MAP.RANDOM, label: 'Random' },
            ].map(opt => (
              <label key={opt.id} className="flex items-center gap-3 p-2 rounded-lg hover:bg-white/5 cursor-pointer transition-colors">
                <div className={`w-4 h-4 rounded-full border flex items-center justify-center ${settings.color === opt.id ? 'border-purple-500 bg-purple-500/20' : 'border-white/20'}`}>
                  {settings.color === opt.id && <div className="w-2 h-2 rounded-full bg-purple-500"></div>}
                </div>
                <input
                  type="radio"
                  name="color"
                  className="hidden"
                  checked={settings.color === opt.id}
                  onChange={() => setSettings(s => ({ ...s, color: opt.id }))}
                />
                <span className={`text-xs font-medium ${settings.color === opt.id ? 'text-white' : 'text-neutral-400'}`}>{opt.label}</span>
              </label>
            ))}
          </div>
        </div>

        {/* INTENSITY MAPPING */}
        <div className="bg-white/5 p-4 rounded-xl border border-white/5">
          <h3 className="text-xs font-bold text-neutral-400 uppercase tracking-widest mb-3">Intensity</h3>
          <div className="grid gap-2">
            {[
              { id: INTENSITY_MAP.VELOCITY, label: 'Velocity Based' },
              { id: INTENSITY_MAP.FULL, label: 'Always 100%' },
              { id: INTENSITY_MAP.RANDOM, label: 'Random' },
            ].map(opt => (
              <label key={opt.id} className="flex items-center gap-3 p-2 rounded-lg hover:bg-white/5 cursor-pointer transition-colors">
                <div className={`w-4 h-4 rounded-full border flex items-center justify-center ${settings.intensity === opt.id ? 'border-blue-500 bg-blue-500/20' : 'border-white/20'}`}>
                  {settings.intensity === opt.id && <div className="w-2 h-2 rounded-full bg-blue-500"></div>}
                </div>
                <input
                  type="radio"
                  name="intensity"
                  className="hidden"
                  checked={settings.intensity === opt.id}
                  onChange={() => setSettings(s => ({ ...s, intensity: opt.id }))}
                />
                <span className={`text-xs font-medium ${settings.intensity === opt.id ? 'text-white' : 'text-neutral-400'}`}>{opt.label}</span>
              </label>
            ))}
          </div>
        </div>
      </div>
    </div >
  );
};

// ============= DEBUG PANEL =============
const DebugPanel = ({ activeLights }) => {
  if (!activeLights || activeLights.size === 0) return null;

  return (
    <div className="fixed bottom-4 right-4 bg-black/90 text-white p-3 rounded-lg text-[10px] font-mono border border-white/10 shadow-2xl z-50 max-h-64 overflow-auto pointer-events-none select-none">
      <div className="font-bold mb-2 text-green-400 border-b border-white/10 pb-1">LIGHTS ENGINE DEBUG</div>
      {Array.from(activeLights.entries()).map(([key, data]) => (
        <div key={key} className="mb-1 flex items-center gap-2">
          <span className="text-neutral-400 w-4">{key}:</span>
          <span className="text-yellow-300">LEDs: [{data.leds.join(',')}]</span>
          <span className="w-3 h-3 rounded-sm border border-white/20" style={{ background: data.color }}></span>
          {/* Mostramos intensidad si existiera, o al menos el color */}
        </div>
      ))}
    </div>
  );
};

// ============= MAIN APP =============
export default function App() {
  const [on, setOn] = useState(false), [mode, setMode] = useState('call'), [snd, setSnd] = useState(true);
  const [lts, setLts] = useState(Array(10).fill(0)), [col, setCol] = useState('#FF9600'), [txt, setTxt] = useState('');
  // Sistema de zones RGB auténtico Nokia 3220 (RH-37)
  const [zones, setZones] = useState({
    top: { r: 255, g: 150, b: 0, a: 1.0 },   // TOP: naranja brillante, sin shielding
    grip: { r: 220, g: 130, b: 0, a: 0.57 }   // GRIP: naranja oscuro, shielding -35%
  });
  const [rIdx, setRIdx] = useState(0), req = useRef(null), step = useRef(0), last = useRef(0), tIdx = useRef(0);
  const nextNoteTime = useRef(0);
  // Modo de pantalla: false = fullscreen (por defecto), true = device frame
  const [isDeviceMode, setIsDeviceMode] = useState(false);
  const { play, playNote, init, mic, anl, stopMic, loadMP3, playMP3, pauseMP3, stopMP3, mp3Analyser } = useAudio(snd);

  const [midiFiles, setMidiFiles] = useState([]);
  const [currentMIDI, setCurrentMIDI] = useState(null);
  const midiEventsRef = useRef([]);
  const midiEventIdxRef = useRef(0);
  const midiStartTimeRef = useRef(0);
  const activeMIDILights = useRef(new Map());
  const persistenceRef = useRef(Array(10).fill(0));
  const strobePhaseRef = useRef(0);

  const [mp3Files, setMP3Files] = useState([]);
  const [currentMP3, setCurrentMP3] = useState(null);
  const [mp3Playing, setMP3Playing] = useState(false);
  const [midiPlaying, setMidiPlaying] = useState(false); // Estado para reproducción MIDI
  const colorRotation = useRef(0);

  // SF2 SoundFont state - Sistema de múltiples SF2s
  const [sf2List, setSf2List] = useState([
    { name: 'Nokia 3220', url: '/nokia3220.sf2', isDefault: true }
  ]); // Lista de SF2s disponibles
  const [activeSF2Index, setActiveSF2Index] = useState(0); // Índice del SF2 activo
  const [sf2Info, setSf2Info] = useState({ loaded: false, name: 'Cargando...' });
  const [sf2Ready, setSf2Ready] = useState(false);

  // Cargar SF2 por defecto al inicio
  useEffect(() => {
    const loadDefault = async () => {
      try {
        await SF2.cargarSoundFont('/nokia3220.sf2');
        setSf2Info({ loaded: true, name: 'Nokia 3220' });
        setSf2Ready(true);
      } catch (err) {
        console.error("Error inicializando SF2:", err);
        setSf2Info({ loaded: false, name: 'Error' });
      }
    };
    loadDefault();
  }, []);

  // Authentic Lights Control System State
  const [ltsColors, setLtsColors] = useState(Array(10).fill(null)); // Colores individuales por LED
  const [isAuthentic, setIsAuthentic] = useState(false); // Modo Auténtico vs Creativo
  const [showLcOptions, setShowLcOptions] = useState(false); // Mostrar panel de opciones LC
  const [showEditor, setShowEditor] = useState(false); // Mostrar editor visual

  const [authenticSettings, setAuthenticSettings] = useState({
    destination: DESTINATION_MAP.STANDARD_1,
    color: COLOR_MAP.STANDARD,
    intensity: INTENSITY_MAP.VELOCITY
  });


  const [showDebug, setShowDebug] = useState(false); // DEBUG TOGGLE
  const [customSeq, setCustomSeq] = useState(null);

  // --- STALE CLOSURE PREVENTION ---
  // Guardamos los estados críticos en un Ref para que el loop (useCallback) 
  // siempre vea la versión más reciente sin tener que recrear el loop y causar lag.
  const appStateRef = useRef({ on, mode, currentMIDI, midiPlaying, currentMP3, col, snd, isAuthentic, authenticSettings });
  useEffect(() => {
    appStateRef.current = { on, mode, currentMIDI, midiPlaying, currentMP3, col, snd, isAuthentic, authenticSettings };
  }, [on, mode, currentMIDI, midiPlaying, currentMP3, col, snd, isAuthentic, authenticSettings]);

  // DEBUG SHORTCUT
  useEffect(() => {
    const handleKey = (e) => {
      if ((e.key === 'd' || e.key === 'D') && !e.repeat) {
        setShowDebug(prev => !prev);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, []);



  // Cargar SF2 por defecto al inicio (Diferido para no bloquear UI)


  // Handler para importar SF2 personalizado
  const handleSF2Upload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    console.log("📂 Iniciando carga de SF2:", file.name);
    const wasMidiPlaying = midiPlaying;
    const currentMidiBuffer = currentMIDI?.arrayBuffer;

    try {
      const arrayBuffer = await file.arrayBuffer();
      if (arrayBuffer.byteLength === 0) throw new Error("El archivo está vacío");

      // 1. Cargar en el motor PRIMERO
      await SF2.cargarSoundFontDesdeBuffer(arrayBuffer.slice(0));
      console.log("✅ SoundFont cargado en el motor");

      // 2. Actualizar estados después del éxito
      const sf2Name = file.name.replace(/\.[^/.]+$/, "");
      const newSf2 = { name: sf2Name, buffer: arrayBuffer, isDefault: false };

      setSf2List(prev => [...prev, newSf2]);
      setActiveSF2Index(sf2List.length);
      setSf2Info({ loaded: true, name: file.name });
      setSf2Ready(true);

      if (wasMidiPlaying && currentMidiBuffer) {
        console.log("🔄 Re-iniciando MIDI con nuevo SF2...");
        await SF2.reproducirMIDI(currentMidiBuffer);
      }
    } catch (err) {
      console.error('❌ Error fatal al importar SF2:', err);
      alert('Error SF2: ' + (err.message || 'No se pudo cargar el archivo SoundFont'));
    } finally {
      e.target.value = '';
    }
  };

  const deleteSF2 = useCallback((idx) => {
    if (sf2List[idx]?.isDefault) return;

    // Si borramos el activo, volver al default ANTES de filtrar la lista
    if (activeSF2Index === idx) {
      setActiveSF2Index(0);
      SF2.cargarSoundFont('/nokia3220.sf2').then(() => {
        setSf2Info({ loaded: true, name: 'Nokia 3220' });
      });
    } else if (activeSF2Index > idx) {
      setActiveSF2Index(prev => prev - 1);
    }

    setSf2List(prev => prev.filter((_, i) => i !== idx));
  }, [sf2List, activeSF2Index]);

  const handleChangeSF2 = async (index) => {
    if (index < 0 || index >= sf2List.length) return;
    const selectedSf2 = sf2List[index];
    const wasMidiPlaying = midiPlaying;
    const currentMidiBuffer = currentMIDI?.arrayBuffer;

    try {
      if (selectedSf2.isDefault) {
        await SF2.cargarSoundFont(selectedSf2.url);
      } else {
        // Importante: slice(0) crea una copia para evitar el error "ArrayBuffer is detached"
        await SF2.cargarSoundFontDesdeBuffer(selectedSf2.buffer.slice(0));
      }
      setSf2Info({ loaded: true, name: selectedSf2.name });
      setActiveSF2Index(index);

      if (wasMidiPlaying && currentMidiBuffer) {
        activeMIDILights.current.clear(); // Limpiar luces anteriores
        await SF2.reproducirMIDI(currentMidiBuffer);
        midiStartTimeRef.current = performance.now();
        midiEventIdxRef.current = 0;
      }
    } catch (err) {
      alert('Error al cambiar SoundFont: ' + err.message);
    }
  };

  // Handler para cambiar modo de síntesis
  const handleModeChange = () => {
    setSf2Info(SF2.getInfo());
  };



  // Función para alternar reproducción MIDI usando SF2 real


  const loop = useCallback((t) => {
    const { on: isOn, mode: curMode, currentMIDI: curMidi, midiPlaying: isMidiPlay, currentMP3: curMp3, col: curCol, isAuthentic: isAuth } = appStateRef.current;

    if (!isOn) { setLts(Array(10).fill(0)); return; }

    if (curMode === 'custom' && customSeq) {
      const beatMs = 60000 / customSeq.bpm;
      if (t >= nextNoteTime.current) {
        const currentStep = customSeq.data[step.current % customSeq.data.length];
        if (currentStep) {
          setLts(currentStep);
          step.current++;
          nextNoteTime.current = t + beatMs;
        }
      }
      req.current = requestAnimationFrame(loop);
      return;
    }

    // MUSIC (FIESTA) - VU Meter Style (Bottom-to-Top)
    if (curMode === 'music') {
      const nl = Array(10).fill(0);
      const cols = Array(10).fill(null);

      if (anl.current) {
        const dataArray = new Uint8Array(anl.current.frequencyBinCount);
        anl.current.getByteFrequencyData(dataArray);

        // Calculate average volume (RMS-like)
        let sum = 0;
        for (let i = 0; i < dataArray.length; i++) {
          sum += dataArray[i];
        }
        const avgVol = sum / dataArray.length; // 0-255 typically

        // Normalize volume (boosted for mobile sensitivity)
        // 0-30: Silence/Noise floor
        // 30-200: Usable range
        const normalizedVol = Math.max(0, Math.min(1, (avgVol - 10) / 100)); // 0.0 to 1.0

        // Define VU Meter Levels (Bottom to Top)
        // Level 1 (Low): LEDs 6, 7 (Bottom Left), 8, 9 (Bottom Right) -> All bottom
        // Level 2 (Mid-Low): LEDs 2, 5 (Mid section)
        // Level 3 (Mid-High): LEDs 1, 4 (Upper Mid)
        // Level 4 (Top): LEDs 0, 3 (Top corners)

        // Calculate number of active levels (0 to 4)
        const activeLevels = Math.floor(normalizedVol * 4.5); // 0, 1, 2, 3, 4

        // Floor 1: Bottom
        if (activeLevels >= 1) {
          [6, 7, 8, 9].forEach(i => { nl[i] = 1; cols[i] = '#00ff00'; }); // Green
        }
        // Floor 2: Mid-Low
        if (activeLevels >= 2) {
          [2, 5].forEach(i => { nl[i] = 1; cols[i] = '#ffff00'; }); // Yellow
        }
        // Floor 3: Mid-High
        if (activeLevels >= 3) {
          [1, 4].forEach(i => { nl[i] = 1; cols[i] = '#ff8800'; }); // Orange
        }
        // Floor 4: Top
        if (activeLevels >= 4) {
          [0, 3].forEach(i => { nl[i] = 1; cols[i] = '#ff0000'; }); // Red (Peak)
        }

        // Bass Kick (Sensitivity Boost)
        // Check low frequencies (0-10 bins)
        let bassSum = 0;
        for (let i = 0; i < 10; i++) bassSum += dataArray[i];
        const bassAvg = bassSum / 10;

        if (bassAvg > 180) { // Strong kick
          setCol('#ff0055'); // Flash background
          // Force fill all momentarily
          nl.fill(1);
        } else {
          // Dynamic color based on volume
          const hue = 120 - (normalizedVol * 120); // Green (120) to Red (0) based on volume
          setCol(`hsl(${hue}, 100%, 50%)`);
        }

        setLtsColors(cols);
      } else {
        // Fallback: Pulse if no mic available
        const pulse = Math.abs(Math.sin(t / 300));
        nl[6] = pulse; nl[7] = pulse; nl[8] = pulse; nl[9] = pulse;
        if (pulse > 0.8) { nl[2] = 1; nl[5] = 1; }
        setCol('#d946ef');
        setLtsColors(Array(10).fill('#d946ef'));
      }

      setLts(nl);
      req.current = requestAnimationFrame(loop);
      return;
    }

    // MP3 - PSEUDO-MIDI (RÍTMICO)
    if (curMode === 'mp3' && curMp3) {
      if (mp3Analyser.current) {
        const dataArray = new Uint8Array(mp3Analyser.current.frequencyBinCount);
        mp3Analyser.current.getByteFrequencyData(dataArray);
        const vol = dataArray.reduce((a, b) => a + b, 0) / dataArray.length;

        if (vol > 15 && (t - last.current > 100)) {
          last.current = t;
          step.current = (step.current + 1) % 50;
          const NOKIA_PALETTE = ['#ff0000', '#ffaa00', '#33ff00', '#00ffff', '#0066ff', '#ff00ff'];
          setCol(NOKIA_PALETTE[step.current % NOKIA_PALETTE.length]);
        }

        const timeSinceBeat = t - last.current;
        const nl = Array(10).fill(0);
        let activeColors = Array(10).fill(null);

        if (timeSinceBeat < 120) {
          const pKey = ['alt', 'disco', 'chase', 'split', 'bounce'][step.current % 5];
          const patRes = lightPat[pKey] ? lightPat[pKey](step.current) : lightPat.alt(step.current);
          for (let k = 0; k < 10; k++) nl[k] = patRes.l[k];
          activeColors = Array(10).fill(curCol);
        }

        // OPTIMIZACIÓN: Solo actualizar si cambió el estado
        let changed = false;
        if (!last.prevLts) last.prevLts = Array(10).fill(-1);
        for (let i = 0; i < 10; i++) {
          if (nl[i] !== last.prevLts[i]) { changed = true; break; }
        }

        if (changed) {
          setLts(nl);
          setLtsColors(activeColors);
          last.prevLts = [...nl];
        }
      } else {
        const pos = Math.floor((t / 100) % 10);
        const nl = Array(10).fill(0);
        nl[pos] = 1;
        setLts(nl);
      }

      req.current = requestAnimationFrame(loop);
      return;
    }

    // MIDI - Reproducción visual sincronizada y optimizada
    if (curMode === 'midi' && curMidi && isMidiPlay) {
      const events = curMidi.analysis?.events || [];
      const elapsed = t - midiStartTimeRef.current;
      const duration = (curMidi.data?.duration || 30) * 1000;

      if (elapsed >= (duration + 100)) {
        midiStartTimeRef.current = t;
        midiEventIdxRef.current = 0;
        activeMIDILights.current.clear();
        SF2.setTime(0);
      }

      let idx = midiEventIdxRef.current;
      const frameStart = performance.now();
      const MAX_FRAME_TIME = 12;

      while (idx < events.length && events[idx].time <= elapsed) {
        if ((performance.now() - frameStart) > MAX_FRAME_TIME) break;

        const event = events[idx];
        if (event.type === 'noteOn') {
          let leds = [], color = '#ff0000', intensity = 1;
          if (isAuth) {
            try {
              const res = mapNoteLightsEditor(event.midi, event.velocity, appStateRef.current.authenticSettings);
              if (res) {
                leds = res.leds || [];
                color = res.color || '#ff0000';
                intensity = (res.intensity !== undefined) ? Math.max(0.2, res.intensity) : 1;
              }
            } catch (e) {
              leds = [event.midi % 10];
            }
          } else {
            leds = getLEDsForNote(event.midi, curMidi.analysis.lightPattern);
            color = getColorForNote(event.midi, event.velocity, curMidi.analysis.colorScheme);
          }

          activeMIDILights.current.set(idx, { leds, color, intensity, endTime: event.time + event.duration });
        }
        idx++;
      }
      midiEventIdxRef.current = idx;

      // --- HARDWARE FLAVOR ENGINE ---
      strobePhaseRef.current += 1;
      // Strobe más rápido para simular el PWM del hardware
      const strobe = isAuth ? (0.8 + Math.sin(strobePhaseRef.current * 0.9) * 0.15) : 1;

      const activeLights = Array(10).fill(0);
      const activeColors = Array(10).fill(null);
      let activeColor = null;

      activeMIDILights.current.forEach((noteData, midiIndex) => {
        if (noteData.endTime > elapsed) {
          noteData.leds.forEach(ledIdx => {
            if (ledIdx >= 0 && ledIdx < 10) {
              const baseInten = noteData.intensity !== undefined ? noteData.intensity : 1;
              // Jitter sutil para modo auténtico (imperfecciones de voltaje)
              const finalInten = isAuth ? (baseInten * strobe * (0.95 + Math.random() * 0.05)) : baseInten;

              activeLights[ledIdx] = Math.max(activeLights[ledIdx], finalInten);
              if (isAuth) activeColors[ledIdx] = noteData.color;
            }
          });
          activeColor = noteData.color;
        } else {
          activeMIDILights.current.delete(midiIndex);
        }
      });

      // Aplicar persistencia física (decay) RÁPIDA para seguir el MIDI original fielmente
      for (let i = 0; i < 10; i++) {
        const decay = isAuth ? 0.70 : 0.85; // Sharp decay en auténtico para que se vean los cortes del MIDI
        persistenceRef.current[i] = Math.max(activeLights[i], persistenceRef.current[i] * decay);
        if (persistenceRef.current[i] < 0.01) persistenceRef.current[i] = 0;
      }

      // Usar los valores con persistencia para el renderizado
      const renderedLights = isAuth ? [...persistenceRef.current] : activeLights;

      let changed = false;
      if (!last.prevLts) last.prevLts = Array(10).fill(-1);
      for (let i = 0; i < 10; i++) {
        if (renderedLights[i] !== last.prevLts[i]) { changed = true; break; }
      }

      let colorsChanged = false;
      if (isAuth && !last.prevCols) last.prevCols = Array(10).fill(null);
      if (isAuth) {
        for (let i = 0; i < 10; i++) {
          if (activeColors[i] !== last.prevCols[i]) { colorsChanged = true; break; }
        }
      }

      if (changed || colorsChanged) {
        setLts(renderedLights);
        if (isAuth) {
          setLtsColors(activeColors);
          last.prevCols = [...activeColors];
        }
        last.prevLts = [...renderedLights];
      }

      if (activeColor && activeColor !== curCol) {
        setCol(activeColor);
        const hex = activeColor.replace('#', '');
        const r = parseInt(hex.substring(0, 2), 16) || 0;
        const g = parseInt(hex.substring(2, 4), 16) || 0;
        const b = parseInt(hex.substring(4, 6), 16) || 0;
        setZones({
          top: { r: Math.min(255, r + 50), g: Math.min(255, g + 50), b: Math.min(255, b + 50), a: 1.0 },
          grip: { r, g, b, a: 0.7 }
        });
      }

      req.current = requestAnimationFrame(loop);
      return;
    }

    // FALLBACK: Otros modos (call, sos, battery, ringtone, music)
    const nl = Array(10).fill(0);
    const ring = RINGTONES[R_KEYS[rIdx]];
    const ringBpm = ring?.bpm || 120;
    const modeBpm = mode === 'ringtone' ? ringBpm : (MODES[mode]?.bpm || 120);
    const beatMs = 60000 / modeBpm;

    if (t - last.current >= beatMs) {
      last.current = t;

      // RINGTONE: Reproducir notas
      if (mode === 'ringtone' && ring && snd) {
        const notes = ring.notes;
        const noteIdx = tIdx.current % notes.length;
        const [freq, dur] = notes[noteIdx];

        if (freq > 0) {
          playNote(freq, dur * (beatMs / 1000));
        }
        tIdx.current++;

        // Patrón visual usando getPatternLEDs con BPM real
        const activeLEDs = getPatternLEDs(ring.pat || 'alt', ringBpm);
        activeLEDs.forEach(idx => {
          if (idx >= 0 && idx < 10) nl[idx] = 1;
        });
        step.current = (step.current + 1) % 20;
      }
      // CALL: Reproducir ringtone seleccionado con patrón call
      else if (mode === 'call' && ring && snd) {
        const notes = ring.notes;
        const noteIdx = tIdx.current % notes.length;
        const [freq, dur] = notes[noteIdx];

        if (freq > 0) {
          playNote(freq, dur * (beatMs / 1000));
        }
        tIdx.current++;

        // Patrón alternado con BPM
        const activeLEDs = getPatternLEDs('alt', modeBpm);
        activeLEDs.forEach(idx => {
          if (idx >= 0 && idx < 10) nl[idx] = 1;
        });
        step.current = (step.current + 1) % 20;
      }
      // SOS: Beep rápido - llenar todos los LEDs
      else if (mode === 'sos') {
        if (snd && step.current % 2 === 0) {
          playNote(880, 0.1);
        }
        // SOS: parpadeo todos los LEDs
        if (step.current % 2 === 0) {
          nl.fill(1);
        }
        step.current = (step.current + 1) % 20;
      }
      // BATTERY: Carga progresiva
      else if (mode === 'battery') {
        const filled = Math.floor(((step.current % 10) / 10) * 10) + 1;
        for (let i = 0; i < Math.min(filled, 10); i++) nl[i] = 1;
        if (snd && step.current % 5 === 0) playNote(440 + step.current * 20, 0.1);
        step.current = (step.current + 1) % 20;
      }
      // DEFAULT: Wave pattern
      else {
        const activeLEDs = getPatternLEDs('wave', modeBpm);
        activeLEDs.forEach(idx => {
          if (idx >= 0 && idx < 10) nl[idx] = 1;
        });
        step.current = (step.current + 1) % 20;
      }
    } else {
      // Entre beats: mantener último patrón visible
      if (mode === 'sos' && step.current % 2 === 0) {
        nl.fill(1);
      } else if (mode === 'battery') {
        const filled = Math.floor(((step.current % 10) / 10) * 10) + 1;
        for (let i = 0; i < Math.min(filled, 10); i++) nl[i] = 1;
      } else if (mode === 'ringtone' || mode === 'call') {
        // Mantener patrón entre beats usando getPatternLEDs
        const ring = RINGTONES[R_KEYS[rIdx]];
        const activeLEDs = getPatternLEDs(ring?.pat || 'alt', ring?.bpm || 120);
        activeLEDs.forEach(idx => {
          if (idx >= 0 && idx < 10) nl[idx] = 1;
        });
      }
    }

    // DEBUG: Ver qué valores se están seteando
    if (nl.some(x => x > 0)) {
      console.log('🔦 LEDs activos:', nl, 'mode:', mode, 'zones:', zones);
    }
    setLts(nl);
    req.current = requestAnimationFrame(loop);

  }, [on, mode, play, playNote, anl, mp3Analyser, rIdx, snd, currentMIDI, currentMP3, customSeq, col, midiPlaying]);

  // ... (omitted lines)

  useEffect(() => {
    if (!on) {
      setLts(Array(10).fill(0));
      if (req.current) cancelAnimationFrame(req.current);
      stopMic();
      stopMP3();
      setMP3Playing(false);
      activeMIDILights.current.clear();
      return;
    }
    last.current = performance.now();
    nextNoteTime.current = performance.now();
    tIdx.current = 0;
    step.current = 0;
    colorRotation.current = 0;

    if (mode === 'midi' && currentMIDI && midiPlaying) {
      midiStartTimeRef.current = performance.now();
      midiEventIdxRef.current = 0;
      midiEventsRef.current = currentMIDI.analysis.events;
      activeMIDILights.current.clear();
    }

    if (mode === 'mp3' && currentMP3) {
      playMP3();
      setMP3Playing(true);
    }

    if (mode === 'music') mic();
    if (!req.current) req.current = requestAnimationFrame(loop);
    return () => { if (req.current) { cancelAnimationFrame(req.current); req.current = null; } };
  }, [on, mode, currentMIDI, currentMP3, customSeq, midiPlaying]);

  useEffect(() => {
    if (on && MODES[mode]?.t) {
      const id = setTimeout(() => { handleStop(); }, MODES[mode].t);
      return () => clearTimeout(id);
    }
  }, [on, mode]);

  // FIX #2: Sincronizar zones automáticamente con el modo actual
  useEffect(() => {
    if (mode === 'ringtone' || mode === 'call') {
      setZones({
        top: { r: 255, g: 150, b: 0, a: 1.0 },
        grip: { r: 220, g: 130, b: 0, a: 0.57 }
      });
    } else if (mode === 'battery') {
      setZones({
        top: { r: 0, g: 255, b: 0, a: 1.0 },
        grip: { r: 0, g: 200, b: 0, a: 0.57 }
      });
    } else if (mode === 'sos') {
      setZones({
        top: { r: 255, g: 0, b: 0, a: 1.0 },
        grip: { r: 200, g: 0, b: 0, a: 0.57 }
      });
    } else if (mode === 'midi') {
      setZones({
        top: { r: 255, g: 80, b: 0, a: 1.0 },
        grip: { r: 220, g: 50, b: 0, a: 0.57 }
      });
    } else if (mode === 'mp3') {
      setZones({
        top: { r: 0, g: 255, b: 136, a: 1.0 },
        grip: { r: 0, g: 220, b: 120, a: 0.57 }
      });
    } else if (mode === 'music') {
      setZones({
        top: { r: 217, g: 70, b: 239, a: 1.0 },
        grip: { r: 180, g: 50, b: 200, a: 0.57 }
      });
    } else {
      // Default: Naranja Nokia
      setZones({
        top: { r: 255, g: 150, b: 0, a: 1.0 },
        grip: { r: 220, g: 130, b: 0, a: 0.57 }
      });
    }
  }, [mode]);


  // Re-implementing toggleMIDI wrapper to pass currentMIDI correctly if needed, 
  // OR updating toggleMIDI in midiHandlers to accept currentMIDI from hook props.
  // Actually, toggleMIDI inside the hook captures 'currentMIDI' from the props passed to useMidiLogic.
  // BUT 'useCallback' dependency inside the hook needs to update when currentMIDI changes.
  // React Hooks rule: if currentMIDI changes, useMidiLogic re-renders, toggleMIDI is re-created. Correct.

  const { handleMIDIUpload, toggleMIDI } = useMidiLogic({
    midiPlaying,
    setMidiPlaying,
    activeMIDILights,
    midiStartTimeRef,
    midiEventIdxRef,
    req,
    loop,
    midiFiles,
    setMidiFiles,
    setCurrentMIDI,
    setCol,
    currentMIDI,
    sf2Ready,
    setSf2Ready
  });

  // Updating the "go" function to reflect SF2 changes
  const go = async (m, t, fileIdx) => {
    setOn(true);
    setMode(m);
    setTxt(t);
    setCol(MODES[m]?.col || col);

    // ========== COLORES POR MODO (Nokia 3220 auténtico) ==========
    if (m === 'battery') {
      // Batería: Verde
      setZones({
        top: { r: 0, g: 255, b: 0, a: 1.0 },
        grip: { r: 0, g: 220, b: 0, a: 0.57 }
      });
      setCol('#00ff00');
    } else if (m === 'sos') {
      // SOS: Rojo emergencia
      setZones({
        top: { r: 255, g: 0, b: 0, a: 1.0 },
        grip: { r: 220, g: 0, b: 0, a: 0.57 }
      });
      setCol('#ff0000');
    } else if (m === 'ringtone' || m === 'call') {
      // Ringtone/Call: Naranja Nokia auténtico
      setZones({
        top: { r: 255, g: 150, b: 0, a: 1.0 },
        grip: { r: 220, g: 130, b: 0, a: 0.57 }
      });
      setCol('#FF9600');
    } else if (m === 'music') {
      // Fiesta: Fuchsia/Lila base (cambia dinámicamente)
      setZones({
        top: { r: 217, g: 70, b: 239, a: 1.0 },
        grip: { r: 180, g: 50, b: 200, a: 0.57 }
      });
      setCol('#d946ef');
      // Activar micrófono para visualización en tiempo real
      mic().catch(e => console.warn("Mic activation failed:", e));
    } else if (m === 'mp3') {
      // MP3: Verde brillante
      setZones({
        top: { r: 0, g: 255, b: 136, a: 1.0 },
        grip: { r: 0, g: 220, b: 120, a: 0.57 }
      });
      setCol('#00ff88');
    } else {
      // Default: Naranja Nokia
      setZones({
        top: { r: 255, g: 150, b: 0, a: 1.0 },
        grip: { r: 220, g: 130, b: 0, a: 0.57 }
      });
    }

    if (m === 'midi' && fileIdx !== undefined) {
      const midiFile = midiFiles[fileIdx];
      setCurrentMIDI(midiFile);

      // MIDI: Color según análisis del archivo
      const colorScheme = midiFile.analysis.colorScheme;
      if (colorScheme === 'blue') {
        setZones({
          top: { r: 0, g: 136, b: 255, a: 1.0 },
          grip: { r: 0, g: 100, b: 220, a: 0.57 }
        });
        setCol('#0088ff');
      } else if (colorScheme === 'red') {
        setZones({
          top: { r: 255, g: 0, b: 0, a: 1.0 },
          grip: { r: 220, g: 0, b: 0, a: 0.57 }
        });
        setCol('#ff0000');
      } else {
        setZones({
          top: { r: 255, g: 0, b: 255, a: 1.0 },
          grip: { r: 220, g: 0, b: 220, a: 0.57 }
        });
        setCol('#ff00ff');
      }
    }

    if (m === 'mp3' && fileIdx !== undefined) {
      const mp3Data = await loadMP3(mp3Files[fileIdx].file);
      setCurrentMP3(mp3Data);
    }

    init().catch(() => { });
  };

  const handleMP3Upload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    console.log("📂 Importando MP3:", file.name);
    try {
      if (!file.type.includes('audio') && !file.name.endsWith('.mp3')) {
        throw new Error("El archivo no parece ser un audio válido");
      }
      const mp3File = { name: file.name, file: file };
      setMP3Files(prev => [...prev, mp3File]);
      console.log("✅ MP3 listo en la biblioteca.");
    } catch (err) {
      console.error("❌ Error al cargar MP3:", err);
      alert("Error MP3: " + err.message);
    } finally {
      e.target.value = '';
    }
  };

  const deleteMIDI = (idx) => {
    setMidiFiles(prev => prev.filter((_, i) => i !== idx));
  };

  const deleteMP3 = (idx) => {
    setMP3Files(prev => prev.filter((_, i) => i !== idx));
  };

  const toggleMP3 = () => {
    if (mp3Playing) {
      pauseMP3();
      setMP3Playing(false);
    } else {
      playMP3();
      setMP3Playing(true);
    }
  };

  const playCustomSequence = (seq, bpm) => {
    setCustomSeq({ data: seq, bpm });
    setShowEditor(false);
    go('custom', 'Secuencia Personalizada');
  };

  // STOP: Solo detiene el audio, NO sale del reproductor
  const handleStop = useCallback((e) => {
    if (e) e.stopPropagation();

    // Detener audio
    stopMic();
    stopMP3();
    setMP3Playing(false);
    setMidiPlaying(false);
    SF2.detenerMIDI();
    SF2.silenciar();

    // Limpiar luces pero mantener en pantalla
    activeMIDILights.current.clear();
    setLts(Array(10).fill(0));

    // Reiniciar índices para poder volver a reproducir
    if (midiEventsRef.current) {
      midiEventIdxRef.current = 0;
    }
  }, [stopMic, stopMP3]);

  // BACK: Sale del reproductor y vuelve al menú
  const handleBack = useCallback((e) => {
    if (e) e.stopPropagation();

    // Detener todo primero
    stopMic();
    stopMP3();
    setMP3Playing(false);
    setMidiPlaying(false);
    SF2.detenerMIDI();
    SF2.silenciar();
    activeMIDILights.current.clear();

    // Salir del reproductor
    setOn(false);
    setTxt('');
    setCurrentMIDI(null);
    setCurrentMP3(null);
    setCustomSeq(null);
  }, [stopMic, stopMP3]);

  const cyc = (e, d) => {
    e.stopPropagation();
    const n = (rIdx + d + R_KEYS.length) % R_KEYS.length;
    setRIdx(n);
    if (on && mode === 'ringtone') {
      tIdx.current = 0;
      setTxt(RINGTONES[R_KEYS[n]].n);
    }
  };

  return (
    <div className="fixed inset-0 bg-black md:bg-neutral-950 flex items-center justify-center p-0 md:p-4">
      {/* 
        CHASIS DEL TELÉFONO VS PANTALLA COMPLETA 
        - Mobile: w-full, h-full, sin bordes, sin radio.
        - Desktop (md): ancho fijo, alto fijo, bordes redondeados, sombra, chasis.
      */}
      <div className="relative w-full h-full md:w-full md:max-w-[380px] md:h-[800px] md:max-h-full bg-black md:rounded-[2.5rem] md:shadow-[0_0_50px_-10px_rgba(0,0,0,0.5)] md:border-4 md:border-neutral-800 overflow-hidden ring-0 md:ring-1 md:ring-white/10">

        {/* LEDs laterales del Nokia 3220 - AUTHENTIC LAYOUT (3-3-2-2) */}
        {/* TOP LEFT (3 LEDs) */}
        <Pad s="left" p="top" v={[lts[0], lts[1], lts[2]]} zone={zones.grip} customColors={[ltsColors[0], ltsColors[1], ltsColors[2]]} ia={isAuthentic} />
        {/* TOP RIGHT (3 LEDs) */}
        <Pad s="right" p="top" v={[lts[3], lts[4], lts[5]]} zone={zones.grip} customColors={[ltsColors[3], ltsColors[4], ltsColors[5]]} ia={isAuthentic} />
        {/* BOTTOM LEFT (2 LEDs) */}
        <Pad s="left" p="bottom" v={[lts[6], lts[7]]} zone={zones.grip} customColors={[ltsColors[6], ltsColors[7]]} ia={isAuthentic} />
        {/* BOTTOM RIGHT (2 LEDs) */}
        <Pad s="right" p="bottom" v={[lts[8], lts[9]]} zone={zones.grip} customColors={[ltsColors[8], ltsColors[9]]} ia={isAuthentic} />

        {/* Contenido principal confinado */}
        <div className="w-full h-full relative z-10 flex flex-col">
          {showEditor ? (
            <LightsEditor onClose={() => setShowEditor(false)} onPlay={playCustomSequence} />
          ) : showLcOptions ? (
            <LcOptionsPanel settings={authenticSettings} setSettings={setAuthenticSettings} onClose={() => setShowLcOptions(false)} />
          ) : (
            <PhoneContent
              on={on} txt={txt} col={col} mode={mode}
              handleStop={handleStop} handleBack={handleBack} go={go} cyc={cyc} rIdx={rIdx}
              setCol={setCol} onMIDIUpload={handleMIDIUpload}
              midiFiles={midiFiles} onMP3Upload={handleMP3Upload}
              mp3Files={mp3Files} openEditor={() => setShowEditor(true)}
              deleteMIDI={deleteMIDI} deleteMP3={deleteMP3}
              mp3Playing={mp3Playing} toggleMP3={toggleMP3}
              midiPlaying={midiPlaying} toggleMIDI={toggleMIDI}
              sf2Info={sf2Info}
              sf2Ready={sf2Ready}
              sf2List={sf2List}
              activeSF2Index={activeSF2Index}
              onChangeSF2={handleChangeSF2}
              onSF2Upload={handleSF2Upload}
              onSF2Delete={deleteSF2}
              onModeChange={handleModeChange}
              snd={snd} setSnd={setSnd}
              isAuthentic={isAuthentic}
              setIsAuthentic={setIsAuthentic}
              openLcOptions={() => setShowLcOptions(true)}
              lts={lts}
            />
          )}
        </div>
      </div>
      {showDebug && <DebugPanel activeLights={activeMIDILights.current} />}
    </div>
  );
}

