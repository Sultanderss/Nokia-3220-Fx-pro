// ============= DATA & CONSTANTS =============
// Patrones dinámicos con BPM (Nokia 3220 auténtico)

// --- LIGHTS EDITOR CONSTANTS ---
export const DESTINATION_MAP = {
    STANDARD_1: 'std1', // Normal mapping
    STANDARD_2: 'std2', // Inverted or shifted
    STANDARD_3: 'std3', // Another variation
    ALL_LIGHTS: 'all',  // All LEDs
    RANDOM: 'rnd'       // Random LEDs
};

export const COLOR_MAP = {
    STANDARD: 'std',     // Green/Red/Orange based on pitch
    ALL_GREEN: 'green',
    ALL_RED: 'red',
    ALL_YELLOW: 'yellow',
    RANDOM: 'rnd'
};

export const INTENSITY_MAP = {
    VELOCITY: 'vel',    // Based on MIDI velocity
    FULL: 'full',       // Always 100%
    RANDOM: 'rnd'       // Random intensity
};

// --- CORE PATTERNS ---
export const lightPat = {
    alt: (i, bpm = 120) => {
        const l = Array(10).fill(0);
        if (i % 2 === 0) { for (let k = 0; k < 5; k++) l[k] = 1; }
        else { for (let k = 5; k < 10; k++) l[k] = 1; }
        return { l };
    },
    disco: (i, bpm) => {
        const l = Array(10).fill(0);
        if (i % 2 === 0) l.fill(1);
        return { l, c: '#ff00ff' };
    },
    chase: (i, bpm) => {
        const l = Array(10).fill(0);
        l[i % 10] = 1;
        return { l };
    },
    wave: (i, bpm) => {
        const l = Array(10).fill(0);
        const idx = i % 10;
        l[idx] = 1; l[(idx + 1) % 10] = 1;
        return { l };
    },
    split: (i, bpm) => {
        const l = Array(10).fill(0);
        if (i % 2 === 0) { l[0] = 1; l[4] = 1; l[5] = 1; l[9] = 1; }
        else { l[2] = 1; l[7] = 1; }
        return { l };
    },
    bounce: (i, bpm) => {
        const l = Array(10).fill(0);
        const seq = [0, 1, 2, 3, 4, 4, 3, 2, 1, 0];
        const p = seq[i % 10];
        l[p] = 1; l[p + 5] = 1;
        return { l };
    }
};

// ============= HELPERS =============
export const getLEDsForNote = (midiNote, pattern) => {
    const patterns = {
        circular: (n) => { const seq = [0, 1, 2, 3, 4, 9, 8, 7, 6, 5]; return [seq[n % 10]]; },
        xpattern: (n) => { const xSeq = [0, 4, 5, 9]; return [xSeq[n % 4]]; },
        octave: (n) => { const oct = Math.floor(n / 12); if (oct <= 3) return [0, 1, 5, 6]; if (oct === 4) return [2, 3, 7, 8]; return [4, 9]; },
        chromatic: (n) => [n % 10],
        spread: (n) => [Math.min(9, Math.max(0, Math.floor((n / 127) * 10)))],
        stereo: (n) => n < 60 ? [0, 1, 2, 3, 4] : [5, 6, 7, 8, 9],
        all: () => [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]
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

// --- AUTHENTIC MAPPER LOGIC ---
export const mapNoteLightsEditor = (midiNote, velocity, settings) => {
    // Definición de grupos físicos de LEDs (Nokia 3220 REAL)
    // Según App.jsx:
    // Top Left: [0, 1, 2]
    // Top Right: [3, 4, 5]
    // Bottom Left: [6, 7]
    // Bottom Right: [8, 9]

    const LEFT_COL = [0, 1, 2, 6, 7];
    const RIGHT_COL = [3, 4, 5, 8, 9];
    const LOWER_ROW = [6, 7, 8, 9];
    const UPPER_ROW = [0, 1, 2, 3, 4, 5];

    // Zonas del Standard 1 (Nokia 3220 REAL - Secuencia Circular)
    const ZONES_S1 = {
        1: [0, 1, 2],    // Top Left
        2: [6, 7],       // Bottom Left
        3: [8, 9],       // Bottom Right
        4: [3, 4, 5]     // Top Right
    };

    let leds = [];
    const n = midiNote;
    const relOct = Math.floor((n - 24) / 12) + 1;

    // 1. Destination Mapping (Los modos originales de las imágenes)
    if (settings.destination === DESTINATION_MAP.STANDARD_1) {
        // Enforce range 1-4 for the zones map
        const wrap = ((((relOct - 1) % 4) + 4) % 4) + 1;
        leds = ZONES_S1[wrap] || ZONES_S1[1];
    } else if (settings.destination === DESTINATION_MAP.STANDARD_2) {
        leds = (n % 2 === 0) ? LOWER_ROW : UPPER_ROW;
    } else if (settings.destination === DESTINATION_MAP.STANDARD_3) {
        leds = (n % 2 === 0) ? LEFT_COL : RIGHT_COL;
    } else if (settings.destination === DESTINATION_MAP.ALL_LIGHTS) {
        leds = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
    } else if (settings.destination === DESTINATION_MAP.RANDOM) {
        leds = [Math.floor(Math.random() * 10)];
    } else {
        leds = [n % 10];
    }

    // 2. Color Mapping (FIEL AL SOFT: Green, Red, Yellow cycle)
    let color = '#00ff00';
    if (settings.color === COLOR_MAP.STANDARD) {
        const cycle = n % 3;
        if (cycle === 0) color = '#00ff00'; // Green
        else if (cycle === 1) color = '#ff0000'; // Red
        else color = '#ffff00'; // Yellow
    } else if (settings.color === COLOR_MAP.ALL_GREEN) {
        color = '#00ff00';
    } else if (settings.color === COLOR_MAP.ALL_RED) {
        color = '#ff0000';
    } else if (settings.color === COLOR_MAP.ALL_YELLOW) {
        color = '#ffff00';
    } else if (settings.color === COLOR_MAP.RANDOM) {
        const colors = ['#ff0000', '#00ff00', '#ffff00', '#0000ff', '#ff00ff', '#ffffff'];
        color = colors[Math.floor(Math.random() * colors.length)];
    }

    // 3. Intensity Mapping
    let intensity = 1.0;
    if (settings.intensity === INTENSITY_MAP.VELOCITY) {
        intensity = Math.max(0, Math.min(1.0, velocity));
        intensity = Math.pow(intensity, 0.8);
    } else if (settings.intensity === INTENSITY_MAP.FULL) {
        intensity = 1.0;
    } else if (settings.intensity === INTENSITY_MAP.RANDOM) {
        intensity = Math.random();
    }

    return { leds, color, intensity };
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
