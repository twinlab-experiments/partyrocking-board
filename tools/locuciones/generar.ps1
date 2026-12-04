# Locuciones: dice cada frase con una voz del sistema (Windows, SAPI, sin internet) y la guarda en
# WAV (22 050 Hz, mono, 16 bits). procesar.py les da después el tono de cada guía.
#   powershell -File tools/locuciones/generar.ps1 <frases.json> <carpeta>
# Prefiere una voz de inglés de Australia, luego de Reino Unido y luego cualquiera en inglés
# (femenina si la hay). Para una voz australiana: Configuración > Hora e idioma > Voz > Agregar
# voces > «English (Australia)» (las voces «Desktop» son las que ve System.Speech).
param([string]$frases, [string]$carpeta)
Add-Type -AssemblyName System.Speech
$s = New-Object System.Speech.Synthesis.SpeechSynthesizer
$voces = $s.GetInstalledVoices() | Where-Object { $_.Enabled } | ForEach-Object { $_.VoiceInfo }
$voz = $null
foreach ($c in @("en-AU", "en-GB", "en-NZ", "en-IE", "en-US")) {
  $de = $voces | Where-Object { $_.Culture.Name -eq $c }
  if ($de) { $voz = ($de | Where-Object { $_.Gender -eq "Female" } | Select-Object -First 1); if (-not $voz) { $voz = $de | Select-Object -First 1 }; break }
}
if (-not $voz) { Write-Error "No hay ninguna voz en inglés instalada"; exit 1 }
$s.SelectVoice($voz.Name)
Write-Output ("voz: " + $voz.Name + " (" + $voz.Culture.Name + ")")
$formato = New-Object System.Speech.AudioFormat.SpeechAudioFormatInfo(22050, [System.Speech.AudioFormat.AudioBitsPerSample]::Sixteen, [System.Speech.AudioFormat.AudioChannel]::Mono)
New-Item -ItemType Directory -Force $carpeta | Out-Null
$lista = Get-Content -Raw -Encoding UTF8 $frases | ConvertFrom-Json
foreach ($f in $lista) {
  # (más despacio: procesar.py sube el tono acelerando, y así queda a un ritmo claro)
  if ($f.quien -eq "bingo") { $s.Rate = -3 } else { $s.Rate = -2 }
  $s.SetOutputToWaveFile((Join-Path $carpeta ($f.id + ".wav")), $formato)
  $s.Speak($f.texto)
}
$s.SetOutputToNull()
$s.Dispose()
Write-Output ("" + $lista.Count + " frases")
