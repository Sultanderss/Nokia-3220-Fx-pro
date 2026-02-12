# Nokia FX Audio & Visual Fix — Contexto para IA

## Objetivo
Arreglar audio entrecortado (crackling/lag) en MIDIs densos ("black midi" style) y asegurar que los LEDs se renderizan correctamente sin desaparecer ("stale closure" bug).
Se ha implementado un scheduler por budget de tiempo y un comparador de estado basado en Refs, pero se requiere revisión experta.

## Entorno
- Dispositivo: PC de Alto Rendimiento (no es móvil).
- OS: Windows
- Navegador: Chrome/Edge recientes.

## Estado Actual de la Solución
1. **Audio**: Configurado a 44100Hz con `latencyHint: 'playback'` en `sf2Player.js`. Se eliminaron limitaciones artificiales.
2. **Visual**: Scheduler por TIEMPO (12ms budget) en lugar de contar eventos. Renderizado de LEDs usa `last.prevLts` (Ref) para comparación.
3. **Loop**: Controlado manualmente en `App.jsx` (`SF2.setTime(0)`) cuando `elapsed > duration + 100ms`.

## CÓDIGO ACTUAL (COMPLETO)

### 1. `src/sf2Player.js`
```javascript
// ============================================
// sf2Player.js - VERSIÓN ALTA CALIDAD
// ============================================

let audioContext = null;
let synth = null;
let sequencer = null;
let SpessaLib = null;
let sf2Loaded = false;

async function loadLib() {
  if (!SpessaLib) SpessaLib = await import('spessasynth_lib');
  return SpessaLib;
}

// AudioContext optimizado para HARDWARE MODERNO
async function ensureAudioContext() {
  if (!audioContext || audioContext.state === 'closed') {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    audioContext = new AudioContextClass({
      latencyHint: 'playback', // Buffer seguro
      sampleRate: 44100 // Calidad CD
    });
    try {
      await audioContext.audioWorklet.addModule('/spessasynth_processor.min.js');
    } catch (e) { console.warn("AudioWorklet error:", e); }
  }
  if (audioContext.state === 'suspended') await audioContext.resume();
  return audioContext;
}

export async function cargarSoundFont(url = '/nokia3220.sf2') {
  try {
    await ensureAudioContext();
    if (synth && sf2Loaded) return true;
    const response = await fetch(url);
    const sf2Buffer = await response.arrayBuffer();
    const Lib = await loadLib();

    if (!synth) {
      synth = new Lib.WorkletSynthesizer(audioContext);
      synth.connect(audioContext.destination);
    }
    await synth.soundBankManager.addSoundBank(sf2Buffer, "main");
    sf2Loaded = true;
    return true;
  } catch (error) { console.error("SF2 Error:", error); throw error; }
}

export async function cargarSoundFontDesdeBuffer(arrayBuffer) {
  try {
    await ensureAudioContext();
    const Lib = await loadLib();
    if (!synth) {
      synth = new Lib.WorkletSynthesizer(audioContext);
      synth.connect(audioContext.destination);
    }
    await synth.soundBankManager.addSoundBank(arrayBuffer, "custom");
    sf2Loaded = true;
    return true;
  } catch (error) { throw error; }
}

export async function reproducirMIDI(midiArrayBuffer) {
  if (!midiArrayBuffer) return false;
  try {
    if (!synth) await cargarSoundFont();
    await ensureAudioContext();
    if (sequencer) sequencer.pause();

    const Lib = await loadLib();
    sequencer = new Lib.Sequencer(synth, {});
    sequencer.loadNewSongList([{ binary: midiArrayBuffer, fileName: 'song.mid' }]);
    
    sequencer.loop = false; // LOOP MANUAL DESDE APP.JSX
    sequencer.play();
    return true;
  } catch (error) { console.error("MIDI Error:", error); return false; }
}

export function setTime(seconds) {
  if (sequencer) sequencer.currentTime = seconds;
}

export function pausarMIDI() { if (sequencer) sequencer.pause(); }
export function reanudarMIDI() { 
  if (sequencer) {
    if (audioContext?.state === 'suspended') audioContext.resume();
    sequencer.play(); 
  }
}
export function detenerMIDI() {
  if (sequencer) { sequencer.pause(); sequencer = null; }
  if (synth) synth.stopAll?.();
}
export function tocarNota(midi, vel = 100, dur = 0.5, channel = 0) {
  if (!synth) return;
  synth.noteOn(channel, midi, vel);
  setTimeout(() => synth.noteOff(channel, midi), dur * 1000);
}
export function silenciar() { if (synth?.stopAll) synth.stopAll(); }
export function estaCargado() { return sf2Loaded && !!synth; }
export function estaReproduciendo() { return !!sequencer; }
export function getInfo() { return { loaded: estaCargado(), name: sf2Loaded ? 'Nokia SF2' : 'Sin SF2' }; }
export default { cargarSoundFont, cargarSoundFontDesdeBuffer, reproducirMIDI, setTime, pausarMIDI, reanudarMIDI, detenerMIDI, tocarNota, silenciar, estaCargado, getInfo };
```

### 2. `src/midiHandlers.js`
```javascript
import { useCallback } from 'react';
import * as SF2 from './sf2Player.js';
import { Midi } from '@tonejs/midi';
import { analyzeMIDI } from './visualEngine.js';

export const useMidiLogic = ({
    midiPlaying, setMidiPlaying, activeMIDILights, midiStartTimeRef, midiEventIdxRef, req, loop, midiFiles, setMidiFiles, setCurrentMIDI, currentMIDI, setSf2Ready
}) => {
    const handleMIDIUpload = useCallback(async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        try {
            const arrayBuffer = await file.arrayBuffer();
            const midi = new Midi(arrayBuffer);
            const analysis = analyzeMIDI(midi); // Importante: visualEngine logic
            if (!analysis) { alert('No se detectaron notas'); return; }

            const midiFile = { name: file.name, data: midi, arrayBuffer: arrayBuffer, analysis: analysis };
            setMidiFiles(prev => [...prev, midiFile]);
            setCurrentMIDI(midiFile);
            e.target.value = '';
        } catch (err) { console.error('Error MIDI:', err); alert('Error MIDI'); }
    }, [setMidiFiles, setCurrentMIDI]);

    const toggleMIDI = useCallback(async () => {
        if (!currentMIDI) return;
        if (!SF2.estaCargado()) {
            try { await SF2.cargarSoundFont('/nokia3220.sf2'); if (setSf2Ready) setSf2Ready(true); } catch (err) { return; }
        }

        if (midiPlaying) {
            SF2.pausarMIDI();
            setMidiPlaying(false);
            if (req.current) cancelAnimationFrame(req.current);
        } else {
            console.log("⏳ Sync Start...");
            await new Promise(r => setTimeout(r, 10)); // Grace period
            const audioStarted = await SF2.reproducirMIDI(currentMIDI.arrayBuffer);
            
            if (audioStarted) {
                setMidiPlaying(true);
                midiStartTimeRef.current = performance.now();
                midiEventIdxRef.current = 0;
                activeMIDILights.current.clear();
                if (req.current) cancelAnimationFrame(req.current);
                req.current = requestAnimationFrame(loop);
            }
        }
    }, [currentMIDI, setSf2Ready, midiPlaying, setMidiPlaying, activeMIDILights, midiStartTimeRef, midiEventIdxRef, req, loop]);

    const stopMIDI = useCallback(() => { /* ... lógica de stop ... */ }, []);
    const changeSF2 = useCallback(async (sf2Path) => { /* ... lógica de cambio ... */ }, []);

    return { handleMIDIUpload, toggleMIDI, stopMIDI, changeSF2 };
};
```

### 3. `src/visualEngine.js`
```javascript
// ============= DATA & CONSTANTS =============
// Patrones dinámicos con BPM (Nokia 3220 auténtico)
export const lightPat = {
    alt: (i, bpm = 120) => { /* lógica de patrón... */ return { l: Array(10).fill(0) }; }, // simplified for brevity
    // ... otros patrones ...
    disco: (i, bpm) => { /* ... */ return { l: [], c: '#ff0000' } },
};

// ============= HELPERS =============
export const getLEDsForNote = (midiNote, pattern) => {
    const patterns = {
        circular: (n) => { const seq = [0, 1, 2, 3, 4, 9, 8, 7, 6, 5]; return [seq[n % 10]]; },
        xpattern: (n) => { const xSeq = [0, 4, 5, 9]; return [xSeq[n % 4]]; },
        octave: (n) => { const oct = Math.floor(n/12); if(oct<=3) return [0,1,5,6]; if(oct===4) return [2,3,7,8]; return [4,9]; },
        chromatic: (n) => [n % 10],
        spread: (n) => [Math.min(9, Math.max(0, Math.floor((n/127)*10)))],
        stereo: (n) => n < 60 ? [0,1,2,3,4] : [5,6,7,8,9],
        all: () => [0,1,2,3,4,5,6,7,8,9]
    };
    return (patterns[pattern] || patterns.circular)(midiNote);
};

export const getColorForNote = (midiNote, velocity, scheme) => {
    const schemes = {
        velocity: (n, v) => `hsl(${240 - (v * 240)}, 100%, 50%)`,
        rainbow: (n) => `hsl(${(n * 30) % 360}, 100%, 50%)`,
        pitch: (n) => {
             const colors = ['#ff0000', '#ff4400', '#ff8800', '#ffcc00', '#ffff00', '#88ff00', '#00ff00', '#00ff88', '#00ffff', '#0088ff', '#0044ff', '#4400ff'];
             return colors[n % 12];
        }
    };
    return (schemes[scheme] || schemes.pitch)(midiNote, velocity);
};

export const analyzeMIDI = (midiData) => {
    const allNotes = [];
    midiData.tracks.forEach(track => track.notes.forEach(note => allNotes.push(note)));
    if (allNotes.length === 0) return null;

    const duration = midiData.duration;
    const density = allNotes.length / duration;
    const tempo = midiData.header.tempos[0]?.bpm || 120;
    
    // Auto-detect pattern/scheme
    let lightPattern = 'circular';
    if (density > 8) lightPattern = 'chromatic';
    else if (density < 2) lightPattern = 'circular';
    else if (tempo > 140) lightPattern = 'xpattern';
    
    let colorScheme = 'pitch';

    return {
        events: allNotes.sort((a, b) => a.time - b.time).map(n => ({
            time: n.time * 1000, 
            duration: n.duration * 1000,
            midi: n.midi,
            velocity: n.velocity,
            type: 'noteOn'
        })),
        lightPattern, colorScheme, tempo, density
    };
};
```

### 4. `src/App.jsx` (LOOP CRÍTICO - COPIAR TAL CUAL)
```javascript
// ... imports ...

    // MIDI - Reproducción visual sincronizada y optimizada
    if (mode === 'midi' && currentMIDI && midiPlaying) {
      const events = currentMIDI.analysis?.events || [];
      const elapsed = t - midiStartTimeRef.current;
      const duration = (currentMIDI.data?.duration || 30) * 1000;
      
      // Loop: resetear si terminamos
      // Añadimos 100ms de margen para evitar cortes prematuros
      if (elapsed >= (duration + 100)) {
        console.log("↺ Loop sincronizado");
        midiStartTimeRef.current = t;
        midiEventIdxRef.current = 0;
        activeMIDILights.current.clear();
        SF2.setTime(0); // Reinicio manual del audio
      }
      
      let idx = midiEventIdxRef.current;

      // Procesar nuevos eventos que ya han ocurrido
      // SAFETY: Scheduler por TIEMPO (Budget 12ms)
      const frameStart = performance.now();
      const MAX_FRAME_TIME = 12;

      while (idx < events.length && events[idx].time <= elapsed) {
        if ((performance.now() - frameStart) > MAX_FRAME_TIME) {
           break; 
        }

        const event = events[idx];
        if (event.type === 'noteOn') {
          // Asignar color y LEDs según análisis
          const leds = getLEDsForNote(event.midi, currentMIDI.analysis.lightPattern);
          const color = getColorForNote(event.midi, event.velocity, currentMIDI.analysis.colorScheme);
          
          activeMIDILights.current.set(event.midi, {
            leds,
            color,
            endTime: elapsed + event.duration
          });
        }
        idx++;
      }
      midiEventIdxRef.current = idx;

      // Calcular estado actual de LEDs
      const activeLights = Array(10).fill(0);
      let activeColor = null;

      activeMIDILights.current.forEach((noteData, midiNote) => {
        if (noteData.endTime > elapsed) {
          noteData.leds.forEach(ledIdx => {
            // Asegurar índices válidos
            if (ledIdx >= 0 && ledIdx < 10) {
              activeLights[ledIdx] = 1; // Encendido completo
            }
          });
          activeColor = noteData.color; // Tomar último color activo
        } else {
          activeMIDILights.current.delete(midiNote); // Limpieza
        }
      });

      // OPTIMIZACIÓN REAL: Comparar con la versión anterior guardada en un Ref
      // Usamos 'last' ref para guardar el estado anterior de luces
      if (!last.prevLts) last.prevLts = Array(10).fill(0);
      
      let changed = false;
      for (let i = 0; i < 10; i++) {
        if (activeLights[i] !== last.prevLts[i]) {
          changed = true;
          break;
        }
      }

      if (changed) {
        setLts(activeLights);
        last.prevLts = [...activeLights]; // Actualizar cache
      }

      // Actualizar color y zonas solo si cambia y hay color activo
      if (activeColor && activeColor !== col) {
         setCol(activeColor);
         const hex = activeColor.replace('#', '');
         const r = parseInt(hex.substring(0, 2), 16) || 255;
         const g = parseInt(hex.substring(2, 4), 16) || 150;
         const b = parseInt(hex.substring(4, 6), 16) || 0;
         setZones({
            top: { r, g, b, a: 1.0 },
            grip: { r, g, b, a: 0.7 }
         });
      }

      req.current = requestAnimationFrame(loop);
      return;
    }
```
