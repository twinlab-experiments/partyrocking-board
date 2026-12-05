// Circle & Snap: los datos del arte ilustrado (GENERADO por tools/fabrica-sprites/juegos/circleandsnap/
// importar.py desde su receta.json: no lo edites a mano). Para cada sprite: su caja alrededor del
// apoyo (px del mundo), su escala (px del sprite por px del mundo), lo que mide lo visible y de
// qué máster sale. Lo usan pintor.js (para dibujarlos), escenarios.js (la silueta de cada objeto
// en el perfil ilustrado) y las pruebas.
(function (raiz, fabrica) {
  if (typeof module === "object" && module.exports) module.exports = fabrica();
  else raiz.CSIlustrado = fabrica();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  const SPRITES = {
 "fondos/farm": {
  "desplazamiento": [
   0,
   0
  ],
  "escala_master": 1.148325,
  "origen": "farm/farm_background.png",
  "tam": [
   1920,
   1080
  ],
  "tipo": "fondo"
 },
 "fondos/kitchen": {
  "desplazamiento": [
   0,
   0
  ],
  "escala_master": 1.148325,
  "origen": "kitchen/kitchen_background.png",
  "tam": [
   1920,
   1080
  ],
  "tipo": "fondo"
 },
 "fondos/safari": {
  "desplazamiento": [
   0,
   0
  ],
  "escala_master": 1.148325,
  "origen": "safari/safari_background.png",
  "tam": [
   1920,
   1080
  ],
  "tipo": "fondo"
 },
 "ilustrado/fx/alineacion": {
  "ancla": "centro",
  "caja": [
   -83,
   -86,
   83,
   86
  ],
  "celda": [
   2,
   0
  ],
  "escala": 2,
  "origen": "ui/photo_fx_sheet.png",
  "tam": [
   332,
   344
  ],
  "tipo": "sprite",
  "visible": [
   153.8,
   160.0
  ]
 },
 "ilustrado/fx/brillos": {
  "ancla": "centro",
  "caja": [
   -86,
   -80,
   86,
   80
  ],
  "celda": [
   2,
   1
  ],
  "escala": 2,
  "origen": "ui/photo_fx_sheet.png",
  "tam": [
   344,
   320
  ],
  "tipo": "sprite",
  "visible": [
   160.0,
   147.2
  ]
 },
 "ilustrado/fx/confeti": {
  "ancla": "centro",
  "caja": [
   -78,
   -86,
   78,
   86
  ],
  "celda": [
   0,
   1
  ],
  "escala": 2,
  "origen": "ui/photo_fx_sheet.png",
  "tam": [
   312,
   344
  ],
  "tipo": "sprite",
  "visible": [
   143.1,
   160.0
  ]
 },
 "ilustrado/fx/destello": {
  "ancla": "centro",
  "caja": [
   -86,
   -86,
   86,
   86
  ],
  "celda": [
   1,
   0
  ],
  "escala": 2,
  "origen": "ui/photo_fx_sheet.png",
  "tam": [
   344,
   344
  ],
  "tipo": "sprite",
  "visible": [
   160.0,
   159.5
  ]
 },
 "ilustrado/fx/enfoque": {
  "ancla": "centro",
  "caja": [
   -86,
   -84,
   86,
   84
  ],
  "celda": [
   0,
   0
  ],
  "escala": 2,
  "origen": "ui/photo_fx_sheet.png",
  "tam": [
   344,
   336
  ],
  "tipo": "sprite",
  "visible": [
   160.0,
   155.4
  ]
 },
 "ilustrado/fx/trazo": {
  "ancla": "centro",
  "caja": [
   -86,
   -50,
   86,
   50
  ],
  "celda": [
   1,
   1
  ],
  "escala": 2,
  "origen": "ui/photo_fx_sheet.png",
  "tam": [
   344,
   200
  ],
  "tipo": "sprite",
  "visible": [
   160.0,
   87.5
  ]
 },
 "ilustrado/guias/liebre-celebrar": {
  "ancla": "base",
  "caja": [
   -98,
   -317,
   98,
   6
  ],
  "celda": [
   1,
   1
  ],
  "escala": 2,
  "origen": "guias/original_guides_sheet.png",
  "tam": [
   392,
   646
  ],
  "tipo": "sprite",
  "visible": [
   182.1,
   310.8
  ]
 },
 "ilustrado/guias/liebre-reposo": {
  "ancla": "base",
  "caja": [
   -86,
   -346,
   86,
   6
  ],
  "celda": [
   0,
   1
  ],
  "escala": 2,
  "origen": "guias/original_guides_sheet.png",
  "tam": [
   344,
   704
  ],
  "tipo": "sprite",
  "visible": [
   158.4,
   340.0
  ]
 },
 "ilustrado/guias/zorro-celebrar": {
  "ancla": "base",
  "caja": [
   -124,
   -313,
   124,
   6
  ],
  "celda": [
   1,
   0
  ],
  "escala": 2,
  "origen": "guias/original_guides_sheet.png",
  "tam": [
   496,
   638
  ],
  "tipo": "sprite",
  "visible": [
   235.4,
   306.6
  ]
 },
 "ilustrado/guias/zorro-reposo": {
  "ancla": "base",
  "caja": [
   -103,
   -336,
   103,
   6
  ],
  "celda": [
   0,
   0
  ],
  "escala": 2,
  "origen": "guias/original_guides_sheet.png",
  "tam": [
   412,
   684
  ],
  "tipo": "sprite",
  "visible": [
   193.7,
   330.0
  ]
 },
 "ilustrado/objetos/apple": {
  "ancla": "base",
  "caja": [
   -63,
   -141,
   63,
   6
  ],
  "celda": [
   0,
   0
  ],
  "escala": 2,
  "origen": "kitchen/kitchen_food_sheet_v2.png",
  "tam": [
   252,
   294
  ],
  "tipo": "sprite",
  "visible": [
   112.4,
   135.0
  ]
 },
 "ilustrado/objetos/banana": {
  "ancla": "base",
  "caja": [
   -101,
   -112,
   101,
   6
  ],
  "celda": [
   1,
   0
  ],
  "escala": 2,
  "origen": "kitchen/kitchen_food_sheet_v2.png",
  "tam": [
   404,
   236
  ],
  "tipo": "sprite",
  "visible": [
   190.0,
   105.7
  ]
 },
 "ilustrado/objetos/bread": {
  "ancla": "base",
  "caja": [
   -111,
   -184,
   111,
   6
  ],
  "celda": [
   0,
   1
  ],
  "escala": 2,
  "origen": "kitchen/kitchen_food_sheet_v2.png",
  "tam": [
   444,
   380
  ],
  "tipo": "sprite",
  "visible": [
   210.0,
   177.8
  ]
 },
 "ilustrado/objetos/butterfly": {
  "ancla": "base",
  "caja": [
   -62,
   -111,
   62,
   6
  ],
  "celda": [
   1,
   0
  ],
  "escala": 2,
  "origen": "safari/safari_animals_b_sheet.png",
  "tam": [
   248,
   234
  ],
  "tipo": "sprite",
  "visible": [
   110.5,
   105.0
  ]
 },
 "ilustrado/objetos/butterfly-pose": {
  "ancla": "base",
  "caja": [
   -42,
   -97,
   42,
   6
  ],
  "celda": [
   1,
   0
  ],
  "escala": 2,
  "origen": "safari/safari_poses_b_sheet.png",
  "tam": [
   168,
   206
  ],
  "tipo": "sprite",
  "visible": [
   71.4,
   90.2
  ]
 },
 "ilustrado/objetos/carrot": {
  "ancla": "base",
  "caja": [
   -111,
   -99,
   111,
   6
  ],
  "celda": [
   2,
   0
  ],
  "escala": 2,
  "origen": "kitchen/kitchen_objects_sheet.png",
  "tam": [
   444,
   210
  ],
  "tipo": "sprite",
  "visible": [
   210.0,
   92.2
  ]
 },
 "ilustrado/objetos/cat": {
  "ancla": "base",
  "caja": [
   -69,
   -136,
   69,
   6
  ],
  "celda": [
   0,
   1
  ],
  "escala": 2,
  "origen": "farm/farm_animals_b_sheet.png",
  "tam": [
   276,
   284
  ],
  "tipo": "sprite",
  "visible": [
   125.1,
   130.0
  ]
 },
 "ilustrado/objetos/cat-pose": {
  "ancla": "base",
  "caja": [
   -100,
   -128,
   38,
   6
  ],
  "celda": [
   0,
   1
  ],
  "escala": 2,
  "origen": "farm/farm_poses_b_sheet.png",
  "tam": [
   276,
   268
  ],
  "tipo": "sprite",
  "visible": [
   125.1,
   121.6
  ]
 },
 "ilustrado/objetos/cheese": {
  "ancla": "base",
  "caja": [
   -94,
   -178,
   94,
   6
  ],
  "celda": [
   1,
   1
  ],
  "escala": 2,
  "origen": "kitchen/kitchen_food_sheet_v2.png",
  "tam": [
   376,
   368
  ],
  "tipo": "sprite",
  "visible": [
   175.0,
   171.3
  ]
 },
 "ilustrado/objetos/chicken": {
  "ancla": "base",
  "caja": [
   -58,
   -136,
   58,
   6
  ],
  "celda": [
   0,
   0
  ],
  "escala": 2,
  "origen": "farm/farm_animals_b_sheet.png",
  "tam": [
   232,
   284
  ],
  "tipo": "sprite",
  "visible": [
   103.0,
   130.0
  ]
 },
 "ilustrado/objetos/chicken-pose": {
  "ancla": "base",
  "caja": [
   -53,
   -115,
   76,
   6
  ],
  "celda": [
   0,
   0
  ],
  "escala": 2,
  "origen": "farm/farm_poses_b_sheet.png",
  "tam": [
   258,
   242
  ],
  "tipo": "sprite",
  "visible": [
   115.8,
   108.3
  ]
 },
 "ilustrado/objetos/cow": {
  "ancla": "base",
  "caja": [
   -133,
   -246,
   133,
   6
  ],
  "celda": [
   0,
   0
  ],
  "escala": 2,
  "origen": "farm/farm_animals_a_sheet.png",
  "tam": [
   532,
   504
  ],
  "tipo": "sprite",
  "visible": [
   252.2,
   240.0
  ]
 },
 "ilustrado/objetos/cow-pose": {
  "ancla": "base",
  "caja": [
   -162,
   -171,
   110,
   6
  ],
  "celda": [
   0,
   0
  ],
  "escala": 2,
  "origen": "farm/farm_poses_a_sheet.png",
  "tam": [
   544,
   354
  ],
  "tipo": "sprite",
  "visible": [
   259.5,
   164.4
  ]
 },
 "ilustrado/objetos/cup": {
  "ancla": "base",
  "caja": [
   -74,
   -118,
   74,
   6
  ],
  "celda": [
   1,
   0
  ],
  "escala": 2,
  "origen": "kitchen/kitchen_objects_sheet.png",
  "tam": [
   296,
   248
  ],
  "tipo": "sprite",
  "visible": [
   135.2,
   112.0
  ]
 },
 "ilustrado/objetos/dog": {
  "ancla": "base",
  "caja": [
   -87,
   -156,
   87,
   6
  ],
  "celda": [
   1,
   1
  ],
  "escala": 2,
  "origen": "farm/farm_animals_b_sheet.png",
  "tam": [
   348,
   324
  ],
  "tipo": "sprite",
  "visible": [
   160.3,
   150.0
  ]
 },
 "ilustrado/objetos/dog-pose": {
  "ancla": "base",
  "caja": [
   -82,
   -155,
   67,
   6
  ],
  "celda": [
   1,
   1
  ],
  "escala": 2,
  "origen": "farm/farm_poses_b_sheet.png",
  "tam": [
   298,
   322
  ],
  "tipo": "sprite",
  "visible": [
   136.3,
   148.3
  ]
 },
 "ilustrado/objetos/duck": {
  "ancla": "base",
  "caja": [
   -56,
   -126,
   56,
   6
  ],
  "celda": [
   1,
   0
  ],
  "escala": 2,
  "origen": "farm/farm_animals_b_sheet.png",
  "tam": [
   224,
   264
  ],
  "tipo": "sprite",
  "visible": [
   98.0,
   120.0
  ]
 },
 "ilustrado/objetos/duck-pose": {
  "ancla": "base",
  "caja": [
   -56,
   -127,
   55,
   6
  ],
  "celda": [
   1,
   0
  ],
  "escala": 2,
  "origen": "farm/farm_poses_b_sheet.png",
  "tam": [
   222,
   266
  ],
  "tipo": "sprite",
  "visible": [
   97.6,
   120.7
  ]
 },
 "ilustrado/objetos/egg": {
  "ancla": "base",
  "caja": [
   -47,
   -112,
   47,
   6
  ],
  "celda": [
   2,
   1
  ],
  "escala": 2,
  "origen": "kitchen/kitchen_food_sheet_v2.png",
  "tam": [
   188,
   236
  ],
  "tipo": "sprite",
  "visible": [
   80.7,
   105.0
  ]
 },
 "ilustrado/objetos/elephant": {
  "ancla": "base",
  "caja": [
   -196,
   -306,
   196,
   6
  ],
  "celda": [
   1,
   0
  ],
  "escala": 2,
  "origen": "safari/safari_animals_a_sheet.png",
  "tam": [
   784,
   624
  ],
  "tipo": "sprite",
  "visible": [
   379.7,
   300.0
  ]
 },
 "ilustrado/objetos/elephant-pose": {
  "ancla": "base",
  "caja": [
   -201,
   -309,
   221,
   6
  ],
  "celda": [
   1,
   0
  ],
  "escala": 2,
  "origen": "safari/safari_poses_a_sheet.png",
  "tam": [
   844,
   630
  ],
  "tipo": "sprite",
  "visible": [
   408.1,
   302.1
  ]
 },
 "ilustrado/objetos/frog": {
  "ancla": "base",
  "caja": [
   -52,
   -94,
   52,
   6
  ],
  "celda": [
   1,
   1
  ],
  "escala": 2,
  "origen": "safari/safari_animals_b_sheet.png",
  "tam": [
   208,
   200
  ],
  "tipo": "sprite",
  "visible": [
   91.8,
   88.0
  ]
 },
 "ilustrado/objetos/frog-pose": {
  "ancla": "base",
  "caja": [
   -25,
   -85,
   74,
   6
  ],
  "celda": [
   1,
   1
  ],
  "escala": 2,
  "origen": "safari/safari_poses_b_sheet.png",
  "tam": [
   198,
   182
  ],
  "tipo": "sprite",
  "visible": [
   86.6,
   78.5
  ]
 },
 "ilustrado/objetos/giraffe": {
  "ancla": "base",
  "caja": [
   -159,
   -426,
   159,
   6
  ],
  "celda": [
   0,
   1
  ],
  "escala": 2,
  "origen": "safari/safari_animals_a_sheet.png",
  "tam": [
   636,
   864
  ],
  "tipo": "sprite",
  "visible": [
   304.6,
   420.0
  ]
 },
 "ilustrado/objetos/giraffe-pose": {
  "ancla": "base",
  "caja": [
   -162,
   -428,
   225,
   6
  ],
  "celda": [
   0,
   1
  ],
  "escala": 2,
  "origen": "safari/safari_poses_a_sheet.png",
  "tam": [
   774,
   868
  ],
  "tipo": "sprite",
  "visible": [
   374.2,
   421.7
  ]
 },
 "ilustrado/objetos/horse": {
  "ancla": "base",
  "caja": [
   -150,
   -291,
   150,
   6
  ],
  "celda": [
   1,
   1
  ],
  "escala": 2,
  "origen": "farm/farm_animals_a_sheet.png",
  "tam": [
   600,
   594
  ],
  "tipo": "sprite",
  "visible": [
   286.5,
   285.0
  ]
 },
 "ilustrado/objetos/horse-pose": {
  "ancla": "base",
  "caja": [
   -130,
   -285,
   171,
   6
  ],
  "celda": [
   1,
   1
  ],
  "escala": 2,
  "origen": "farm/farm_poses_a_sheet.png",
  "tam": [
   602,
   582
  ],
  "tipo": "sprite",
  "visible": [
   288.0,
   278.6
  ]
 },
 "ilustrado/objetos/lion": {
  "ancla": "base",
  "caja": [
   -129,
   -221,
   129,
   6
  ],
  "celda": [
   0,
   0
  ],
  "escala": 2,
  "origen": "safari/safari_animals_a_sheet.png",
  "tam": [
   516,
   454
  ],
  "tipo": "sprite",
  "visible": [
   245.1,
   215.0
  ]
 },
 "ilustrado/objetos/lion-pose": {
  "ancla": "base",
  "caja": [
   -111,
   -222,
   148,
   6
  ],
  "celda": [
   0,
   0
  ],
  "escala": 2,
  "origen": "safari/safari_poses_a_sheet.png",
  "tam": [
   518,
   456
  ],
  "tipo": "sprite",
  "visible": [
   246.6,
   216.0
  ]
 },
 "ilustrado/objetos/milk": {
  "ancla": "base",
  "caja": [
   -79,
   -196,
   79,
   6
  ],
  "celda": [
   2,
   0
  ],
  "escala": 2,
  "origen": "kitchen/kitchen_food_sheet_v2.png",
  "tam": [
   316,
   404
  ],
  "tipo": "sprite",
  "visible": [
   144.5,
   190.0
  ]
 },
 "ilustrado/objetos/monkey": {
  "ancla": "base",
  "caja": [
   -97,
   -196,
   97,
   6
  ],
  "celda": [
   0,
   0
  ],
  "escala": 2,
  "origen": "safari/safari_animals_b_sheet.png",
  "tam": [
   388,
   404
  ],
  "tipo": "sprite",
  "visible": [
   180.9,
   190.0
  ]
 },
 "ilustrado/objetos/monkey-pose": {
  "ancla": "base",
  "caja": [
   -99,
   -189,
   106,
   6
  ],
  "celda": [
   0,
   0
  ],
  "escala": 2,
  "origen": "safari/safari_poses_b_sheet.png",
  "tam": [
   410,
   390
  ],
  "tipo": "sprite",
  "visible": [
   191.6,
   182.5
  ]
 },
 "ilustrado/objetos/parrot": {
  "ancla": "base",
  "caja": [
   -81,
   -156,
   81,
   6
  ],
  "celda": [
   0,
   1
  ],
  "escala": 2,
  "origen": "safari/safari_animals_b_sheet.png",
  "tam": [
   324,
   324
  ],
  "tipo": "sprite",
  "visible": [
   150.0,
   150.0
  ]
 },
 "ilustrado/objetos/parrot-pose": {
  "ancla": "base",
  "caja": [
   -80,
   -157,
   90,
   6
  ],
  "celda": [
   0,
   1
  ],
  "escala": 2,
  "origen": "safari/safari_poses_b_sheet.png",
  "tam": [
   340,
   326
  ],
  "tipo": "sprite",
  "visible": [
   156.8,
   150.8
  ]
 },
 "ilustrado/objetos/pig": {
  "ancla": "base",
  "caja": [
   -97,
   -166,
   97,
   6
  ],
  "celda": [
   1,
   0
  ],
  "escala": 2,
  "origen": "farm/farm_animals_a_sheet.png",
  "tam": [
   388,
   344
  ],
  "tipo": "sprite",
  "visible": [
   181.2,
   160.0
  ]
 },
 "ilustrado/objetos/pig-pose": {
  "ancla": "base",
  "caja": [
   -119,
   -119,
   76,
   6
  ],
  "celda": [
   1,
   0
  ],
  "escala": 2,
  "origen": "farm/farm_poses_a_sheet.png",
  "tam": [
   390,
   250
  ],
  "tipo": "sprite",
  "visible": [
   181.2,
   112.7
  ]
 },
 "ilustrado/objetos/sheep": {
  "ancla": "base",
  "caja": [
   -99,
   -186,
   99,
   6
  ],
  "celda": [
   0,
   1
  ],
  "escala": 2,
  "origen": "farm/farm_animals_a_sheet.png",
  "tam": [
   396,
   384
  ],
  "tipo": "sprite",
  "visible": [
   184.7,
   180.0
  ]
 },
 "ilustrado/objetos/sheep-pose": {
  "ancla": "base",
  "caja": [
   -84,
   -183,
   115,
   6
  ],
  "celda": [
   0,
   1
  ],
  "escala": 2,
  "origen": "farm/farm_poses_a_sheet.png",
  "tam": [
   398,
   378
  ],
  "tipo": "sprite",
  "visible": [
   186.7,
   176.3
  ]
 },
 "ilustrado/objetos/spoon": {
  "ancla": "base",
  "caja": [
   -117,
   -78,
   117,
   6
  ],
  "celda": [
   0,
   0
  ],
  "escala": 2,
  "origen": "kitchen/kitchen_objects_sheet.png",
  "tam": [
   468,
   168
  ],
  "tipo": "sprite",
  "visible": [
   220.0,
   71.8
  ]
 },
 "ilustrado/objetos/zebra": {
  "ancla": "base",
  "caja": [
   -114,
   -231,
   114,
   6
  ],
  "celda": [
   1,
   1
  ],
  "escala": 2,
  "origen": "safari/safari_animals_a_sheet.png",
  "tam": [
   456,
   474
  ],
  "tipo": "sprite",
  "visible": [
   215.3,
   225.0
  ]
 },
 "ilustrado/objetos/zebra-pose": {
  "ancla": "base",
  "caja": [
   -100,
   -232,
   130,
   6
  ],
  "celda": [
   1,
   1
  ],
  "escala": 2,
  "origen": "safari/safari_poses_a_sheet.png",
  "tam": [
   460,
   476
  ],
  "tipo": "sprite",
  "visible": [
   217.1,
   225.5
  ]
 },
 "ilustrado/props/farm-aspas": {
  "ancla": "centro",
  "caja": [
   -81,
   -79,
   81,
   79
  ],
  "celda": [
   0,
   0
  ],
  "escala": 2,
  "origen": "farm/farm_environment_sheet.png",
  "tam": [
   324,
   316
  ],
  "tipo": "sprite",
  "visible": [
   150.0,
   144.5
  ]
 },
 "ilustrado/props/farm-hierba": {
  "ancla": "base",
  "caja": [
   -44,
   -76,
   44,
   6
  ],
  "celda": [
   0,
   1
  ],
  "escala": 2,
  "origen": "farm/farm_environment_sheet.png",
  "tam": [
   176,
   164
  ],
  "tipo": "sprite",
  "visible": [
   75.9,
   70.0
  ]
 },
 "ilustrado/props/farm-nube": {
  "ancla": "centro",
  "caja": [
   -121,
   -61,
   121,
   61
  ],
  "celda": [
   1,
   1
  ],
  "escala": 2,
  "origen": "farm/farm_environment_sheet.png",
  "tam": [
   484,
   244
  ],
  "tipo": "sprite",
  "visible": [
   230.0,
   108.9
  ]
 },
 "ilustrado/props/farm-ondas": {
  "ancla": "centro",
  "caja": [
   -81,
   -16,
   81,
   16
  ],
  "celda": [
   1,
   0
  ],
  "escala": 2,
  "origen": "farm/farm_environment_sheet.png",
  "tam": [
   324,
   64
  ],
  "tipo": "sprite",
  "visible": [
   150.0,
   18.1
  ]
 },
 "ilustrado/props/kitchen-hojas": {
  "ancla": "arriba",
  "caja": [
   -41,
   -6,
   41,
   156
  ],
  "celda": [
   0,
   1
  ],
  "escala": 2,
  "origen": "kitchen/kitchen_ambient_elements_v2.png",
  "tam": [
   164,
   324
  ],
  "tipo": "sprite",
  "visible": [
   69.5,
   150.0
  ]
 },
 "ilustrado/props/kitchen-nevera-abierta": {
  "alto": 276,
  "ancho": 248,
  "origen": "kitchen/kitchen_fridge_plate.png",
  "rect": [
   80,
   114,
   296,
   354
  ],
  "tam": [
   248,
   276
  ],
  "tipo": "capa",
  "x": 91.87,
  "y": 130.62
 },
 "ilustrado/props/kitchen-olla": {
  "ancla": "base",
  "caja": [
   -81,
   -115,
   81,
   6
  ],
  "celda": [
   0,
   0
  ],
  "escala": 2,
  "origen": "kitchen/kitchen_ambient_elements_v2.png",
  "tam": [
   324,
   242
  ],
  "tipo": "sprite",
  "visible": [
   150.0,
   109.0
  ]
 },
 "ilustrado/props/kitchen-vapor": {
  "ancla": "base",
  "caja": [
   -66,
   -136,
   66,
   6
  ],
  "celda": [
   1,
   0
  ],
  "escala": 2,
  "origen": "kitchen/kitchen_ambient_elements_v2.png",
  "tam": [
   264,
   284
  ],
  "tipo": "sprite",
  "visible": [
   118.1,
   130.0
  ]
 },
 "ilustrado/props/safari-hojas": {
  "ancla": "centro",
  "caja": [
   -101,
   -64,
   101,
   64
  ],
  "celda": [
   1,
   1
  ],
  "escala": 2,
  "origen": "safari/safari_environment_sheet.png",
  "tam": [
   404,
   256
  ],
  "tipo": "sprite",
  "visible": [
   190.0,
   114.7
  ]
 },
 "ilustrado/props/safari-ondas": {
  "ancla": "centro",
  "caja": [
   -96,
   -38,
   96,
   38
  ],
  "celda": [
   0,
   1
  ],
  "escala": 2,
  "origen": "safari/safari_environment_sheet.png",
  "tam": [
   384,
   152
  ],
  "tipo": "sprite",
  "visible": [
   180.0,
   63.6
  ]
 },
 "ilustrado/ui/album-pagina": {
  "ancla": "centro",
  "caja": [
   -886,
   -389,
   886,
   389
  ],
  "escala": 1,
  "origen": "ui/album_page.png",
  "rect": [
   0,
   0,
   1774,
   887
  ],
  "tam": [
   1772,
   778
  ],
  "tipo": "sprite",
  "visible": [
   1760.0,
   764.8
  ]
 },
 "ilustrado/ui/album-tapa": {
  "ancla": "centro",
  "caja": [
   -266,
   -179,
   266,
   179
  ],
  "escala": 1,
  "origen": "ui/album_cover.png",
  "rect": [
   0,
   0,
   1536,
   1024
  ],
  "tam": [
   532,
   358
  ],
  "tipo": "sprite",
  "visible": [
   520.0,
   344.2
  ]
 },
 "ilustrado/ui/icono-album": {
  "ancla": "centro",
  "caja": [
   -53,
   -54,
   53,
   54
  ],
  "celda": [
   0,
   1
  ],
  "escala": 2,
  "origen": "ui/ui_icons_sheet.png",
  "tam": [
   212,
   216
  ],
  "tipo": "sprite",
  "visible": [
   93.5,
   96.0
  ]
 },
 "ilustrado/ui/icono-repetir": {
  "ancla": "centro",
  "caja": [
   -51,
   -54,
   51,
   54
  ],
  "celda": [
   0,
   0
  ],
  "escala": 2,
  "origen": "ui/ui_icons_sheet.png",
  "tam": [
   204,
   216
  ],
  "tipo": "sprite",
  "visible": [
   88.7,
   96.0
  ]
 },
 "ilustrado/ui/icono-volumen": {
  "ancla": "centro",
  "caja": [
   -54,
   -48,
   54,
   48
  ],
  "celda": [
   1,
   1
  ],
  "escala": 2,
  "origen": "ui/ui_icons_sheet.png",
  "tam": [
   216,
   192
  ],
  "tipo": "sprite",
  "visible": [
   96.0,
   83.5
  ]
 },
 "ilustrado/ui/marco-amarillo": {
  "ancla": "centro",
  "caja": [
   -171,
   -114,
   171,
   114
  ],
  "celda": [
   0,
   1
  ],
  "escala": 2,
  "nueve": [
   51,
   52,
   51,
   53
  ],
  "origen": "ui/album_frames_sheet.png",
  "tam": [
   684,
   456
  ],
  "tipo": "sprite",
  "visible": [
   330.0,
   214.5
  ]
 },
 "ilustrado/ui/marco-estrellas": {
  "ancla": "centro",
  "caja": [
   -171,
   -114,
   171,
   114
  ],
  "celda": [
   1,
   1
  ],
  "escala": 2,
  "nueve": [
   61,
   58,
   59,
   63
  ],
  "origen": "ui/album_frames_sheet.png",
  "tam": [
   684,
   456
  ],
  "tipo": "sprite",
  "visible": [
   330.0,
   216.0
  ]
 },
 "ilustrado/ui/marco-instantanea": {
  "ancla": "centro",
  "caja": [
   -171,
   -118,
   171,
   118
  ],
  "celda": [
   0,
   0
  ],
  "escala": 2,
  "nueve": [
   46,
   53,
   46,
   96
  ],
  "origen": "ui/album_frames_sheet.png",
  "tam": [
   684,
   472
  ],
  "tipo": "sprite",
  "visible": [
   330.0,
   223.4
  ]
 },
 "ilustrado/ui/marco-turquesa": {
  "ancla": "centro",
  "caja": [
   -171,
   -117,
   171,
   117
  ],
  "celda": [
   1,
   0
  ],
  "escala": 2,
  "nueve": [
   50,
   52,
   49,
   55
  ],
  "origen": "ui/album_frames_sheet.png",
  "tam": [
   684,
   468
  ],
  "tipo": "sprite",
  "visible": [
   330.0,
   221.6
  ]
 },
 "ilustrado/ui/pegatina-camara": {
  "ancla": "centro",
  "caja": [
   -66,
   -55,
   66,
   55
  ],
  "celda": [
   2,
   0
  ],
  "escala": 2,
  "origen": "ui/reward_stickers_sheet.png",
  "tam": [
   264,
   220
  ],
  "tipo": "sprite",
  "visible": [
   120.0,
   96.4
  ]
 },
 "ilustrado/ui/pegatina-cocina": {
  "ancla": "centro",
  "caja": [
   -66,
   -59,
   66,
   59
  ],
  "celda": [
   2,
   1
  ],
  "escala": 2,
  "origen": "ui/reward_stickers_sheet.png",
  "tam": [
   264,
   236
  ],
  "tipo": "sprite",
  "visible": [
   120.0,
   105.0
  ]
 },
 "ilustrado/ui/pegatina-estrella": {
  "ancla": "centro",
  "caja": [
   -66,
   -63,
   66,
   63
  ],
  "celda": [
   0,
   0
  ],
  "escala": 2,
  "origen": "ui/reward_stickers_sheet.png",
  "tam": [
   264,
   252
  ],
  "tipo": "sprite",
  "visible": [
   120.0,
   112.8
  ]
 },
 "ilustrado/ui/pegatina-granja": {
  "ancla": "centro",
  "caja": [
   -55,
   -66,
   55,
   66
  ],
  "celda": [
   0,
   1
  ],
  "escala": 2,
  "origen": "ui/reward_stickers_sheet.png",
  "tam": [
   220,
   264
  ],
  "tipo": "sprite",
  "visible": [
   98.0,
   120.0
  ]
 },
 "ilustrado/ui/pegatina-medalla": {
  "ancla": "centro",
  "caja": [
   -46,
   -66,
   46,
   66
  ],
  "celda": [
   1,
   0
  ],
  "escala": 2,
  "origen": "ui/reward_stickers_sheet.png",
  "tam": [
   184,
   264
  ],
  "tipo": "sprite",
  "visible": [
   79.8,
   120.0
  ]
 },
 "ilustrado/ui/pegatina-safari": {
  "ancla": "centro",
  "caja": [
   -66,
   -63,
   66,
   63
  ],
  "celda": [
   1,
   1
  ],
  "escala": 2,
  "origen": "ui/reward_stickers_sheet.png",
  "tam": [
   264,
   252
  ],
  "tipo": "sprite",
  "visible": [
   120.0,
   113.8
  ]
 },
 "pantallas/mapa": {
  "desplazamiento": [
   0,
   0
  ],
  "escala_master": 1.148325,
  "origen": "ui/ui_adventure_map.png",
  "tam": [
   1920,
   1080
  ],
  "tipo": "fondo"
 },
 "pantallas/portada": {
  "desplazamiento": [
   0,
   0
  ],
  "escala_master": 1.148325,
  "origen": "ui/ui_title_background.png",
  "tam": [
   1920,
   1080
  ],
  "tipo": "fondo"
 }
};
  return { version: 3, SPRITES, dato: (id) => SPRITES[id] || null };
});
