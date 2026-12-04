"""Descarga referencias para consulta privada. No publicar sin derechos."""
from pathlib import Path
import urllib.request, json

REFERENCIAS = {
    '01-bluey-oficial.png': 'https://www.bluey.tv/wp-content/uploads/2023/07/Bluey.png',
    '02-bingo-oficial.png': 'https://www.bluey.tv/wp-content/uploads/2023/07/B2.png',
    '03-guia-dibujo-bluey.png': 'https://www.bluey.tv/wp-content/uploads/2022/05/DRAW-THE-HEELERS-BLUEY-720x1024.png',
    '04-guia-dibujo-bingo.png': 'https://www.bluey.tv/wp-content/uploads/2022/05/DRAW-THE-HEELERS-BINGO-720x1024.png',
    '05-cocina-abc.jpg': 'https://cdn.iview.abc.net.au/thumbs/1056/ch/CH1903Q047S00_606566828fd0c_1920.jpg',
    '06-cocina-disney.jpg': 'https://lumiere-a.akamaihd.net/v1/images/bluey_s3_surprise_001_70846824.jpeg?region=0%2C0%2C2000%2C1125',
    '07-album-happy-snaps.jpg': 'https://clan.fastly.steamstatic.com/images/46055707/8c82b7b96cd161393209000fb0bee2b835ff2011.jpg',
}

def main():
    out = Path(__file__).resolve().parent / 'referencias-privadas'
    out.mkdir(exist_ok=True)
    results = []
    for name, url in REFERENCIAS.items():
        entry = {'archivo': name, 'url': url}
        try:
            request = urllib.request.Request(url, headers={'User-Agent':'Mozilla/5.0'})
            with urllib.request.urlopen(request, timeout=30) as resp:
                data = resp.read(25_000_001)
            if len(data) > 25_000_000: raise ValueError('Archivo demasiado grande')
            if name.endswith('.png') and not data.startswith(bytes.fromhex('89504e470d0a1a0a')): raise ValueError('No es PNG')
            if name.endswith('.jpg') and not data.startswith(bytes.fromhex('ffd8')): raise ValueError('No es JPEG')
            (out/name).write_bytes(data)
            entry.update(estado='ok', bytes=len(data))
        except Exception as exc:
            entry.update(estado='error', error=str(exc))
        results.append(entry)
        print(name, entry['estado'], entry.get('error', ''))
    (out/'fuentes.json').write_text(json.dumps(results, ensure_ascii=False, indent=2), encoding='utf-8')
    return 0 if all(x['estado']=='ok' for x in results) else 1

if __name__ == '__main__':
    raise SystemExit(main())
