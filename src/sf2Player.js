// sf2Player.js - Re-export robusto para compatibilidad
import * as SF2 from './audioEngine.js';

export const {
    cargarSoundFont,
    cargarSoundFontDesdeBuffer,
    reproducirMIDI,
    setTime,
    pausarMIDI,
    reanudarMIDI,
    detenerMIDI,
    tocarNota,
    silenciar,
    setVolume,
    estaCargado,
    getInfo,
    resumeContext,
    ensureAudioContext
} = SF2;

export default SF2;
