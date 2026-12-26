"""Bundle the CJK glyphs the app actually uses for CanvasKit offline fallback."""
import json
import re
import shutil
import subprocess
from pathlib import Path
from tempfile import TemporaryDirectory

root = Path(__file__).resolve().parents[1]
assets = root/'assets'
font = 'fonts/CalculatorCJK.otf'
text = set()
for p in [*assets.rglob('*.json'), *(root/'update').glob('*.js')]:
    text.update(p.read_text(encoding='utf-8'))
text.update(chr(int(c,16)) for c in re.findall(r'\\u([a-fA-F0-9]{4})', (root/'main.dart.js').read_text(encoding='utf-8')))
with TemporaryDirectory() as tmp:
    src = Path(tmp)/'glyphs'
    src.write_text(''.join(sorted(c for c in text if ord(c)>127 and not 0xd800<=ord(c)<=0xdfff)),encoding='utf-8')
    subprocess.run(['pyftsubset','/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc',
                    '--font-number=2','--text-file='+str(src),'--output-file='+str(assets/font),
                    '--layout-features=','--no-hinting'],check=True)
shutil.copyfile('/usr/share/doc/fonts-noto-cjk/copyright',assets/'fonts/Noto-LICENSE.txt')
manifest = assets/'FontManifest.json'
rows = [r for r in json.loads(manifest.read_text(encoding='utf-8')) if r['family']!='CalculatorCJK']
rows.append({'family':'CalculatorCJK','fonts':[{'asset':font}]})
manifest.write_text(json.dumps(rows,separators=(',',':')),encoding='utf-8')
