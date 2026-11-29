# 🍳 Tiny Chefs

Juego de cocina **cooperativo** para la mesa, en cuatro locales que cambian al subir de nivel (cocina casera, hamburguesería, pizzería y braserí) y un restaurante final: los comensales llegan, se sientan y piden platos con dibujos. Los jugadores, sin cocineros que manejar ni mandos, **tocan la cocina directamente**: arrastran ingredientes desde la despensa, cortan con toques, baten manteniendo pulsado, asan, hierven, hornean, emplatan y llevan cada plato a su mesa. Todo a la vez y con varias manos.

Es un diseño propio: toma la idea del género (cocina cooperativa en una pantalla compartida, como los juegos de cocina de mesa o de consola) sin copiar nombres, arte, personajes ni niveles.

## Cómo se juega

```
 ┌────────┬──────────────────────────────────────┬──────────────┐
 │        │  [G1]       [G2]        fregadero ▤  │   mesa 1     │
 │despensa│  [N1]       [N2]        encimera     │   mesa 2     │
 │ 2 × 6  │  [N3]       [N4]        emplatado    │   mesa 3     │
 │        │  [cuchillo batidor … esponja] [🗑]   │   mesa 4     │
 └────────┴──────────────────────────────────────┴──────────────┘
```

Las casillas `G` (grandes) y `N` (normales) las llena cada local con sus estaciones (ver [Locales](#locales)); el fregadero, la encimera, el emplatado y la papelera están siempre. En el restaurante: horno y parrilla arriba, tabla y bol en medio, sartén y olla abajo.

- **Arrastrar:** de la despensa a una estación; de una estación a otra; de una estación a un plato del emplatado; un plato a la mesa que lo ha pedido; cualquier cosa a la papelera. Mientras arrastras, las estaciones donde se puede soltar brillan en verde, y si sueltas donde no vale, vuelve a su sitio.
- **Tocar:** cortar en la tabla (4 toques), saltear en la sartén, dar la vuelta a la carne en la parrilla y fregar.
- **Mantener pulsado:** batir en el bol (3 s), remover la olla (hierve 2,5 veces más rápido) y fregar. Si lo que hay ya está hecho, pulsar es coger: se puede sacar del bol o de la olla arrastrando tan despacio como se quiera.
- **Solo:** sartén, olla, parrilla y horno cocinan solos mientras haces otra cosa. En el modo restaurante, si se dejan demasiado, se queman (primero sale humo y una llama que parpadea).
- **Utensilios** (barra de abajo, opcionales): arrastra el cuchillo hasta la tabla y muévelo para cortar, o el batidor sobre el bol, la cuchara sobre la olla, la espátula sobre la sartén o la parrilla, la esponja sobre el fregadero y el molinillo sobre un plato (lo sazona: +5 puntos). Un toque en un utensilio lo elige para las piezas físicas sin identificar.
- **Platos:** el emplatado tiene dos platos. Al servir, los comensales comen, se van contentos y dejan el plato sucio en el fregadero. Sin platos limpios, ¡a fregar! (en los niveles sin fregadero, los platos vuelven limpios solos).
- **Pedidos:** cada mesa pide uno o dos platos, con dibujos grandes y la paciencia: una carita (contenta, seria o preocupada) y una barra verde, amarilla y roja, que además se vuelve a rayas al final (así no depende solo del color). Si llevas un plato que no han pedido, el bocadillo se sacude, los comensales niegan con la cabeza con un «?» y el plato vuelve.
- **Comensales:** entran andando hasta su silla (los de la izquierda por el pasillo, los de la derecha por la puerta), comen con su tenedor y se van dando saltitos (o despacio, si se han cansado de esperar). Cada uno con su peinado, ropa y algún detalle (lazo, gafas, pecas).
- **Recetario:** un toque en el dibujo de un pedido enseña sus pasos en dibujos (ingrediente → estación → resultado → plato, con los extras posibles). Se cierra con otro toque o solo.
- **Horno:** al completar masa, salsa y queso, la pizza espera 3 s antes de hornearse: en ese rato aún se le pueden poner extras, y un toque la mete ya. Una pizza a medio montar que sobra se arrastra a la papelera.
- Arriba: nivel (y cuántos cocinan), estrellas y puntos (lo que llevas / lo que hace falta para ★★★), el reloj (en el primer nivel, los platos servidos), **▦** niveles, **dos lados**, **⟲** girar para el otro lado de la mesa, sonido, pausa y empezar otra vez.
- En los dos primeros niveles, y en cualquier nivel hasta completarlo la primera vez (también en la cocina libre), una **mano** enseña el siguiente paso del pedido más antiguo (qué coger, dónde llevarlo, cuándo tocar y a qué mesa servirlo). Sale del plan de cada receta, así que vale para cualquier receta nueva.
- Atajos de teclado: espacio (pausa), R (otra vez), N (siguiente al ganar), M (sonido), G (girar) y L (dos lados).

### Recetas

| Receta | Qué hay que hacer | Extras (+5 cada uno) |
|---|---|---|
| 🥗 Ensalada | lechuga y tomate cortados, al plato | zanahoria, cebolla o pimiento cortados |
| 🍔 Hamburguesa | carne a la parrilla (dale la vuelta), lechuga cortada, pan y queso | tomate o cebolla cortados |
| 🍕 Pizza | masa (harina batida) + salsa (tomate cortado y batido) + queso, montados en el horno; se hornea | champiñón, pimiento o cebolla cortados, antes del queso |
| 🍝 Pasta con tomate | pasta hervida en la olla + salsa de tomate | queso, champiñones salteados |
| 🍳 Tortilla | huevo batido en el bol y cuajado en la sartén | champiñones o cebolla salteados, pan |
| 🥖 Bocadillo | pan, queso y tomate cortado, al plato | lechuga o pimiento cortados |
| 🥞 Crep | masa (harina batida) en la sartén | queso, champiñones salteados |
| 🥣 Crema de zanahoria | zanahoria cortada, hervida en la olla y triturada en el bol (tres estaciones) | queso, pan |
| 🍞 Tostadas con tomate | pan en la tostadora + salsa de tomate | queso |
| 🍟 Patatas fritas | patata cortada, en la freidora (toca para sacudir la cesta) | — |
| 🥤 Batido de fresa | fresa en la batidora (mantén pulsado) | plátano cortado |
| 🌭 Perrito caliente | salchicha a la parrilla, y pan | cebolla o pimiento cortados |
| 🍜 Tallarines frescos | masa (bol) estirada en la mesa de amasar (toques) y hervida en la olla + salsa de tomate | queso, champiñones salteados |
| 🥩 Chuletón con patatas | chuleta y patata a la brasa (dales la vuelta) | pimiento asado |
| 🐟 Pescado a la brasa | pescado a la brasa (con su vuelta) | lechuga cortada, patata asada |
| 🫑 Escalivada | pimiento y cebolla a la brasa | tomate cortado |

Puntos al servir: los de la receta (20 a 45), +5 por extra, +5 si está sazonado, **+10 si la carne o el pescado de la brasa está «al punto»** (sacado en los 2,5 s después de hacerse; la insignia dorada y «¡Al punto!» lo avisan) y una propina de hasta +15 según la paciencia que quedaba. **Racha:** platos servidos seguidos sin que nadie se vaya sin comer; desde el tercero, +5, +10, +15… (como mucho +20 por plato). Si alguien se va sin comer, la racha vuelve a cero.

**Hora punta:** en casi todos los niveles con reloj desde el segundo, a mitad del servicio suena una campanilla, sale «¡Hora punta!» y durante un rato los comensales llegan el doble de deprisa (y la música va más rápida).

### Locales

El escenario cambia al subir de nivel: cada local tiene **su forma de cocina** (V2.3), su aspecto (suelo, pared y toldo, comedor, mesas y despensa) y sus estaciones nuevas. Al entrar en otro local sale su cartel («🍔 Hamburguesería»). Todo está en `js/locales.js` (datos).

| Local | Forma de la cocina | Aspecto | Estaciones nuevas |
|---|---|---|---|
| 🏠 Cocina casera | la de casa: tostadora y *alacena* arriba; tabla y bol; sartén y olla | azulejos con cenefa azul, mantel de cuadros azules | **tostadora** (cuece sola; el pan salta al tostarse) |
| 🍔 Hamburguesería | **línea de plancha**: la parrilla a lo ancho del fondo (3 huecos); la freidora alta (dos cestas) a un lado; tabla y batidora al otro | diner: azulejos rojos, suelo a cuadros, mesas rojas con banquetas | **freidora** (cuece sola; un toque sacude la cesta) y **batidora** (mantener) |
| 🍕 Pizzería | **horno grande al fondo**, a lo ancho y con leña a los lados; debajo, tabla, bol, mesa de amasar y olla | ladrillo, toldo tricolor, manteles de cuadros rojos | **mesa de amasar** (toques: estira la masa con el rodillo) |
| 🔥 Braserí | **la brasa en el centro**, a lo ancho (3 huecos); delante, tabla y olla; detrás, bol y la *leñera* | piedra, vigas con ristras de ajos, madera oscura y velas | **brasa** (vuelta a mitad y «al punto») |
| 🍽️ Restaurante | la de siempre: horno y parrilla; tabla y bol; sartén y olla | el original | — |

(*en cursiva*: decoraciones.) El fregadero, la encimera, el emplatado, la papelera, la despensa y el comedor están siempre en el mismo sitio, así que la cocina ampliada (3 y 4 jugadores) y el modo de dos lados funcionan igual en todos los locales.

**Cómo se define una forma de cocina:** un local puede traer sus `casillas` (rectángulos de cualquier tamaño dentro de la zona de la cocina), las `formas` de las estaciones que no van en una casilla de su clase (dónde van sus huecos) y cuántos `huecos` tiene cada una. `TCLocales.validar` comprueba que nada se pisa ni se sale y que los huecos caen dentro, y `npm test` lo ejecuta. Las estaciones en una casilla propia tienen su sprite a medida (`stations/<local>/<estación>.png`), que la fábrica genera sola; si falta, se dibujan por código, nunca con el sprite de otro tamaño.

### Niveles

Tres por local y, al final, el restaurante completo. El progreso se guarda por el `id` de cada nivel, así que reordenarlos no lo pierde.

| | Local | Nivel | Aprende | Recetas | Mesas | Tiempo |
|---|---|---|---|---|---|---|
| 1 | 🏠 | Mi primera ensalada | cortar, emplatar y servir | ensalada | 3 | sin reloj: 4 platos |
| 2 | 🏠 | Desayuno divertido | batir huevos, sartén (saltear), la tostadora, mesas que piden dos platos | tortilla, tostadas, ensalada | 4 | 3:30 |
| 3 | 🏠 | Merendero | recetas de varios pasos (crema: tabla → olla → bol); la masa también va a la sartén | bocadillo, crep, crema | 4 | 4:30 |
| 4 | 🍔 | Hamburguesería | parrilla, dar la vuelta, juntar cosas en el plato | hamburguesa, ensalada | 3 | 3:00 |
| 5 | 🍔 | Hamburguesas y patatas | la freidora (sacar a tiempo) | hamburguesa, patatas, ensalada | 4 | 3:30 |
| 6 | 🍔 | Diner americano | la batidora, salchichas a la parrilla | hamburguesa, perrito, patatas, batido | 4 | 4:30 |
| 7 | 🍕 | Pizzería | bol (batir), montaje en el horno, fregadero | pizza, ensalada | 3 | 3:30 |
| 8 | 🍕 | Pasta italiana | olla (remover), salsa | pasta, pizza | 4 | 4:00 |
| 9 | 🍕 | Noche italiana | la mesa de amasar: tallarines frescos (bol → amasar → olla) | tallarines, pizza, pasta, ensalada | 4 | 4:30 |
| 10 | 🔥 | Braserí | la brasa: vuelta y «al punto» | chuletón, escalivada, ensalada | 4 | 4:00 |
| 11 | 🔥 | Pescado del día | brasa y crema a la vez | pescado, crema, ensalada | 4 | 4:00 |
| 12 | 🔥 | Mar y montaña | repartirse la brasa | pescado, chuletón, crema, escalivada | 4 | 5:00 |
| 13 | 🍽️ | Restaurante completo | todo abierto | las cinco primeras | 4 | 5:00 |
| ∞ | 🍽️ | Cocina libre | sin reloj, nada se quema y nadie se va | ocho recetas | 4 | — |

El selector de niveles los enseña en una fila por local, con su color.

Cada nivel abre solo las estaciones e ingredientes que necesita; las demás se ven tapadas con un candado. Las estrellas van por puntos y dependen de **cuántos cocinan** (se elige en el selector de niveles, de 1 a 4, y se ve junto al nivel): los umbrales de cada nivel están pensados para dos, y con uno solo bajan al 75 % (`C.jugadores`). Están ajustadas con cocineros de prueba (ver [Pruebas](#pruebas)).

### Modos

- **Restaurante** (los niveles): reloj de 3 a 5 minutos, pedidos a la vez, paciencia limitada, la comida se quema, puntos con propina y de 1 a 3 estrellas.
- **Mis niveles**: los hechos con el [editor](#editor-de-niveles), detrás de la aventura y siempre abiertos.
- **Libre** (∞ en el selector): para los más pequeños. Sin reloj, sin quemar, sin que nadie se vaya y sin puntos que conseguir: a experimentar.
- **Cooperativo local**: siempre. No hay pantalla partida ni personajes: cada mano (dedo o ratón) lleva su propio gesto, así uno corta mientras otro bate, otro arrastra y otro sirve.
  - **Cuántos cocinan** (en el selector de niveles, de 1 a 4) cambia las estrellas y, con **3 o 4**, amplía la cocina para que nadie espere: dos tablas de cortar, tres platos en el emplatado y un plato limpio más (`C.ampliar`; un nivel puede dar sus propios huecos con `huecos`).
  - **Dos lados de la mesa** (botón o L): la barra de arriba se gira 180° para los que se sientan arriba, y los de abajo tienen su propio marcador (estrellas, puntos y reloj) bajo la despensa. El mensaje del principio y la tarjeta del final salen dos veces, una para cada lado, y el recetario se abre hacia el lado de la mesa que lo ha pedido (la mitad de arriba o la de abajo).

## Arquitectura

Mismo enfoque que Tiny Rescue: JavaScript sin compilar, Canvas 2D y módulos UMD. Las reglas no saben nada de la pantalla y se prueban en Node.

| Componente | Fichero | Qué hace |
|---|---|---|
| Configuración | `js/config.js` | Tiempos de cada estación, utensilios, puntos y la distribución de la escena (1920 × 1080): las 6 **casillas** de la cocina, la **forma** de cada estación (su clase de casilla y sus huecos relativos) y `colocar(distribución)`, que da sus rectángulos. |
| Locales | `js/locales.js` | Los 5 locales (datos): qué estación va en cada casilla, las decoraciones y el `tema` (colores). `zonas(C, local)` da las zonas del escenario; `para(estaciones)`, el local donde caben (lo usa el editor). |
| Ingredient Registry + Recipe Engine | `js/recetas.js` | Ingredientes, transformaciones `[ingrediente, desde, estación, hasta]`, montajes (pizza), recetas (`requiere` y `extras`), `recetaDe`, `cabeEnPlato`, y un **plan** que deduce de los datos los pasos de cada receta. |
| Cooking Station Manager + Cooking Action Controller | `js/cocina.js` | Qué hay en cada estación, transformaciones, quemado, platos y fregadero. Las **operaciones semánticas** (ver abajo). |
| Customer Manager + Order Manager | `js/comensales.js` | Llegadas, pedidos, paciencia, comer y marcharse. Azar con semilla: el mismo nivel siempre trae los mismos comensales. |
| Game State + Score Manager | `js/partida.js` | Reloj, puntos (receta, extras, sazonado y propina), estrellas, modos y fin. |
| Level Config | `js/niveles.js` | Los 13 niveles (3 por local y el restaurante completo) y la cocina libre (datos). |
| Cocineros de prueba | `js/cocinero.js` | Juegan un nivel con las operaciones semánticas, como una persona tranquila: comprueban en las pruebas que cada nivel se puede ganar y proponen las estrellas en el editor. |
| Editor de niveles | `js/editor-nivel.js` + `js/editor.js` | La lógica sin DOM (las recetas deciden estaciones y despensa; estrellas con un cocinero de prueba) y el panel (`?modo=editor`). |
| Level/Progress Manager | `public/lib/gestor-niveles.js` | **Compartido** con Tiny Rescue: orden, desbloqueo y mejores estrellas en `localStorage` (`tinychefs.progreso`). |
| Escena (render) | `js/escena.js` + `escena-fondo.js`, `escena-cocina.js`, `escena-comedor.js`, `escena-locales.js` | La cocina en 2.5D, con las zonas del local del nivel. `escena-locales.js`: las estaciones de los locales, las decoraciones y el aspecto de cada uno. `escena.js`: geometría (qué hay en cada punto, para la entrada), el bucle de dibujo, arrastres, destinos y partículas. El fondo fijo se pinta en su propio lienzo, debajo, solo cuando cambia (`escena-fondo.js`); cada fotograma se dibuja encima lo que cambia: la cocina (`escena-cocina.js`) y el comedor con la guía y el recetario (`escena-comedor.js`). Son métodos de la misma clase, repartidos por zonas. |
| Dibujos | `js/dibujo-comida.js` | Ingredientes en cada estado, platos, recetas y utensilios: con su sprite si lo hay (la pizza por capas, los extras encima del plato, lo quemado oscurecido) y, si no, dibujados por código. Lo que más se repite de los dibujos por código (alimentos y platos) se dibuja una vez en un lienzo aparte a la escala de la pantalla y luego se copia (caché de 120 dibujos). |
| Mouse/Touch Input Adapter + Drag and Drop | `js/entrada.js` | Pointer Events → operaciones semánticas. Un gesto por `pointerId` (sin variables globales del arrastre). |
| Physical Tool Input Adapter | `js/utensilios-mesa.js` | Preparado para la fase 2: piezas físicas → las mismas operaciones. |
| Audio Manager | `js/audio.js` | Efectos de cocina sobre el sintetizador **compartido** `public/lib/sonido.js` (`MesaSonido`, también lo usa Tiny Rescue): una musiquilla con el carácter de cada local (el timbre y la escala: triángulo tranquilo en la casera, onda cuadrada y blues en el diner, mayor y ágil en la pizzería, cálida y dórica en el braserí) y el tono y el tempo de cada nivel, más rápida en la hora punta, y un arpegio propio para cada receta servida. |
| Diario de partidas | `js/diario.js` + `diario.html` | Apunta cada partida terminada (servidos, esperas, propinas, perdidos, quemados, tirados, platos equivocados, «al punto») en `localStorage` (`tinychefs.diario`) y la resume por nivel y jugadores, con un consejo para ajustar. Ver [Probar en la mesa](#probar-en-la-mesa). |
| Asset Manager | `js/sprites.js` | Carga y decodifica las imágenes de `assets/` que estén en `assets/manifest.json` (ninguna con `?sprites=0`); si una no está, se usa su dibujo por código. `estacion()` / `enRect()` colocan los sprites de estaciones y muebles sobre su rectángulo de `config.js`. |
| Efectos | `js/efectos.js` | Sucesos de la lógica → sonidos, partículas y animaciones. |
| Interfaz | `js/ui.js` | Barra de arriba, pausa, fin del servicio y selector de niveles (con `mesa.alTocar`). |
| Arranque | `js/juego.js` | Une los módulos, escala el escenario a la pantalla, lo gira 180° y lleva el bucle a paso fijo (1/60 s). Con **calidad adaptativa**: si los fotogramas tardan, prueba a dibujar a menos resolución, y si no mejora lo deshace (en 4K lo lento suele ser componer la página, no el juego). |

### Operaciones semánticas

Toda la entrada termina en estas operaciones de `TCCocina`; `quien` identifica cada mano (un puntero, una pieza física…):

| Operación | Equivale a | Qué hace |
|---|---|---|
| `coger(quien, origen)` | pickIngredient / collectFood | Coge un ingrediente de la despensa, lo que hay en una estación, un plato o lo montado en el horno (solo para tirarlo). Lo que se coge no sale de su sitio hasta que se suelta en un destino válido; un mismo alimento no lo pueden coger dos manos. |
| `puedeSoltar(quien, destino)` | moveIngredient | ¿Se puede soltar ahí? (para resaltar destinos mientras se arrastra) |
| `soltar(quien, destino)` | dropIngredient / serveDish | Suelta en una estación, un plato, la papelera o una mesa. Si no vale, vuelve a su sitio. |
| `cancelar(quien)` | | Lo que se llevaba vuelve a su sitio. |
| `tocar(est, i)` | activateStation | Cortar, saltear, voltear, fregar, meter la pizza en el horno. |
| `empezarAccion` / `terminarAccion` | startAction / finishAction | Mantener: batir, remover, fregar, sazonar. Varias manos a la vez suman. |
| `utensilio(quien, u, est, i)` | applyTool | Un utensilio sobre su estación: un toque, o empieza su acción. |
| `actualizar(dt)` | updateAction | Avanza lo que se mantiene y las cocciones (lo llama la partida a paso fijo). |

### Multitáctil

- Pointer Events con `setPointerCapture`; cada `pointerId` lleva su gesto (arrastre, toque, mantener o utensilio) y su propia mano en la cocina (`"p" + pointerId`).
- Conflictos: el segundo que intenta coger algo que ya lleva otro no coge nada; si dos sueltan a la vez en el único hueco libre, entra el primero y lo del segundo vuelve a su sitio. Nunca se duplica ni se pierde nada (lo comprueban las pruebas).
- Sin scroll, zoom, selección ni menú contextual (`touch-action: none` y `mesa.css`).
- En las estaciones que se mantienen, la acción empieza al bajar el dedo; si el dedo se mueve enseguida, se convierte en arrastre (así se puede sacar lo que hay en el bol con un gesto rápido).

### Utensilios físicos (fase 2)

`js/utensilios-mesa.js` escucha `pieza:puesta / movida / quitada` de la mesa y los traduce a las mismas operaciones:

- un utensilio de **mantener** (batidor, cuchara, esponja, molinillo) apoyado y moviéndose sobre su estación → `empezarAccion` … `terminarAccion`;
- uno de **toques** (cuchillo, espátula) → un toque cada 60 px de recorrido sobre su estación.

La pantalla capacitiva no sabe qué utensilio es cada pieza: lo dice `MAPA` (tipo de pieza del catálogo → utensilio: ficha roja = cuchillo, amarilla = batidor, azul = cuchara, verde = esponja). Si una pieza no está en el mapa, vale el utensilio **elegido** en la barra (identificación asistida). Si la pantalla pierde la pieza un momento, la acción sigue 1,2 s, y si vuelve a aparecer cerca, continúa. Las coordenadas del escenario son fijas (1920 × 1080) aunque la pantalla cambie de tamaño o se gire.

**Patas y dedos.** Las patas de una pieza también llegan como Pointer Events, y la entrada las tomaría por dedos. Al reconocerse una pieza, los gestos recién empezados bajo ella se cancelan (eran sus patas). Si debajo hay dedos que ya se estaban usando (moviéndose o desde hace más de 0,4 s), la «pieza» son en realidad tres dedos que han coincidido con su forma, y se ignora.

**Probarlo sin piezas:** abre el juego con `?sim=1` (o pulsa F2) y arrastra una ficha del simulador a su estación: la ficha roja a la tabla (y muévela para cortar) o la amarilla al bol.

### Por qué no TypeScript ni Phaser

El proyecto es JavaScript sin compilar, sin dependencias y sin CDN, y los otros dos juegos (Paper Ball y Tiny Rescue) usan Canvas 2D con módulos UMD probados en Node. Tiny Chefs sigue ese mismo stack: no necesita un motor de físicas (todo son zonas, arrastrar y soltar, temporizadores y estados), así que añadir Phaser y un paso de compilación solo para este juego rompería la coherencia con los demás y la regla de «todo local, sin compilar». Para reutilizar lo común se han sacado a `public/lib/` el gestor de niveles y el sintetizador, que ahora comparten Tiny Rescue y Tiny Chefs. Del resto se reutiliza el **diseño**, no el código: el arrastre de Tiny Rescue (`TRArrastre`) está atado a su gestor de piezas (colocar, mover y girar piezas en un mundo con rejilla), así que `TCEntrada` sigue el mismo patrón (un gesto por `pointerId`, la entrada traducida a operaciones, sucesos para los efectos) con las operaciones de la cocina. Igual con el adaptador de piezas físicas, el bucle a paso fijo, la vista girada y la interfaz con `mesa.alTocar`.

## Editor de niveles

Desde el selector de niveles (la última tarjeta) o con `?modo=editor`. Un nivel de Tiny Chefs no se dibuja: se elige qué recetas se piden y cómo es el servicio, y la cocina de detrás enseña al momento qué estaciones e ingredientes abre (las recetas deciden la despensa y las estaciones, también las de sus extras).

- **Recetas** que se piden (al menos una), **mesas** (3 o 4), **platos por mesa** (1 o 2), **tiempo** (sin reloj, hasta servir unos platos, o de 2 a 5 minutos), **paciencia**, ritmo de **llegadas**, **platos limpios** y opciones: la comida se quema, se van si esperan mucho, hay que fregar, hora punta y mano que guía.
- **Calcular estrellas:** un cocinero de prueba juega el nivel (tarda menos de un segundo) y propone los puntos: ★ el 30 %, ★★ el 60 % y ★★★ lo que saca él (para dos jugadores; uno solo llega a ★★★ con el 75 %). Cambiar algo borra las estrellas.
- **Probar** juega el nivel tal cual (**Editar el nivel** vuelve al panel), **Guardar** lo deja en «Mis niveles» (en este navegador, `tinychefs.mios`), **Exportar** descarga el JSON para copiarlo en `js/niveles.js`, y la lista de abajo abre o borra los guardados.

## Pruebas

`npm test` (`test/tinychefs.js`, sin navegador):

- los datos: cada receta se puede preparar con las transformaciones que hay; cada nivel tiene las estaciones e ingredientes de sus recetas, en su local, y caben en la despensa; tres niveles por local y el restaurante al final;
- los locales: cada estación cabe en su casilla, las zonas de cada uno, y que un nivel solo abre las estaciones de su local;
- las estaciones de los locales (tostadora, freidora, batidora, mesa de amasar) y la brasa «al punto», que vale más;
- cada estación: cortar con 4 toques, batir manteniendo (dos manos, el doble de rápido), remover, saltear, la parrilla que se para hasta darle la vuelta, el horno que monta la pizza, quemarse solo si el nivel lo dice;
- platos: qué se puede poner, la receta con sus extras, servir, comer, platos sucios, fregar, la papelera, el molinillo;
- varias manos: nada se coge dos veces ni se duplica;
- comensales: llegan, piden, se les acaba la paciencia (o no, en el modo libre), y siempre los mismos con la misma semilla;
- partida: reloj, pausa, estrellas (según cuántos cocinan), la cocina ampliada con 3 o 4 jugadores, la racha, la hora punta, el primer nivel que acaba al servir 4 platos;
- **cocineros de prueba**: juegan cada nivel solo con las operaciones semánticas (arrastrar 1,1 s, tocar 0,25 s, mantener, esperar a que se cueza). Uno solo saca ★★★ con los umbrales de un jugador, dos a la vez con los de dos, y tres en la cocina ampliada también.
- el editor: lo que deciden las recetas, límites y opciones, y que las estrellas propuestas son alcanzables. `INFORME=1 node test/tinychefs.js` enseña sus puntos.
- el horno: extras durante la espera, el toque que lo mete ya y tirar a la papelera una pizza a medio montar.

**En el navegador:** `npm run e2e` (`test/e2e/tinychefs.js`, con Chromium y Playwright, que no viene con el proyecto: `npm i --no-save playwright && npx playwright install chromium`, o `PLAYWRIGHT=/ruta/a/playwright`). Trece pruebas (y la del diario, en Node): el nivel 1 entero con el ratón desde el menú, las cinco primeras recetas con todos los gestos, las tres del merendero (crema, crep y bocadillo), los locales (el cartel, patatas en la freidora y un chuletón a la brasa al punto), lo quemado, dos dedos a la vez con eventos táctiles reales, las ayudas, jugadores y dos lados, los utensilios físicos con el simulador, racha, hora punta e imágenes, el editor de principio a fin, los sprites (se cargan todos, se usan y `?sprites=0` vuelve a los dibujos sin pedir ninguna imagen) y 60 fps en 1920 × 1080; y en todas, que no haya errores en la consola.

Además, a mano con Playwright, se han probado con el ratón las cinco recetas y todos los gestos (utensilios, mantener, voltear, montaje, fregadero, papelera, quemado), el nivel 1 completo, dos dedos a la vez con eventos táctiles reales, el selector, la cocina libre, la pausa, la vista girada, la cocina ampliada, el modo de dos lados, los utensilios físicos con el simulador (cuchillo y batidor), la hora punta, la racha, la reacción a un plato equivocado, las imágenes que sustituyen al dibujo y pantallas de 1920 × 1080, 1600 × 900 y 1366 × 768, a 60 fps y sin errores en la consola.

## Añadir…

**Un ingrediente:** añádelo a `INGREDIENTES` en `recetas.js` (nombre y color) y su dibujo a `dibujo-comida.js` (`D.<id> = (ctx, estado) => …`, un dibujo por estado). Si necesita prepararse, añade sus transformaciones (`["calabacin", "crudo", "tabla", "cortado"]`). La despensa enseña solo los ingredientes del nivel, hasta 12 (2 × 6).

**Una receta:** añádela a `RECETAS` con lo que `requiere` y sus `extras`, y su dibujo terminado a `RECETA` en `dibujo-comida.js` (para los pedidos). `npm test` dice si se puede preparar con las transformaciones que hay.

**Una estación:** su definición en `config.js` (`accion`: toques, mantener o coccion, con sus tiempos y huecos) y su `forma` (clase de casilla y huecos relativos); su sitio en la `distribucion` de un local (`locales.js`); su dibujo fijo (`_e_<id>`) y lo que cambia (en `_dinamicoLocales`), en `escena-locales.js`; su sprite en la fábrica (`estaciones.py`). Las transformaciones que la usan, en `recetas.js`.

**Un local:** una entrada en `LOCALES` (`locales.js`) con su distribución, decoraciones y `tema`, y sus sprites en la fábrica (`temas.py`: pared y mesas; las decoraciones, en `furniture/`).

**Un nivel:** lo más fácil es hacerlo con el [editor](#editor-de-niveles) y exportarlo. A mano, un objeto más en `niveles.js` (ver los campos al principio del fichero). `npm test` comprueba que tiene todo lo que hacen falta sus recetas y juega el nivel con los cocineros de prueba: ajusta `estrellas` con lo que diga `INFORME=1 node test/tinychefs.js`.

## Gráficos

Desde la V2.1, la comida, los platos, los utensilios, las estaciones, los muebles, los comensales, los efectos y los detalles del fondo son **sprites low-poly 2.5D renderizados en 3D** (153 sprites WebP en `assets/`, con las estaciones, la pared y las mesas de cada local). Los produce una fábrica reproducible, [`tools/fabrica-sprites/`](../../tools/fabrica-sprites/README.md):
- con Blender sin ventana: modelos CC0 de Kenney y modelos propios hechos por código;
- con Pillow: sombras, revisión y hojas de contacto.

[`ASSETS.md`](ASSETS.md) es el inventario: qué hay, dónde se usa, licencias y lo que falta. Se siguen dibujando por código la interfaz, los suelos y las caras de los comensales (con sus gestos).

- **El dibujo por código sigue ahí.** Si falta una imagen, o con `?sprites=0`, todo se dibuja como antes. Las reglas, las zonas y la entrada no saben si hay sprites.
- **Las estaciones y los muebles** se renderizan con el mismo encuadre que su rectángulo de `config.js` (2×, con 36 px de margen), así los huecos caen en su sitio. Van en el fondo en caché. Las partes que se mueven (la sartén, la olla, la tapa de la papelera) son capas del mismo tamaño que se dibujan cada fotograma.
- **Los comensales** son capas en gris (cuerpo, brazo, mano, cabeza, peinado y gorra) que el juego tiñe con su ropa, piel y pelo, una vez por color (`TCSprites.tenida`). La cara se dibuja encima por código, así que conservan todos sus gestos.
- **Los efectos** (nubes de vapor y humo, llamas del fogón y del horno, corazones, destellos) son piezas sueltas que el juego anima como antes.
- **Rendimiento:** con sprites dibuja más deprisa que con el código. En 1920 × 1080, con Chromium sin gráfica:

  | Nivel | Antes (dibujo por código) | Con sprites |
  |---|---|---|
  | Completo | 0,83 ms | 0,75 ms |
  | Pizzería | 0,59 ms | 0,52 ms |
  | Desayuno | 0,63 ms | 0,51 ms |

  Todo a 60 fps, y también en **4K (3840 × 2160)** con gráfica (probado con una Intel UHD integrada; en el nivel más lleno la calidad adaptativa baja la resolución interna al 80 %). Sin gráfica, en 4K, el navegador se queda en unos 24 fps: lo lento es componer la página, no el juego.
- **Peso:** los sprites se guardan en **WebP** con calidad 90 (no se distingue del PNG y pesa unas 7 veces menos; la transparencia, sin pérdida): los 153 ocupan 1,8 MB (en PNG eran 13 MB). El juego los pide por su nombre `.png` y `sprites.js` carga el fichero que diga el manifest. Se probó también reducirlos a 256 colores (PNG8): pesan aún menos, pero salen bandas en las sombras y los degradados.
- **Los comensales del lado derecho** tienen sus propias capas mirando a la izquierda (`-izq`), renderizadas con el modelo reflejado: así la luz les viene del mismo lado que a los demás.
- **Limitaciones:**
  - no hay animación por fotogramas: las llamas, las nubes y los brazos se animan moviendo y escalando piezas fijas; las burbujas del agua, los cortes y el confeti siguen siendo dibujos;
  - los platos se ven desde un ángulo algo más bajo (55°) que las estaciones (70°), para que la comida se lea bien;
  - los extras encima de un plato se colocan en sitios fijos;
  - la despensa sale algo más clara abajo (por la luz);
  - para regenerar hace falta Blender 4.5 y el Food Kit de Kenney descargado (ver la fábrica).

## Efectos

Las partículas son del módulo común de efectos (`public/lib/efectos.js`, `MesaEfectos`), con las nubes, el destello y el corazón renderizados de Tiny Chefs como texturas (`escena.js`: `efecto`, `seguir`, `particula`). Lo que se ve:
- **Fuego de verdad:** en la boca del horno, detrás de sus llamas, lenguas de fuego que suben y ascuas que escapan; en la parrilla y en la brasa, llamitas que asoman alrededor de lo que se asa y ascuas que suben.
- **Llamaradas:** al dar la vuelta a algo en la parrilla o en la brasa, y cuando algo se quema (con una nube de humo oscuro).
- **Humo** de lo que se está quemando y **vapor** de la olla, la sartén y la freidora; en la freidora, además, **el aceite salta**.
- **Purpurina** en cada racha y al ganar (más con ★★★), con el confeti y los corazones de siempre; un destello en «¡Al punto!».

Con `?efectos=poco` salen menos partículas, y con `?efectos=nada` ninguna. Sin el módulo, quedan las partículas dibujadas de antes.

## Probar en la mesa

Lo que no se puede comprobar sin la mesa: si los tamaños se leen bien desde cada lado, si los tiempos y la paciencia son justos con niños de verdad y cómo se reparten la cocina. Para que la prueba dé datos:

1. **Borrar el diario** antes de empezar: `/games/tinychefs/diario.html` → «Borrar el diario» (dos toques).
2. **Jugar cada local** con 1, 2 y 3 o 4 jugadores (se elige en el selector de niveles), sin ayudar: el diario apunta cada partida que se termina.
3. **Mirar el diario** (`diario.html`): por nivel y jugadores, las estrellas y puntos medios, el % de platos servidos, la espera media y la peor, la propina (la paciencia que quedaba al servir), los comensales perdidos, lo quemado, lo tirado y los platos equivocados, con un consejo. «Descargar CSV» lo lleva a una hoja de cálculo.
4. **Ajustar** según lo que salga:
   - estrellas de un nivel: `estrellas` en `js/niveles.js` (luego `INFORME=1 node test/tinychefs.js` comprueba que los cocineros de prueba siguen sacando ★★★);
   - paciencia y llegadas: `paciencia` y `llegadas` del nivel;
   - tiempos de cada estación (cocer, quemarse, toques): `estaciones` en `js/config.js`;
   - si se queman mucho las cosas en una estación, su `quemar`; si se tiran o se equivocan mucho de plato, mirar si los dibujos de los pedidos se reconocen.
5. **Observar** (esto no lo apunta el diario): si alguien no llega a la despensa o al comedor desde su lado, si el modo de dos lados basta, si se pisan las manos en alguna estación (entonces, la cocina ampliada o más huecos con `huecos` en el nivel), los fps (la calidad adaptativa se nota si se ve algo borroso) y el volumen.

## Hoja de ruta

Hecho: **V2.1** (sprites low-poly con la fábrica), los cuatro **locales** con sus estaciones, recetas y niveles, **V2.2** (lo que no necesita la mesa: WebP, 4K, música por local, la luz de los comensales y el diario) y **V2.3** (una forma de cocina por local).

**V2.2, lo que falta (en la mesa de verdad):**
- Probarlo en la pantalla de 24" con 1 a 4 jugadores siguiendo [Probar en la mesa](#probar-en-la-mesa), y ajustar estrellas, paciencia, llegadas y tiempos de cada estación con lo que diga el diario.
- Comprobar las formas de cocina de la V2.3 desde cada lado de la mesa: si la parrilla larga o la brasa del centro se alcanzan bien, y si conviene más huecos (`huecos` del local o del nivel).

**V2.4, más contenido:**
- Locales nuevos con la misma receta (estaciones en casillas, una forma de cocina, un tema y tres niveles): una **cafetería** (cafetera, horno de bollería, zumos) o un **bar de sushi** (esterilla para enrollar, arrocera, tabla de pescado).
- Retos: un día de mucha gente, recetas sorpresa, un menú del día que hay que completar.
- Voces de los comensales y un ambiente de fondo por local (la freidora, el murmullo del comedor, la leña).
- Llamas y vapor animados por fotogramas (ahora son piezas fijas animadas).
- Si hace falta, sprites de la interfaz y de los suelos con la misma fábrica (`ASSETS.md`, «Pendientes»).
- Extras sobre el plato colocados según lo que lleve (ahora van en sitios fijos).

**V3.0, fase 2 (utensilios físicos):**
- Fabricar los utensilios físicos (cuchillo, batidor, espátula, cuchara, molinillo, esponja), completar su `MAPA` en `js/utensilios-mesa.js` y calibrarlos con el detector en la mesa. La entrada ya está preparada: van por las mismas operaciones semánticas que los dedos.

