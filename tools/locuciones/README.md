# Locuciones (voces) de Circle & Snap

Genera, **en cada equipo**, los audios de todas las frases de Circle & Snap (`games/circleandsnap/js/vocabulario.js`, 197 frases):
- usa la voz del sistema de Windows (SAPI), sin internet;
- da a cada guía su tono;
- deja los audios en `games/circleandsnap/assets/voces/` con su `manifest.json`.

Esa carpeta **no va a Git**, porque la licencia de redistribución de las voces del sistema no está clara.

```bash
tools/locuciones/generar.sh            # Windows (Git Bash): ~2 min
```

1. `frases.js` saca la lista de frases (id, quién, texto).
2. `generar.ps1` las dice con la mejor voz instalada:
   - prefiere inglés de Australia, luego de Reino Unido y luego de EE. UU., femenina si la hay;
   - habla un poco más despacio;
   - las guarda en WAV de 22 050 Hz, mono.
3. `procesar.py` (numpy):
   - sube el tono remuestreando, que también acelera: `bluey` ×1,22 y `bingo` ×1,40, así salen dos voces distintas de la misma;
   - quita los silencios de los extremos e iguala el volumen;
   - escribe el manifest.

**Voz australiana:** Configuración de Windows > Hora e idioma > Voz > Agregar voces > «English (Australia)». El generador solo ve las voces «Desktop» de System.Speech: si la nueva no aparece, se queda con la de EE. UU. (Zira).

**Voces definitivas:**
- Pueden ser **grabaciones con permiso**, con el mismo nombre de fichero (`find_apple.wav`, `word_apple.wav`…) en la misma carpeta y en el manifest.
- No se clonan ni se imitan voces de nadie, y menos las de los actores infantiles de una serie.
- El juego no necesita estos audios para funcionar: sin ellos usa la voz local del navegador o el bocadillo de texto.
