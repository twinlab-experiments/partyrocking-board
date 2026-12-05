# 6.2 · Música y efectos originales para Circle & Snap

La voz enseña el nombre del objetivo. La música acompaña la búsqueda y deja silencio suficiente para oírlo. Crear melodías, interpretaciones, síntesis y grabaciones propias. Conservar sesión, pistas y registro de autoría por archivo.

| Escena / ID | Bucle propuesto | Instrumentación y ambiente independiente |
|---|---|---|
| Kitchen / mus_kitchen | 16 compases, 4/4, 96 BPM, 40 s | Piano de fieltro, contrabajo pulsado y golpes suaves de cuchara de madera. amb_kitchen: aire de habitación y hervor distante. |
| Farm / mus_farm | 16 compases, 4/4, 80 BPM, 48 s | Guitarra de nailon con bajo alterno, dos notas de flauta en las respuestas. amb_farm: hierba al viento y madera que cruje ocasionalmente. |
| Safari / mus_safari | 16 compases, 4/4, 100 BPM, 38,4 s | Láminas de madera graves, cuerda pulsada y semillas agitadas en contratiempo. amb_safari: hojas amplias y agua tranquila. |

## Catálogo de efectos

| ID | Evento | Diseño y duración aproximada |
|---|---|---|
| trace_start / trace_loop / trace_end | Dedo baja, dibuja y se levanta | Contacto blando de 60 ms, roce de lápiz en bucle de 0,8 s, salida de 80 ms. Cortar el roce también al cancelar. |
| shutter | Foto confirmada | Dos clics mecánicos apagados en 150 ms. Una emisión por foto. |
| album_land / page_turn | Foto entra en el álbum / cambia la página | Papel sobre cartón, 220 ms / hoja que se curva, 350 ms. |
| reward | Completa el escenario | Tres notas originales de madera y una campanilla amortiguada, 850 ms. |
| ui_tap / retry | Selección / nuevo intento | Toque de corcho de 70 ms / roce suave de 120 ms. |
| animal_{id} | Revelación de animal | Farm: cow, pig, sheep, horse, chicken, duck, cat, dog. Safari: lion, elephant, giraffe, zebra, monkey, butterfly, parrot, frog. Una toma breve por ID (0,3–1 s). Para butterfly usar aleteo estilizado de papel; para giraffe, pisadas suaves. |

Reservar llamadas reconocibles para después del acierto. Los distractores solo suenan si el juego presenta al animal. En ambientes, evitar sonidos que anticipen el objetivo.

## Entrega y mezcla propuestas

- Máster WAV PCM, 48 kHz, 24 bits. Música y ambiente en estéreo; efectos puntuales en mono. Exportar copias offline en el formato admitido por MesaSonido. Entregar el punto inicial y final de cada bucle en muestras.
- Mezclar alrededor de la voz. Como punto de partida, música 12 dB por debajo de la locución y ambiente 18 dB por debajo, comparados por nivel percibido. Al hablar, atenuar música y ambiente otros 6 dB en 60 ms; recuperar en 300 ms. Limitar el pico verdadero de la mezcla a −1 dBTP.
- Probar tres vueltas seguidas de cada bucle, una instrucción durante el trazo y dos aciertos consecutivos. Comprobar en altavoces de mesa que se entiende el sustantivo completo. Cancelar los bucles de la escena anterior al cambiar de mapa.
- Registrar por ID el autor, la fecha, la sesión fuente, las condiciones de uso y el archivo exportado. Estado: brief para producción; la composición, grabación y validación en MesaSonido quedan pendientes.
