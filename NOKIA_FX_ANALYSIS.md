# 🔍 Nokia FX - Análisis Técnico del Sistema de LEDs

## 1. Estructura de componentes LED

### ¿Cómo se llama tu componente de LEDs?
**`Pad`** - Componente memoizado ubicado en `App.jsx` línea 252.

### ¿Tienes un componente por cada LED o un componente que maneja los 4?
Se usan **4 instancias del componente `Pad`**, cada una maneja un grupo de LEDs:
```jsx
<Pad s="left" p="bot" v={[lts[0], lts[1]]} c={col} />        // 2 LEDs
<Pad s="left" p="top" v={[lts[2], lts[3], lts[4]]} c={col} /> // 3 LEDs
<Pad s="right" p="bot" v={[lts[5], lts[6]]} c={col} />       // 2 LEDs
<Pad s="right" p="top" v={[lts[7], lts[8], lts[9]]} c={col} /> // 3 LEDs
```

### ¿Usas props como `intensity`, `color`, `active`?
Props utilizadas:
- `s` (side): `'left'` | `'right'` - Lado del dispositivo
- `p` (position): `'top'` | `'bot'` - Posición vertical
- `v` (values): `number[]` - Array de intensidades (0-1)
- `c` (color): `string` - Color hex (ej: `'#ff00ff'`)

---

## 2. Sistema de colores actual

### ¿Ya manejas rojo y verde por separado o es un color único?
**Color único** almacenado en estado `col` (hex string).

### ¿Los LEDs ya tienen mezcla de colores?
**No.** Todos los LEDs comparten el mismo color. No hay sistema RGB por LED individual.

### ¿Usas CSS variables, props inline, o clases CSS?
**Props inline** con `style={{}}`. El componente `Pad` genera:
- `background`: Gradiente linear basado en intensidades
- `boxShadow`: Glow dinámico cuando `lit === true`
- `opacity`: 1 cuando encendido, 0.2 cuando apagado
- `filter: blur(3px)`: Efecto difuminado constante

---

## 3. Sincronización con audio

### ¿Ya detectas eventos MIDI (noteOn/noteOff)?
**Sí.** En el loop de `App.jsx` (~línea 750-830):
```javascript
if (event.type === 'noteOn') {
  const leds = getLEDsForNote(event.midi, currentMIDI.analysis.lightPattern);
  // ...
}
```

### ¿Ya analizas MP3 con alguna librería?
**Sí.** Usa **Web Audio API** nativa:
- `AnalyserNode` para obtener datos de frecuencia
- `getByteFrequencyData()` para análisis en tiempo real

### ¿Dónde vive esa lógica?
- **Hook personalizado**: `useAudio()` en `App.jsx` (líneas 38-249)
- **Loop de animación**: Función `loop` dentro del componente `App` (líneas 674-905)
- **Utilidades MIDI**: `midiHandlers.js` y `visualEngine.js`

---

## 4. Animaciones actuales

### ¿Ya usas `transition` en CSS o `requestAnimationFrame` en JS?
**Ambos:**
- CSS: `transition-all duration-200` en el componente `Pad`
- JS: `requestAnimationFrame(loop)` para el renderizado continuo

### ¿Los LEDs se apagan inmediatamente o ya tienen algún fade?
Tienen **fade suave** de 200ms por la transición CSS.

### ¿Qué tan rápido se apagan actualmente?
**200ms** definido por `duration-200` en Tailwind.

---

## 5. Patrones implementados

### ¿Qué modos ya funcionan?
| Modo | Estado | Descripción |
|------|--------|-------------|
| `midi` | ✅ Funcional | Reproduce MIDI con SF2, sincroniza luces con notas |
| `mp3` | ✅ Funcional | Reproduce MP3, analiza audio para patrones |
| `music` | ✅ Funcional | Modo Fiesta - Usa micrófono para reaccionar a audio |
| `ringtone` | ✅ Funcional | Reproduce notas del ringtone seleccionado |
| `call` | ✅ Funcional | Igual que ringtone con patrón alternado |
| `sos` | ✅ Funcional | Beep rápido con parpadeo rojo |
| `battery` | ✅ Funcional | Animación de carga progresiva |
| `custom` | ✅ Funcional | Secuencias personalizadas del editor |

### ¿Ya tienes diferentes patrones según el ringtone/audio?
**Sí.** Cada ringtone tiene un patrón asociado:
```javascript
const RINGTONES = {
  nokia: { n: "Nokia Tune", bpm: 150, pat: 'alt', notes: [...] },
  escape: { n: "Escape", bpm: 200, pat: 'chase', notes: [...] },
  // ...
};
```

### ¿Los patrones están hardcodeados o son dinámicos?
**Semi-dinámicos.** Los patrones base están definidos en `visualEngine.js`:
```javascript
export const lightPat = {
  alt: (i) => { ... },
  chase: (i) => { ... },
  wave: (i) => { ... },
  disco: (i) => { ... },
  // etc.
};
```
Pero se seleccionan dinámicamente según el modo/ringtone.

---

## 6. Estado de los LEDs

### ¿Cómo guardas el estado?
**`useState`** simple:
```javascript
const [lts, setLts] = useState(Array(10).fill(0));
const [col, setCol] = useState('#00ffcc');
```

### ¿Es un objeto o un array?
**Array de 10 números** representando intensidades (0-1):
```javascript
lts = [led0, led1, led2, led3, led4, led5, led6, led7, led8, led9]
```

### ¿Guardas también el historial de intensidades?
**No.** Solo el valor actual. Para MIDI se usa un `Map` temporal:
```javascript
const activeMIDILights = useRef(new Map());
```

---

## 7. Problemas específicos identificados

### ¿Qué se ve mal ahora mismo?
1. **Modo Fiesta**: El micrófono tarda ~1s en activarse, durante ese tiempo las luces pulsan lento
2. **Transiciones**: A veces se sienten abruptas en cambios rápidos de beat
3. **Colores**: Sistema de un solo color limita la expresividad (no hay RGB dual)

### ¿Hay latencia entre audio y luces?
**Mínima** (~20-80ms). El loop corre a 60fps con `requestAnimationFrame`.

### ¿Los LEDs parpadean demasiado rápido o muy lento?
**Depende del modo:**
- Modos de beat (mp3/music): Pueden verse lentos si el umbral de detección es alto
- Modos fijos (sos): Apropiados para emergencia
- MIDI: Sincronización precisa con los eventos

---

## 8. Framework y setup

### ¿React puro, Next.js, Vite, Create React App?
**Vite + React**

### ¿JavaScript o TypeScript?
**JavaScript** puro (`.jsx`, `.js`)

### ¿Alguna librería de animaciones ya instalada?
**No.** Solo:
- CSS transitions (Tailwind)
- `requestAnimationFrame` nativo
- Podría beneficiarse de **Framer Motion** o **React Spring** para transiciones más suaves

---

## 📁 Archivos principales

| Archivo | Propósito |
|---------|-----------|
| `App.jsx` | Componente principal, loop de animación, renderizado de LEDs |
| `sf2Player.js` | Motor de audio SF2/MIDI (SpessaSynth) |
| `midiHandlers.js` | Hook para lógica de upload y toggle MIDI |
| `visualEngine.js` | Patrones de luz, análisis MIDI, mapeo nota→LED |
| `App.css` | Estilos adicionales |
| `index.css` | Estilos globales + animaciones CSS |

---

## 🎯 Próximas mejoras sugeridas

1. **Sistema RGB dual** - Permitir mezcla rojo+verde por LED
2. **Transiciones más suaves** - Implementar decay exponencial en JS
3. **Patrones reactivos** - Variar patrón según intensidad/frecuencia del audio
4. **Latencia micro** - Reducir umbral de detección de beats
5. **Feedback visual** - Indicador de estado del micrófono en Modo Fiesta
