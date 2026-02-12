/**
 * audioEngine.js - Motor de Audio Nokia FX (v8 - UNIFIED)
 * Versión con Contexto Compartido y Resiliencia Total
 */

console.log("🎹 audioEngine.js v8: UNIFIED INIT");

// Singleton State
let sharedAudioContext = null;
let synth = null;
let sequencer = null;
let sf2Loaded = false;
let lastLoadedUrl = null;
let processorLoaded = false;

let WorkletSynthesizerClass = null;
let SequencerClass = null;
let libLoading = false;
let libLoaded = false;

/**
 * Obtiene el contexto de audio compartido (Singleton)
 */
export function getSharedContext() {
  if (!sharedAudioContext || sharedAudioContext.state === 'closed') {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) {
      sharedAudioContext = new AC({
        latencyHint: 'interactive',
        sampleRate: 44100
      });
      console.log("🔊 Shared AudioContext Created", sharedAudioContext.sampleRate);
    }
  }
  return sharedAudioContext;
}

/**
 * Lazy load de la librería spessasynth
 */
async function ensureLib() {
  if (libLoaded) return true;
  if (libLoading) {
    while (libLoading && !libLoaded) await new Promise(r => setTimeout(r, 50));
    return libLoaded;
  }
  libLoading = true;
  try {
    console.log("📥 Loading spessasynth_lib...");
    const mod = await import('spessasynth_lib');
    WorkletSynthesizerClass = mod.WorkletSynthesizer;
    SequencerClass = mod.Sequencer;
    libLoaded = true;
    console.log("✅ spessasynth_lib ready");
    return true;
  } catch (e) {
    console.error("❌ spessasynth_lib failed:", e);
    libLoading = false;
    return false;
  }
}

/**
 * Reanudación síncrona para gestos de usuario (Android)
 */
export function resumeContext() {
  const ctx = getSharedContext();
  if (ctx && ctx.state === 'suspended') {
    ctx.resume();
    console.log("🔊 Context resumed via gesture");
  }
}

/**
 * Inicialización del Sintetizador
 */
export async function prepareSynth() {
  if (synth) return synth;

  if (!(await ensureLib())) return null;
  const ctx = getSharedContext();
  if (!ctx) return null;

  try {
    // Cargar el procesador Worklet
    if (!processorLoaded && ctx.audioWorklet) {
      console.log("📥 Registering AudioWorklet...");
      // Usar cache bust y ruta absoluta
      const workletUrl = `/spessasynth_processor.min.js?v=${Date.now()}`;
      await ctx.audioWorklet.addModule(workletUrl);
      processorLoaded = true;
      console.log("✅ Worklet registered");
    }

    if (processorLoaded) {
      synth = new WorkletSynthesizerClass(ctx);
      synth.connect(ctx.destination);
      if (synth.isReady) await synth.isReady;
      // Configuración inicial
      synth.masterVolume = 1.0;
      console.log("✅ Synthesizer Ready");
      return synth;
    }
  } catch (e) {
    console.error("❌ Synth init error:", e);
  }
  return null;
}

/**
 * Carga un SoundFont
 */
export async function cargarSoundFont(url = '/nokia3220.sf2') {
  try {
    const s = await prepareSynth();
    if (!s) return false;

    // Evitar recarga innecesaria si ya es el activo
    if (sf2Loaded && lastLoadedUrl === url) return true;

    console.log("📥 Fetching SF2:", url);
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const buf = await res.arrayBuffer();

    console.log("🎹 Replacing SoundBank...");
    // Clear previous banks to ensure the new one has absolute priority
    if (s.soundBankManager && s.soundBankManager.soundBankList) {
      for (const bank of [...s.soundBankManager.soundBankList]) {
        try { await s.soundBankManager.deleteSoundBank(bank.id); } catch (e) { }
      }
    }

    await s.soundBankManager.addSoundBank(buf, url);

    sf2Loaded = true;
    lastLoadedUrl = url;
    console.log("✅ SF2 Loaded & Activated:", url);
    return true;
  } catch (e) {
    console.error("❌ SF2 Load Error:", e);
    return false;
  }
}

export async function cargarSoundFontDesdeBuffer(arrayBuffer) {
  try {
    const s = await prepareSynth();
    if (!s) return false;

    const id = `custom_${Date.now()}`;
    console.log("🎹 Replacing SoundBank with Buffer...");

    // Clear previous banks
    if (s.soundBankManager && s.soundBankManager.soundBankList) {
      for (const bank of [...s.soundBankManager.soundBankList]) {
        try { await s.soundBankManager.deleteSoundBank(bank.id); } catch (e) { }
      }
    }

    await s.soundBankManager.addSoundBank(arrayBuffer, id);
    sf2Loaded = true;
    lastLoadedUrl = id;
    console.log("✅ Custom SF2 Activated");
    return true;
  } catch (e) {
    console.error("❌ SF2 Buffer Error:", e);
    return false;
  }
}

/**
 * Reproducción MIDI
 */
export async function reproducirMIDI(midiArrayBuffer) {
  resumeContext();
  if (!midiArrayBuffer) return false;

  try {
    const s = await prepareSynth();
    if (!s) return false;

    if (!sf2Loaded) {
      console.log("⚠️ No SF2 loaded, using default...");
      await cargarSoundFont();
    }

    if (sequencer) {
      try { sequencer.stop(); } catch (e) { }
      sequencer = null;
    }

    if (SequencerClass) {
      sequencer = new SequencerClass(s);
      sequencer.loadNewSongList([{
        binary: midiArrayBuffer,
        fileName: 'song.mid'
      }]);
      sequencer.loop = false;
      sequencer.play();
      console.log("🎵 MIDI Playback Started");
      return true;
    }
  } catch (e) {
    console.error("❌ MIDI Player Error:", e);
  }
  return false;
}

export function setTime(seconds) {
  if (sequencer) try { sequencer.currentTime = seconds; } catch (e) { }
}

export function pausarMIDI() {
  if (sequencer) try { sequencer.pause(); } catch (e) { }
}

export function reanudarMIDI() {
  resumeContext();
  if (sequencer) try { sequencer.play(); } catch (e) { }
}

export function detenerMIDI() {
  if (sequencer) {
    try {
      sequencer.stop();
      sequencer.currentTime = 0;
    } catch (e) { }
  }
  if (synth) {
    try { synth.stopAll(); } catch (e) { }
  }
}

export function tocarNota(midi, vel = 100, dur = 0.5, channel = 0) {
  resumeContext();
  if (!synth) return;
  try {
    synth.noteOn(channel, midi, vel || 100);
    setTimeout(() => { if (synth) synth.noteOff(channel, midi); }, dur * 1000);
  } catch (e) { }
}

export async function playTestTone() {
  resumeContext();
  const s = await prepareSynth();
  if (!s) {
    console.warn("🔇 Test Tone: Synth not ready");
    return;
  }
  try {
    console.log("🔊 Playing Test Tone (Note 72)...");
    s.noteOn(0, 72, 100);
    setTimeout(() => { if (s) s.noteOff(0, 72); }, 400);
  } catch (e) { console.error(e); }
}

export function setVolume(val) {
  if (synth) try { synth.masterVolume = val; } catch (e) { }
}

export function silenciar() {
  if (synth) {
    try { synth.stopAll(); } catch (e) { }
  }
}

export function estaCargado() {
  return sf2Loaded && !!synth;
}

export function getInfo() {
  return {
    loaded: estaCargado(),
    contextState: sharedAudioContext ? sharedAudioContext.state : 'uninitialized',
    processorState: processorLoaded ? 'loaded' : 'missing',
    name: sf2Loaded ? (lastLoadedUrl === '/nokia3220.sf2' ? 'Nokia 3220' : 'Custom SF2') : 'Sin SF2'
  };
}

// Named exports for explicit imports
export { sf2Loaded, sharedAudioContext, processorLoaded };

const SF2_MODULE = {
  getSharedContext,
  cargarSoundFont,
  cargarSoundFontDesdeBuffer,
  reproducirMIDI,
  setTime,
  pausarMIDI,
  reanudarMIDI,
  detenerMIDI,
  tocarNota,
  playTestTone,
  silenciar,
  setVolume,
  estaCargado,
  getInfo,
  resumeContext
};

export default SF2_MODULE;
