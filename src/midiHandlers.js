import { useCallback } from 'react';
import * as SF2 from './audioEngine.js';
import { Midi } from '@tonejs/midi';
import { analyzeMIDI } from './visualEngine.js';

export const useMidiLogic = ({
    midiPlaying, setMidiPlaying, activeMIDILights, midiStartTimeRef, midiEventIdxRef, req, loop, midiFiles, setMidiFiles, setCurrentMIDI, currentMIDI, setSf2Ready
}) => {
    const handleMIDIUpload = useCallback(async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;

        console.log("📂 Importando MIDI:", file.name);
        try {
            const arrayBuffer = await file.arrayBuffer();
            if (arrayBuffer.byteLength < 10) throw new Error("Archivo MIDI demasiado pequeño o corrupto");

            const midi = new Midi(arrayBuffer);
            console.log("🎵 MIDI parseado con éxito, analizando...");

            const analysis = analyzeMIDI(midi);
            if (!analysis) {
                console.warn("⚠️ No se detectaron notas en el MIDI.");
                alert('El archivo MIDI no contiene notas procesables.');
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
            console.log("✅ MIDI importado correctamente.");
        } catch (err) {
            console.error('❌ Error fatal al importar MIDI:', err);
            alert('Error MIDI: ' + (err.message || 'El archivo no parece ser un MIDI válido'));
        } finally {
            e.target.value = '';
        }
    }, [setMidiFiles, setCurrentMIDI]);

    const toggleMIDI = useCallback(async () => {
        // CRITICAL: Resume audio context immediately on user gesture
        SF2.resumeContext();

        if (!currentMIDI) return;

        // Check SF2 status but try to keep flow synchronous if possible
        if (!SF2.estaCargado()) {
            try {
                console.log("⚠️ Auto-loading SF2 on play...");
                await SF2.cargarSoundFont('/nokia3220.sf2');
                if (setSf2Ready) setSf2Ready(true);
            } catch (err) {
                console.error("SF2 Auto-load failed:", err);
                return;
            }
        }

        if (midiPlaying) {
            SF2.pausarMIDI();
            setMidiPlaying(false);
            if (req.current) cancelAnimationFrame(req.current);
        } else {
            console.log("🚀 Starting MIDI Playback...");
            // Removed setTimeout to prevent losing user gesture context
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

    const stopMIDI = useCallback(() => {
        SF2.detenerMIDI();
        setMidiPlaying(false);
        if (req.current) cancelAnimationFrame(req.current);
        activeMIDILights.current.clear();
    }, [setMidiPlaying, req, activeMIDILights]);

    const changeSF2 = useCallback(async (sf2Path) => {
        // Implementación básica si se requiere cambiar soundfont
        console.log("Changing SF2 not fully implemented in this context yet");
    }, []);

    return { handleMIDIUpload, toggleMIDI, stopMIDI, changeSF2 };
};
