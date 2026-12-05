# Circle & Snap — evaluación de recursos gráficos

Evaluación 2026-12-05. Los PDF se consultaron mediante navegador; no se descargaron localmente por falta de acceso de red del entorno. No se incluyen binarios externos en Git.

| Recurso | Resultado | Fuente |
|---|---|---|
| Jumping Jack | Verificado visualmente: 3 páginas, ambos personajes, cabeza y torso unidos, dos brazos, dos piernas, cola, marcas de pivotes. Sin codos, rodillas ni cara independiente. Prioridad alta. | https://www.bluey.tv/wp-content/uploads/2019/06/Bluey-Jumping-Jack-Accessible.pdf |
| Where's Bingo | Verificado visualmente: 2 páginas, 8 poses, una de medio cuerpo. Útil para intercambio de poses, no animación continua. Prioridad alta. | https://www.bluey.tv/wp-content/uploads/2024/12/Bluey_Minisodes_WheresBingo_Activity_A4.pdf |
| Paper Tube Toys | PDF de 3 páginas, plantillas para ambos personajes, cejas y orejas separadas, pensado para manualidades con papel de colores. Prioridad baja. | https://www.bluey.tv/wp-content/uploads/2020/04/Bluey-and-Bingo-Paper-Tube-Craft.pdf |
| Puppet Show | PDF oficial de 5 páginas localizado, composición visual pendiente de inspección. | https://www.bluey.tv/wp-content/uploads/2021/04/PuppetPlay-Puppets.pdf |
| FreeSVGDownload | Página inaccesible en la prueba; capas y archivos no verificados. | https://www.freesvgdownload.com/bluey-free-svg-files/ |
| Comic Studio | Página inaccesible en la prueba; poses no verificadas. | https://bluey2.comic.studio/ |

## Descarga local

Desde la raíz del repositorio, ejecutar en PowerShell. La carpeta se excluye localmente de Git; no añadir los PDF al bundle público.

```powershell
$dir = 'ejemplos/circleandsnap/recursos-graficos/local'
New-Item -ItemType Directory -Force $dir | Out-Null
Add-Content .git/info/exclude "`n/$dir/"
$files = @{
 'jumping-jack.pdf' = 'https://www.bluey.tv/wp-content/uploads/2019/06/Bluey-Jumping-Jack-Accessible.pdf'
 'wheres-bingo.pdf' = 'https://www.bluey.tv/wp-content/uploads/2024/12/Bluey_Minisodes_WheresBingo_Activity_A4.pdf'
 'paper-tube.pdf' = 'https://www.bluey.tv/wp-content/uploads/2020/04/Bluey-and-Bingo-Paper-Tube-Craft.pdf'
 'puppet-show.pdf' = 'https://www.bluey.tv/wp-content/uploads/2021/04/PuppetPlay-Puppets.pdf'
}
foreach ($name in $files.Keys) { Invoke-WebRequest -Uri $files[$name] -OutFile (Join-Path $dir $name) -ErrorAction Stop }
Get-ChildItem $dir
```

## Siguiente paso

Comprobar estructura vectorial de los PDF con herramientas locales. Priorizar rig simple de cinco articulaciones con componentes existentes y biblioteca de poses de Bingo. No hay rig profesional ni spritesheet continuo verificado. Las referencias maestras 01-bluey-oficial.png y 02-bingo-oficial.png no se encontraron en main por API (404); comprobar copia local.
