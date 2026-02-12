# Contexto del Proyecto: Nokia FX Audio Fix

## Descripción del Problema
La aplicación es un emulador de Nokia 3220 que reproduce archivos MIDI y genera efectos de luz LED sincronizados. 
El problema actual es que con archivos MIDI complejos (muchas notas/pistas), el audio se escucha entrecortado ("roto", con "lag") y los LEDs a veces no se actualizan correctamente o desaparecen.

Se han intentado optimizaciones:
- Bajar Sample Rate a 22050Hz
- Desactivar efectos (Reverb/Chorus)
- Limitar eventos visuales por frame
- Optimizar renderizado de LEDs con refs

Sin embargo, el problema persiste en equipos de gama baja o con MIDIs muy densos.

## Archivos Críticos

### 1. `src/sf2Player.js` (Motor de Audio)
```javascript
// ============================================
// sf2Player.js - VERSIÓN ULTRA SIMPLE & OPTIMIZADA
// ============================================

let audioContext = null;
let synth = null;
let sequencer = null;
let SpessaLib = null;
let sf2Loaded = false;

// Cargar librería
async function loadLib() {
  if (!SpessaLib) {
    SpessaLib = await import('spessasynth_lib');
  }
  return SpessaLib;
}

// AudioContext optimizado para RENDIMIENTO EXTREMO (Debug Mode)
async function ensureAudioContext() {
  if (!audioContext || audioContext.state === 'closed') {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    audioContext = new AudioContextClass({
      latencyHint: 'playback', // Buffer gigante para evitar cortes
      sampleRate: 22050 // Mitad de CPU requerida. Calidad "Retro Nokia" auténtica.
    });

    try {
      await audioContext.audioWorklet.addModule('/spessasynth_processor.min.js');
    } catch (e) {
      console.warn("AudioWorklet error:", e);
    }
  }
  if (audioContext.state === 'suspended') {
    await audioContext.resume();
  }
  return audioContext;
}

// Cargar SoundFont
export async function cargarSoundFont(url = '/nokia3220.sf2') {
  try {
    await ensureAudioContext();
    if (synth && sf2Loaded) return true;

    const response = await fetch(url);
    const sf2Buffer = await response.arrayBuffer();
    const Lib = await loadLib();

    if (!synth) {
      // Crear sintetizador
      synth = new Lib.WorkletSynthesizer(audioContext);
      synth.connect(audioContext.destination);

      // DEBUG FIX: Apagar efectos pesados inmediatamente
      // CC 91 = Reverb, CC 93 = Chorus. Valor 0 = Apagado.
      console.log("🔧 Optimizando Synth: Desactivando efectos...");
      for (let ch = 0; ch < 16; ch++) {
        synth.controllerChange(ch, 91, 0);
        synth.controllerChange(ch, 93, 0);
      }
    }

    await synth.soundBankManager.addSoundBank(sf2Buffer, "main");
    sf2Loaded = true;
    console.log("✅ SF2 cargado (Modo Optimizado)");
    return true;
  } catch (error) {
    console.error("❌ SF2:", error);
    throw error;
  }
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
  } catch (error) {
    throw error;
  }
}

// Reproducir MIDI
export async function reproducirMIDI(midiArrayBuffer) {
  if (!midiArrayBuffer) return false;
  if (!synth) await cargarSoundFont();
  await ensureAudioContext();

  try {
    if (sequencer) {
      sequencer.pause();
      sequencer = null;
    }

    const Lib = await loadLib();
    sequencer = new Lib.Sequencer(synth, {});
    
    sequencer.loadNewSongList([{
      binary: midiArrayBuffer,
      fileName: 'song.mid'
    }]);

    sequencer.loop = true;
    sequencer.play();
    console.log("▶️ MIDI iniciado");
    return true;
  } catch (error) {
    console.error("❌ MIDI:", error);
    return false;
  }
}

export function pausarMIDI() {
  if (sequencer) {
    sequencer.pause();
  }
}

export function reanudarMIDI() {
  if (sequencer) {
    if (audioContext?.state === 'suspended') audioContext.resume();
    sequencer.play();
  }
}

export function detenerMIDI() {
  if (sequencer) {
    sequencer.pause();
    sequencer = null;
  }
  if (synth) synth.stopAll?.();
}

export function tocarNota(midi, vel = 100, dur = 0.5, channel = 0) {
  if (!synth) return;
  synth.noteOn(channel, midi, vel);
  setTimeout(() => synth.noteOff(channel, midi), dur * 1000);
}

export function silenciar() {
  if (synth?.stopAll) synth.stopAll();
}

export function estaCargado() {
  return sf2Loaded && !!synth;
}

export function estaReproduciendo() {
  return !!sequencer;
}

export function estaPausado() {
  return false; // Simplificado
}

export function getInfo() {
  return { loaded: estaCargado(), name: sf2Loaded ? 'Nokia SF2' : 'Sin SF2' };
}

export function getSF2Status() {
  return { isReady: estaCargado(), hasAudio: audioContext?.state === 'running' };
}

export default {
  cargarSoundFont,
  cargarSoundFontDesdeBuffer,
  reproducirMIDI,
  pausarMIDI,
  reanudarMIDI,
  detenerMIDI,
  tocarNota,
  silenciar,
  estaCargado,
  estaReproduciendo,
  estaPausado,
  getInfo,
  getSF2Status
};
```

### 2. `src/midiHandlers.js` (Lógica de Control)
```javascript
// midiHandlers.js - VERSIÓN SIMPLIFICADA
import { useCallback } from 'react';
import * as SF2 from './sf2Player.js';
// (Omitiendo import de analyzeMIDI que no se usa aquí directamente en esta versión simplificada pero se necesita en la app real)
import { Midi } from '@tonejs/midi'; // Se usa para analizar al cargar
import { analyzeMIDI } from './visualEngine.js';

export const useMidiLogic = ({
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
    currentMIDI,
    sf2Ready,
    setSf2Ready
}) => {

    // UPLOAD MIDI
    const handleMIDIUpload = useCallback(async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;

        try {
            const arrayBuffer = await file.arrayBuffer();
            const midi = new Midi(arrayBuffer);
            const analysis = analyzeMIDI(midi); // Asumiendo que analyzeMIDI está importado

            if (!analysis) {
                alert('No se detectaron notas en este archivo MIDI');
                return;
            }

            const midiFile = {
                name: file.name,
                data: midi,
                arrayBuffer: arrayBuffer,
                analysis: analysis
            };

            setMidiFiles(prev => [...prev, midiFile]);
            setCurrentMIDI(midiFile);
            e.target.value = '';
        } catch (err) {
            console.error('Error MIDI:', err);
            alert('Error al procesar archivo MIDI');
        }
    }, [setMidiFiles, setCurrentMIDI]);

    // PLAY / PAUSE
    const toggleMIDI = useCallback(async () => {
        if (!currentMIDI) return;

        // Cargar SF2 si es necesario
        if (!SF2.estaCargado()) {
            try {
                await SF2.cargarSoundFont('/nokia3220.sf2');
                if (setSf2Ready) setSf2Ready(true);
            } catch (err) {
                alert('Error cargando sonido');
                return;
            }
        }

        if (midiPlaying) {
            // PAUSAR
            SF2.pausarMIDI();
            setMidiPlaying(false);
            if (req.current) cancelAnimationFrame(req.current);
        } else {
            // REPRODUCIR
            setMidiPlaying(true);
            midiStartTimeRef.current = performance.now();
            midiEventIdxRef.current = 0;
            activeMIDILights.current.clear();

            if (req.current) cancelAnimationFrame(req.current);
            req.current = requestAnimationFrame(loop);

            await SF2.reproducirMIDI(currentMIDI.arrayBuffer);
        }
    }, [currentMIDI, setSf2Ready, midiPlaying, setMidiPlaying, activeMIDILights, midiStartTimeRef, midiEventIdxRef, req, loop]);

    // STOP
    const stopMIDI = useCallback(() => {
        SF2.detenerMIDI();
        setMidiPlaying(false);
        activeMIDILights.current.clear();
        if (req.current) cancelAnimationFrame(req.current);
    }, [setMidiPlaying, activeMIDILights, req]);

    // CAMBIAR SF2
    const changeSF2 = useCallback(async (sf2Path) => {
        SF2.detenerMIDI();
        setMidiPlaying(false);
        activeMIDILights.current.clear();
        if (req.current) cancelAnimationFrame(req.current);

        try {
            await SF2.cargarSoundFont(sf2Path);
            if (setSf2Ready) setSf2Ready(true);
        } catch (err) {
            alert('Error cambiando SoundFont');
        }
    }, [setMidiPlaying, activeMIDILights, req, setSf2Ready]);

    return {
        handleMIDIUpload,
        toggleMIDI,
        stopMIDI,
        changeSF2
    };
};
```

### 3. `src/App.jsx` (Loop Visual - Fragmento Clave)
```javascript
// MIDI - Reproducción visual sincronizada y optimizada
    if (mode === 'midi' && currentMIDI && midiPlaying) {
      const events = currentMIDI.analysis?.events || [];
      const elapsed = t - midiStartTimeRef.current;
      const duration = (currentMIDI.data?.duration || 30) * 1000;
      
      // Loop: resetear si terminamos
      if (elapsed >= duration) {
        midiStartTimeRef.current = t;
        midiEventIdxRef.current = 0;
        activeMIDILights.current.clear();
      }
      
      let idx = midiEventIdxRef.current;

      // Procesar nuevos eventos que ya han ocurrido
      // SAFETY: Limitar eventos por frame para evitar congelamiento
      let eventsProcessed = 0;
      const MAX_EVENTS = 150;

      while (idx < events.length && events[idx].time <= elapsed) {
        if (eventsProcessed > MAX_EVENTS) break; 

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
        eventsProcessed++;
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
