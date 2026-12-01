"""Build the hosted game or a self-contained offline edition using Python 3."""
import argparse
import base64
import json
from pathlib import Path
import shutil

root = Path(__file__).resolve().parent
src = root / 'src'
parser = argparse.ArgumentParser()
parser.add_argument('--offline', type=Path, help='Write a self-contained game at this path.')
options = parser.parse_args()
embedded = {}
if options.offline:
    target = options.offline
    for image in sorted((root / 'art').glob('*.webp')):
        data = base64.b64encode(image.read_bytes()).decode('ascii')
        embedded[image.stem] = 'data:image/webp;base64,' + data
else:
    target = root / 'dist' / 'index.html'
    target.parent.mkdir(exist_ok=True)
    shutil.copytree(root / 'art', target.parent / 'art', dirs_exist_ok=True)
styles = '\n'.join((src / name).read_text() for name in ['style.css', 'edition.css'])
scripts = ['const EMBEDDED_ART = ' + json.dumps(embedded, separators=(',', ':')) + ';']
scripts.extend(f.read_text() for f in sorted(src.glob('*.js')))
html = (src / 'shell.html').read_text().replace('/*__CSS__*/', styles).replace('/*__JS__*/', '\n'.join(scripts))
target.parent.mkdir(parents=True, exist_ok=True)
target.write_text(html, encoding='utf-8')
