"""Import Yatta data for the roster missing from the Flutter calculator."""
import argparse
import json
import re
import subprocess
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / 'assets'
DATA = ASSETS / 'assets'
LANGS = ('en', 'chs', 'jp')
TYPES = dict(WEAPON_SWORD_ONE_HAND='sword', WEAPON_CLAYMORE='claymore',
             WEAPON_BOW='bow', WEAPON_POLE='pole', WEAPON_CATALYST='catalyst')
TRAVELERS = {'pyro': '1', 'cryo': '2'}
ELEMENT_NAMES = ['火', '冰']
BASE = {'critical': .05, 'critical_hurt': .5, 'charge_efficiency': 1}
LEVELS = ['1','10','20','20+','30','40','40+','50','50+','60','60+','70','70+','80','80+','90','95','100']
WEAPON_LEVELS = ['1'] + list(map(str, range(5, 91, 5)))


def save(path, obj):
    path.write_text(json.dumps(obj, ensure_ascii=False, indent=4), encoding='utf-8')


def fetch(path):
    dest = cache / path.replace('/', '-')
    if dest.is_file():
        return dest
    url = 'https://gi.yatta.moe/' + ('assets/UI/' if path.endswith('.png') else 'api/v2/') + path
    for suffix in ('', '?lang=' + path.split('/')[0]):
        result = subprocess.run(['curl', '-fsSL', '--retry', '2', '--max-time', '50',
                                 url + suffix, '-o', str(dest) + '.part'])
        if result.returncode == 0:
            Path(str(dest) + '.part').replace(dest)
            return dest
    raise RuntimeError(url)


def read(path):
    obj = json.loads(fetch(path).read_text(encoding='utf-8'))
    assert obj['response'] == 200, path
    return obj['data']


def clean(text):
    text = re.sub(r'\{LAYOUT_PC#([^}]*)\}', r'\1', text or '')
    text = re.sub(r'\{(?:/?LINK|LAYOUT_\w+|TIMEZONE|NON_BREAK_SPACE)[^}]*\}', '', text)
    return re.sub(r'<[^>]+>', '', text or '').replace(r'\n', ' ').replace('\n', ' ').strip().lstrip('#')


def names(rows):
    return dict(zip(('ENname','CNname','JAname'), (clean(r['name']) for r in rows)))


def desc(rows):
    return dict(zip(('DescriptionEN','DescriptionCN','DescriptionJP'), map(clean, rows)))


def picture(target, icon):
    images[target] = icon + '.png'
    return target


def convert(pair):
    target, src = pair
    dest = ASSETS / target
    dest.parent.mkdir(exist_ok=True)
    if dest.exists() and not args.rebuild_images:
        return
    with Image.open(fetch(src)) as img:
        img = img.convert('RGBA')
        img.thumbnail((2048,1024) if '-large.' in target else (256,256), Image.Resampling.LANCZOS)
        img.save(dest, quality=89, method=4)


def levels(d, is_char):
    curve = curves[is_char]
    ranks = d['upgrade']['promote']
    special = d['specialProp'].removeprefix('FIGHT_PROP_').lower()
    rows = []
    for label in LEVELS if is_char else WEAPON_LEVELS:
        lv = label.rstrip('+')
        # 95 and 100 extend the final ascension. Only the growth curve
        # continues, including the distinct ATK growth from level 91 on.
        stage = next(i for i, r in enumerate(ranks) if r['unlockMaxLevel'] >= min(90, int(lv)))
        adds = ranks[stage + int(label.endswith('+'))].get('addProps', {})
        row = {'level': label}
        for prop in d['upgrade']['prop']:
            key = prop['propType']
            value = prop['initValue'] * curve[lv]['curveInfos'][prop['type']] + adds.get(key, 0)
            row[key.removeprefix('FIGHT_PROP_').lower()] = round(value, 9)
        if is_char:
            row[special] = round(BASE.get(special, 0) + adds.get(d['specialProp'], 0), 9)
        rows.append(row)
    return rows


def character(info, rows):
    d = rows[1]
    cid = info['id']
    if '-' in cid:
        element = d['id'].split('-')[1]
        sign = ELEMENT_NAMES[list(TRAVELERS).index(element)]
        girl = cid.startswith('10000007')
        info.update(CNname=f"旅行者·{sign}（{'荧' if girl else '空'}）",
                    ENname=f"{'Lumine' if girl else 'Aether'} ({element.title()})",
                    JAname=f"旅人・{sign.replace('冰','氷')}（{'蛍' if girl else '空'}）")
    large = d['icon'].replace('AvatarIcon', 'Gacha_AvatarImg') if d['element'] else d['icon']
    info.update(imagelargeurl=picture(f'images/character/{cid}-large.webp', large),
                element=(d['element'] or 'Physical').lower(), weapon=TYPES[d['weaponType']],
                rarity=d['rank'], release=d['release'])
    talents = []
    # E.g. Mona's alternate sprint is a single-rank talent before her burst.
    for key, raw in sorted(d['talent'].items(), key=lambda pair: len(pair[1].get('promote') or {}) != 15):
        if not raw['name']:
            continue
        parts = [x['talent'][key] for x in rows]
        number = len(talents)
        t = dict(id=number, **names(parts), imageurl=picture(f'images/talent/{cid}-{number}.webp', raw['icon']),
                 **desc(x['description'] for x in parts))
        if number == 0:
            for k, prefix in zip(('ENname','CNname','JAname'), ('Normal Attack: ','普通攻击·','通常攻撃·')):
                t[k] = prefix + t[k]
        mult = []
        for lv, rank in (raw.get('promote') or {}).items():
            m = {'level': int(lv)}
            for k, part in zip(('DescriptionEN','DescriptionCN','DescriptionJP'), parts):
                m[k] = [clean(s) for s in part['promote'][lv]['description']]
            m['params'] = rank['params']
            mult.append(m)
        talents.append(dict(**t, maxlevel=len(mult), levelmultiplier=mult))
    if d['rank'] >= 5:
        energy[cid] = next(x.get('cost', 0) for x in d['talent'].values() if x['type'] == 1)
    const = []
    for key in (d.get('constellation') or {}):
        parts = [x['constellation'][key] for x in rows]
        const.append(dict(level=len(const)+1, **names(parts), **desc(x['description'] for x in parts)))
    assert [t['maxlevel'] for t in talents[:3]] == [15]*3, (cid, [t['maxlevel'] for t in talents])
    return dict(**info, birthday=d['birthday'], leveldata=levels(d, True),
                talentdata=talents, constellation=const)


def weapon_stats(key, d):
    if key == '11521':
        coefficients[key] = [[16.0, 0.0], [20.0, 6.0], [24.0, 6.0], [32.0, 6.0], [40.0, 6.0]]
        return
    ranks = next(iter((d.get('affix') or {}).values()), {}).get('upgrade', {'0':''})
    # Only highlighted numbers scale with refinement. Preserve the exact values,
    # including unusual R2/R4 rounding and R1-only weapons.
    coefficients[key] = [
        [float(n) for group in re.findall('<color=[^>]+>(.*?)</color>', text)
         for n in re.findall(r'\d+(?:\.\d+)?', group)]
        for text in ranks.values()]


def weapon(info, rows):
    d = rows[1]
    info.update(type=TYPES[weapon_types[info['id']]], rarity=d['rank'])
    weapon_stats(info['id'], d)
    refs = {}
    for lang, row in zip(LANGS, rows):
        skill = next(iter(row['affix'].values()))
        refs[lang] = dict(id=0, name=clean(skill['name']),
                          upgrade={k: clean(v) for k, v in skill['upgrade'].items()})
    return dict(**info, leveldata=levels(d, False), refinement=refs)


def artifact(info, rows):
    d = rows[1]
    skill = {k: desc(list(x['affixList'].values())[i] for x in rows) for i, k in enumerate(('2','4'))}
    set_descriptions[info['id']] = skill
    suit = {}
    for k, part in d['suit'].items():
        name = k.removeprefix('EQUIP_').lower()
        parts = [r['suit'][k] for r in rows]
        suit[name] = dict(**names(parts), **desc(x['description'] for x in parts),
                          imageurl=picture(f"images/artifact/{info['id']}-{name}.webp", 'reliquary/'+part['icon']))
    return dict(**info, level=d['levelList'], skill=skill, suit=suit)


def include(kind, id_, item):
    # Start at Clorinde's banner. Sethos is in the same banner and Sigewinne
    # followed her despite having a lower numeric id. The original calculator
    # already supports Clorinde (10000098) and Absolution (11515).
    if kind == 'character':
        if '-' in id_:
            return id_.split('-')[-1] in TRAVELERS
        return id_ not in ('10000098', '10000117', '10000118') and item['release'] >= clorinde_release
    if kind == 'artifact':
        return int(id_) >= 15037
    if item.get('isWeaponSkin') or len(id_) != 5:
        return False
    # The 4.7 bows Cloudforged and Silvershower Heartstrings already have
    # wiki records. 15427 (Range Gauge) is from 4.1.
    return id_ in ('15426', '15513') or int(id_[3:]) >= {
        '114':30,'115':16,'124':30,'125':13,'134':30,'135':13,
        '144':27,'145':16,'154':30,'155':14}.get(id_[:3], 100)


def generate(kind, api, build):
    path = DATA / (kind+'list.json')
    previous = {r['id']:r for r in json.loads(path.read_text(encoding='utf-8'))['data']}
    items = read('chs/'+api)['items']
    keys = [k for k, item in items.items() if include(kind, k, item)]
    if kind == 'character':
        keys.sort(key=lambda k: (items[k]['release'], k))
    if kind == 'weapon':
        weapon_types.update({k:items[k]['type'] for k in keys})
        for k in ('15426','15513'):
            weapon_stats(k, read('chs/weapon/'+k))
            previous[k]['supported'] = True
            keys.remove(k)
    with ThreadPoolExecutor(5) as workers:
        list(workers.map(fetch, [f'{l}/{api}/{k}' for k in keys for l in LANGS]))
    for pos, k in enumerate(keys):
        rows = [read(f'{l}/{api}/{k}') for l in LANGS]
        ident = k if '-' not in k else k.split('-')[0]+'-'+TRAVELERS[k.split('-')[1]]
        assert all(str(r['id']) == k for r in rows)
        source = ('reliquary/' if kind == 'artifact' else '') + rows[1]['icon']
        info = dict(id=ident, **names(rows), imageurl=picture(f'images/{kind}/{ident}.webp',source))
        record = build(info, rows)
        save(DATA/kind/(ident+'.json'), record)
        info['spoiler'] = False
        if kind != 'artifact':
            info['supported'] = kind != 'character' or record['rarity'] >= 5
        info['order'] = 36 + pos if kind == 'character' else 999
        previous[ident] = info
    save(path, {'data':[previous[k] for k in sorted(previous)]})
    print(kind, len(keys), flush=True)


def extend_supported():
    """Append two level rows to the 36 originally playable characters only."""
    catalogue = json.loads((DATA/'characterlist.json').read_text(encoding='utf-8'))['data']
    native = [row['id'] for row in catalogue if row.get('supported') and row['id'] not in energy]
    with ThreadPoolExecutor(5) as workers:
        list(workers.map(fetch, ['chs/avatar/'+cid for cid in native]))
    for cid in native:
        path = DATA/'character'/(cid+'.json')
        data = json.loads(path.read_text(encoding='utf-8'))
        stats = [r for r in data['leveldata'] if r['level'] not in ('95','100')]
        assert stats[-1]['level']=='90'
        data['leveldata'] = stats + levels(read('chs/avatar/'+cid), True)[-2:]
        path.write_text(json.dumps(data, ensure_ascii=False, indent=4)+('' if cid in ('10000096','10000098') else '\n'),encoding='utf-8')
    print('level extensions',len(native))


def party_data():
    """Only the teammate coefficients used before the character drawer opens."""
    fields = {95:(), 103:('e2',), 106:(), 107:(), 110:('q2','q3','q4'), 112:(),
              116:(), 119:('e8','q3','q4'), 125:('q2',), 127:('q3','q4'), 128:(), 130:(),
              131:('e5','e6','q2'), 137:('a7','a8'), 140:('e8',), 147:('q6','q7'),
              148:('e5',), 149:('q2',), 150:('q3',)}
    fields.update({key:() for key in (97,99,100,101,105,108,113,120,121,122,123,124,126,132,133,136,143)})
    fields[109] = ('e2','e6')
    result = {}
    for cid in ('10000005-1','10000005-2'):
        data = json.loads((DATA/'character'/(cid+'.json')).read_text(encoding='utf-8'))
        result[cid] = {k:data[k].split('（')[0].replace('Aether', 'Traveler') for k in ('CNname','ENname','JAname')}
    for code, keys in fields.items():
        cid = str(code + 10000000)
        data = json.loads((DATA/'character'/(cid+'.json')).read_text(encoding='utf-8'))
        result[cid] = {k:data[k] for k in ('CNname','ENname','JAname')}
        for key in keys:
            rows = data['talentdata']['aeq'.index(key[0])]['levelmultiplier']
            result[cid][key] = [r['params'][int(key[1:])-1] for r in rows]
    return result


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('cache', type=Path)
    parser.add_argument('--rebuild-images', action='store_true')
    args = parser.parse_args()
    cache = args.cache
    cache.mkdir(parents=True, exist_ok=True)
    images = {}
    energy, coefficients, weapon_types, set_descriptions = {}, {}, {}, {}
    curves = [read('static/weaponCurve'), read('static/avatarCurve')]
    clorinde_release = read('chs/avatar')['items']['10000098']['release']
    generate('character','avatar',character)
    extend_supported()
    generate('weapon','weapon',weapon)
    generate('artifact','reliquary',artifact)
    (ROOT/'update'/'values.js').write_text(
        '// Generated by tools/import_yatta.py\nconst GIValues = ' +
        json.dumps(dict(energy=energy, weapons=coefficients, sets=set_descriptions, party=party_data()),
                   indent=2, ensure_ascii=False) + ';\n',encoding='utf-8')
    with ThreadPoolExecutor(4) as workers:
        list(workers.map(fetch, sorted({v for k,v in images.items()
                                        if args.rebuild_images or not (ASSETS/k).exists()})))
        list(workers.map(convert, images.items()))
