# Circle & Snap: evaluación de referencias gráficas externas

Revisión del 5 de diciembre de 2026. Se descargaron los cuatro PDF de Bluey.tv, se abrieron sin reparación ni contraseña y se renderizaron e inspeccionaron sus **13 páginas**. Los cuatro archivos originales, sin modificaciones, están en [TwinBox / Circle-and-Snap / Assets / Referencias](https://drive.google.com/drive/folders/14e5nRItVKkr50_SWnGigAvNnQbcHx64G). Se verificó que el SHA-256 de cada copia en Drive coincide con el de la descarga y que el acceso sigue restringido al propietario; los enlaces no conceden acceso.

## Evaluación

| Referencia | Contenido verificado y limitación | Enlaces |
|---|---|---|
| **Jumping Jack** · 3 págs. | Pág. 1: montaje. Págs. 2–3: Bluey y Bingo, respectivamente. Cabeza y torso unidos al soporte de puerta, dos brazos, dos piernas y cola separados, con marcas de unión. Combina trazados e imágenes incrustadas; no es un juego de capas anatómicas limpio. Útil para plantear pivotes de hombros/caderas y cola en un rig original. No hay codos, rodillas ni cara animable. El título interno es *Bluey Door hanger craft*, pero el contenido sí corresponde a Jumping Jack. | [Original](https://www.bluey.tv/wp-content/uploads/2019/06/Bluey-Jumping-Jack-Accessible.pdf) · [Drive (restringido)](https://drive.google.com/file/d/1H0-P54onH4Q70DGFvrjYbGEMTR8XMfbh/view?usp=drivesdk) |
| **Where’s Bingo?** · 2 págs. | Ocho poses vectoriales (cuatro en cada página; una de medio cuerpo). Pág. 1: invertida, sentada con manos junto a la cara, de pie con manos juntas y salto lateral. Pág. 2: asomada, de pie con brazos abiertos, de pie de tres cuartos y sentada. Buena referencia para cambiar poses completas; no hay fotogramas consecutivos ni articulaciones editables. Los dibujos vienen con guías de tijera y recorte. | [Original](https://www.bluey.tv/wp-content/uploads/2024/12/Bluey_Minisodes_WheresBingo_Activity_A4.pdf) · [Drive (restringido)](https://drive.google.com/file/d/1huBSr7qYFyJp-zKPqpgH6cQKgU8kJcLP/view?usp=drivesdk) |
| **Paper Tube Toys** · 3 págs. | Pág. 1: instrucciones y fotos de montaje. Págs. 2–3: troqueles vectoriales para Bluey y Bingo; cara, orejas (frontal y trasera), cejas y otras formas pensadas para trasladar a papel de colores. Útil como referencia de simplificación geométrica, no como rig o sprites listos para Canvas. Prioridad baja. | [Original](https://www.bluey.tv/wp-content/uploads/2020/04/Bluey-and-Bingo-Paper-Tube-Craft.pdf) · [Drive (restringido)](https://drive.google.com/file/d/17QJaDNekhKS4BuvCEsqCxyYEGF0eVfwV/view?usp=drivesdk) |
| **Puppet Show** · 5 págs. | Págs. 1–2: fondos horizontales de cuarto de juegos y cocina. Pág. 3: camas y accesorios de dormitorio. Pág. 4: Bandit, Chilli, Bluey y Bingo de cuerpo entero, en poses estáticas. Pág. 5: cuencos, sillas y taburete. Cada página es un único mapa de bits con máscara, no objetos o capas vectoriales independientes. Buena referencia de composición y escala; no sustituye al fondo Kitchen original ni sirve como rig. | [Original](https://www.bluey.tv/wp-content/uploads/2021/04/PuppetPlay-Puppets.pdf) · [Drive (restringido)](https://drive.google.com/file/d/1QDO5igG20ohyT8Ol2G7gLk2GDULSqusf/view?usp=drivesdk) |

FreeSVGDownload y Comic Studio quedan fuera de esta revisión: no se verificaron sus archivos ni sus licencias.

## Integridad de los archivos

| Archivo | Bytes | SHA-256 |
|---|---:|---|
| `jumping-jack.pdf` | 821468 | `f4a463a40bc7e6c1ab293e74381322e42a2affad54358bfa3f89d56959f597f8` |
| `wheres-bingo.pdf` | 920707 | `b35bd3bb001ef84836dfd5e0d094eb1bcac23cb8f0c1b3bcd0287fdeebd8ceab` |
| `paper-tube.pdf` | 1105687 | `e6e18f582226afc5e9e6d93f283a6ab247b79a7357a35bcf6f5868cce10938a2` |
| `puppet-show.pdf` | 7708985 | `bd9959346bc3ffa5d2187d639797009e64030206140621e839f3cb2489f378fd` |

## Derechos y límites

Las descargas son actividades oficiales, no un pack de videojuegos. Los [términos enlazados por Bluey.tv](https://www.bbcstudios.com/terms-conditions/) limitan el acceso a uso personal y no comercial y exigen permiso previo por escrito para otros usos; no se ha verificado una autorización de redistribución o integración pública para estos PDF ni sus derivados. El repositorio solo enlaza a las referencias: **no subir PDF, páginas renderizadas, capturas, SVG extraídos, recortes ni sprites derivados**. Tampoco incluirlos en el manifest, builds públicos, cachés offline, artefactos de CI o despliegues. Mantener los originales en Drive restringido o, para consulta, en una carpeta fuera del checkout y del directorio servido.

## Encargo recomendado para Claude Code

1. **Primera entrega, con arte propio:** usa el [paquete de producción original](../produccion/README.md) para cocina, granja, safari e interfaz. Mantén los guías originales como salida pública. Usa Jumping Jack para entender cómo se comporta un rig simple, Where’s Bingo? para seleccionar categorías de poses y Puppet Show para juzgar escala y legibilidad; no traslades contornos, fondos ni personajes de esos PDF al juego.
2. **Prototipo del importador:** valida con arte propio de prueba el contrato existente de [guías](../../../games/circleandsnap/README.md#los-guías-huecos-bluey-y-bingo): `assets/privados/personajes.json`, dos IDs existentes (`bluey` y `bingo`), `poses.reposo` obligatoria, `alto` en píxeles del mundo y `apoyo` normalizado. Empieza por reposo y añade, si existen, hablar, señalar y celebrar. Usa los nombres exactos del contrato. Alinea lienzos transparentes y anclaje de suelo entre poses; sin un fotograma dedicado, conserva el comportamiento del reproductor y prueba la vuelta a reposo. No uses las ocho ilustraciones como si fueran una secuencia.
3. **Solo con derechos documentados para el uso concreto:** registrar fuente, versión, titular y alcance antes de importar cualquier recurso de terceros. Si solo se autoriza el uso familiar, la prueba debe ser local y no desplegada; no asumir que estar en `assets/privados/` protege un archivo si se copia a un servidor. Si faltan recursos autorizados, continuar con los guías originales. No implementar un rig de terceros ni redibujar zonas ocultas como parte de esta entrega.
4. **Criterios de aceptación:** sin paquete y con `?privados=0`, deben mostrarse los guías originales sin errores. Con un paquete de prueba, verificar alturas, apoyo estable al cambiar de pose y que siguen funcionando pista, celebración y voces. Ejecutar `npm test`. Inspeccionar lo que se va a publicar y comprobar que no incluye PDF, recortes, paquetes privados ni referencias de red a Drive. No cambiar las reglas del gesto, la foto ni el álbum.

## Resultados técnicos: motor de personajes (5 de diciembre de 2026)

La prueba de concepto del motor está en [`experiments/character-rigging/`](../../../experiments/character-rigging/README.md). Esta evaluación se usó así:
- **Jumping Jack:** el rig «bípedo» de cinco articulaciones (brazos, piernas y cola) más cabeza y orejas, con pivotes de hombros, caderas y cola, límites de giro y orden de dibujo.
- **Where's Bingo?:** las categorías de estados del motor (reposo, señalar, pensar, alegría, celebrar, animar, andar, hablar). Las ocho poses son estados distintos, nunca fotogramas de una secuencia.
- **Paper Tube Toys:** la estructura de capas de la cara (ojos, pupilas, cejas, boca).

Ni el rig ni las piezas salen de los PDF. Ningún PDF, página, recorte ni trazado se ha usado ni copiado: el motor se ha validado con **arte propio**, los cachorros provisionales y el zorro y la liebre originales del proyecto. Las referencias privadas no se han abierto.

- **Herramientas, probadas de verdad:**
  - **OpenBone:** MCP `@openbone/mcp` 0.4.18 con 153 herramientas; rig y animación hechos con 43 llamadas sin errores, exportados e importados en el motor, que reproduce su pose con menos de 0,6° y 0,6 px de diferencia.
  - **Rigby2D:** MCP conectado (61 herramientas, con AutoRig de PSD/SVG y controles de cara).
  - **Bone-2D:** sin MCP.
- **Motor:** propio, en Canvas 2D y sin dependencias.
  - **Niveles:** poses completas (el contrato `personajes.json`, compatible hacia atrás), hojas de sprites, piezas con rig, y animaciones por fotogramas clave con IK de señalar, muelles y expresiones combinables.
  - **Medido en Chromium de este equipo, no en la Lenovo:** 60 FPS con 12 personajes articulados, 0,5 ms por fotograma.
- **Para cargar a los guías autorizados**, quien tenga los derechos tiene que aportar uno de estos paquetes, con `derechos` documentados y siempre en `assets/privados/`, fuera de Git y de cualquier despliegue:
  - imágenes completas por pose (nivel 1, ya funciona);
  - hojas de sprites (nivel 2);
  - **piezas separadas y completadas por debajo, con sus pivotes** (nivel 3, para mover las extremidades);
  - un rig ya animado (nivel 4).

  El detalle está en [`experiments/character-rigging/docs/paquetes.md`](../../../experiments/character-rigging/docs/paquetes.md#qué-haría-falta-para-cargar-los-personajes-autorizados-de-la-familia).
