"""Refresh both Flutter asset maps and the offline cache after changes."""
import hashlib
import json
import re
import struct
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / 'assets'


def size(value):
    if value < 254:
        return bytes([value])
    return b'\xfe'+struct.pack('<H', value) if value <= 65535 else b'\xff'+struct.pack('<I', value)


def string(s):
    data = s.encode()
    return b'\x07'+size(len(data))+data


def encode(keys):
    # Flutter StandardMessageCodec map {path: [{asset: path}]}.
    return b'\x0d'+size(len(keys))+b''.join(
        string(k)+b'\x0c\x01\x0d\x01'+string('asset')+string(k) for k in keys)


def digest(file):
    return hashlib.md5(file.read_bytes()).hexdigest()


def main():
    manifest = ASSETS/'AssetManifest.json'
    keys = set(json.loads(manifest.read_text(encoding='utf-8')))
    # The published tree contains older, unreferenced copies of some files.
    # Add what is actually used by the three catalogues, leaving those copies
    # out of the Flutter and offline-cache manifests.
    for kind in ('character','weapon','artifact'):
        catalogue = json.loads((ASSETS/'assets'/(kind+'list.json')).read_text(encoding='utf-8'))
        for item in catalogue['data']:
            path = 'assets/'+kind+'/'+item['id']+'.json'
            row = json.loads((ASSETS/path).read_text(encoding='utf-8'))
            keys.add(path)
            records = [row,*row.get('talentdata',[]),*row.get('suit',{}).values()]
            for record in records:
                for field in ('imageurl','imagelargeurl'):
                    if record.get(field) and (ASSETS/record[field]).is_file():
                        keys.add(record[field])
    keys = sorted(k for k in keys if (ASSETS/k).is_file())
    manifest.write_text(json.dumps({k:[k] for k in keys},ensure_ascii=False,separators=(',',':')),encoding='utf-8')
    (ASSETS/'AssetManifest.bin').write_bytes(encode(keys))

    sw = ROOT/'flutter_service_worker.js'
    source = sw.read_text(encoding='utf-8')
    resource = re.search(r'const RESOURCES = (\{.*?\});',source,re.S)
    core = re.search(r'const CORE = (\[.*?\]);',source,re.S)
    files = set(json.loads(resource[1]))
    files.update('assets/'+k for k in keys)
    files.update('assets/'+f['asset'] for family in json.loads((ASSETS/'FontManifest.json').read_text(encoding='utf-8'))
                 for f in family['fonts'])
    files.update(x.relative_to(ROOT).as_posix() for x in (ROOT/'update').glob('*.js'))
    files = sorted(k for k in files if k=='/' or (ROOT/k).is_file())
    html = ROOT/'index.html'
    version = hashlib.sha256(''.join(digest(ROOT/f) for f in files if f not in ('/','index.html')).encode()).hexdigest()[:12]
    html.write_text(re.sub(r'flutter_service_worker.js\?v=\w+', 'flutter_service_worker.js?v='+version,html.read_text(encoding='utf-8')),encoding='utf-8')
    hashes = {k:digest(html if k=='/' else ROOT/k) for k in files}
    data = json.dumps(hashes,ensure_ascii=False,separators=(',\n',': '))
    required = ['main.dart.js','index.html','assets/AssetManifest.json','assets/FontManifest.json']
    required += ['assets/AssetManifest.bin', 'assets/assets/characterlist.json',
                 'assets/assets/weaponlist.json', 'assets/assets/artifactlist.json']
    required += [x for x in files if x.startswith('update/') and x.endswith('.js')]
    sw.write_text(source.replace(resource[1],data,1).replace(core[1],json.dumps(required,separators=(',\n',':'))),encoding='utf-8')
    print(len(keys),'assets,',len(files),'cache entries')


if __name__=='__main__':
    main()
