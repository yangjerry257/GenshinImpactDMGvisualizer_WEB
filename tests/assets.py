"""Validate the app shell and the optional original-checkout compatibility check."""
import hashlib
import json
import re
import subprocess
import sys
from pathlib import Path

ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'tools'))
from manifest import encode

BASE='7bef2ca2f63e6b8cdd6aabc48f29c1069fb151cf'
ASSETS=ROOT/'assets'


def load(filename):
    return json.loads(filename.read_text(encoding='utf-8'))


def git(*args):
    return subprocess.check_output(['git',*args],cwd=ROOT)


def original(path):
    return json.loads(git('show',BASE+':assets/assets/'+path+'.json'))


def catalogue(data):
    return {row['id']:row for row in data['data']}


def check_base():
    """No previously missing pre-4.7 entry may be added or enabled."""
    for kind,added,eligible in [('character',47,{'10000095','10000097'}),
                                ('weapon',71,{'15426','15513'}),('artifact',14,set())]:
        previous=catalogue(original(kind+'list'))
        current=catalogue(load(ASSETS/'assets'/(kind+'list.json')))
        assert previous.keys()<=current.keys()
        assert len(current)-len(previous)==added
        assert {key for key,row in previous.items() if current[key]!=row}==eligible
        for key,row in previous.items():
            if key in eligible:
                assert current[key]['supported']
            elif kind=='character' and row.get('supported'):
                data=load(ASSETS/'assets'/kind/(key+'.json'))
                tail=data['leveldata'][-2:]
                assert [r['level'] for r in tail]==['95','100']
                data['leveldata']=data['leveldata'][:-2]
                assert original(kind+'/'+key)==data, key
    # Inspect all tracked files under the original data and image directories,
    # including items not displayed in the calculator.
    allowed={'assets/assets/'+kind+'list.json' for kind in ['character','weapon','artifact']}
    allowed.update('assets/assets/character/'+entry['id']+'.json'
                   for entry in load(ASSETS/'assets/characterlist.json')['data'] if entry.get('supported'))
    changed=set(git('diff','--name-only',BASE,'--','assets/assets/','assets/images/').decode().splitlines())
    assert not changed-allowed,sorted(changed-allowed)[:10]
    print('Original roster, images and existing levels preserved.')


def check_files():
    manifest=load(ASSETS/'AssetManifest.json')
    assert encode(list(manifest))==(ASSETS/'AssetManifest.bin').read_bytes()
    sw=(ROOT/'flutter_service_worker.js').read_text(encoding='utf-8')
    hashes=json.loads(re.search(r'const RESOURCES = (\{.*?\});',sw,re.S)[1])
    core=json.loads(re.search(r'const CORE = (\[.*?\]);',sw,re.S)[1])
    html=(ROOT/'index.html').read_text(encoding='utf-8')
    for script in re.findall(r'<script src="([^"]+)"',html):
        assert script in core and script in hashes,script
    assert set(core)<=hashes.keys()
    for key,items in manifest.items():
        assert items==[key] and 'assets/'+key in hashes, key
    for key,digest in hashes.items():
        path=ROOT/('index.html' if key=='/' else key)
        assert hashlib.md5(path.read_bytes()).hexdigest()==digest, 'Stale cache: '+key
    for folder in ('character','artifact','weapon'):
        for row in load(ASSETS/'assets'/(folder+'list.json'))['data']:
            assert 'assets/'+folder+'/'+row['id']+'.json' in manifest
    data=json.loads((ROOT/'update/values.js').read_text(encoding='utf-8').split('const GIValues = ')[1].strip()[:-1])
    for kind,entries in [('character',data['energy']),('weapon',data['weapons']),('artifact',data['sets'])]:
        for item in entries:
            record=load(ASSETS/'assets'/kind/(item+'.json'))
            for row in [record,*record.get('talentdata',[]),*record.get('suit',{}).values()]:
                for field in ('imageurl','imagelargeurl'):
                    if field in row:
                        key=row[field]
                        assert key in manifest,key
                        assert (ASSETS/key).read_bytes()[8:12]==b'WEBP',key
    print('Verified',len(manifest),'Flutter assets and',len(hashes),'cache entries.')


if __name__=='__main__':
    check_files()
    if '--base' in sys.argv:
        check_base()
