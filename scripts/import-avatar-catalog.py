"""Refresh the public character snapshot; no player data or credentials are read."""
from pathlib import Path
import argparse,collections,hashlib,json,re,unicodedata,urllib.request

parser=argparse.ArgumentParser()
parser.add_argument('--source-dir',type=Path)
args=parser.parse_args()
root=Path(__file__).resolve().parents[1]
sources={'lxns-characters.txt':'https://maimai.lxns.net/api/v0/chunithm/character/list','sega-chara.json':'https://chunithm.sega.jp/storage/json/chara.json'}
raw={name:(args.source_dir/name).read_bytes() if args.source_dir else urllib.request.urlopen(url,timeout=30).read() for name,url in sources.items()}
game=json.loads(raw['lxns-characters.txt'])['characters'];official=json.loads(raw['sega-chara.json'])
legacy=json.loads(re.search(r'const AVATARS=(\[.*?\]);\s*function themeURL', (root/'src/app.js').read_text(encoding='utf8'),re.S).group(1))
normalize=lambda s:''.join(unicodedata.normalize('NFKC',s).lower().split())
pages={'chunithm':'CHUNITHM～PARADISE','chunithm-new':'NEW','chunithm-sun':'SUN','chunithm-luminous':'LUMINOUS','chunithm-verse':'VERSE','chunithm-x-verse':'X-VERSE','chunithm-mate':'MATE','cardmaker':'CARD MAKER','irodori-midori':'彩绿 / イロドリミドリ'}
legacy_numeric={}
for item in legacy:
    m=re.fullmatch(r'(?:character|mascot)-(\d+)',item['id'])
    if m:legacy_numeric[int(m[1])]=item
entries=[];by_name=collections.defaultdict(list)
for item in game:
    old=legacy_numeric.get(item['id'])
    entry={'id':old['id'] if old else 'character-'+str(item['id']),'name':item['name'],'gameId':item['id'],'kind':'game','series':'game','seriesName':'其他游戏角色（系列未提供）','label':'','artist':'','release':'','aliases':[old['name']] if old else [],'image':'https://assets2.lxns.net/chunithm/character/'+str(item['id'])+'.png','format':'png','detail':'游戏角色资料 · ID '+str(item['id'])}
    entries.append(entry);by_name[normalize(entry['name'])].append(entry)
used=set();official_keys=[]
for item in official:
    assert re.fullmatch(r'[A-Za-z0-9_-]+',item['page']) and re.fullmatch(r'[A-Za-z0-9_-]+',item['id'])
    key=item['page']+'/'+item['id'];assert key not in official_keys;official_keys.append(key)
    candidates=by_name[normalize(item['name'])]
    match=candidates[0] if len(candidates)==1 and candidates[0]['id'] not in used else None
    if match is None:
        match={'id':'sega-'+item['page']+'-'+item['id'],'name':item['name'],'aliases':[]}
        entries.append(match)
    used.add(match['id'])
    match.update({'kind':'sega','series':item['page'],'seriesName':pages.get(item['page'],item['page']),'label':item.get('label',''),'artist':item.get('artist',''),'release':item.get('release',''),'officialKey':key,'sourcePage':'https://chunithm.sega.jp/character/','image':'https://chunithm.sega.jp/storage/chara/'+item['page']+'/illustration/'+item['id']+'.webp','format':'webp','detail':'SEGA 官网立绘'})
theme_assets=json.loads((root/'src/theme-assets.json').read_text(encoding='utf8'))
by_id={item['id']:item for item in entries}
for old in legacy:
    if old['id'] in by_id:
        by_id[old['id']]['aliases']=list(dict.fromkeys(by_id[old['id']]['aliases']+[old['name'],old.get('detail','')]))
    else:
        series='deepchuni' if old['id']=='avatar-blue-whale-reference' else 'irodori-midori' if old['id'].startswith('irodori-sd-') else 'chunithm-x-verse' if old['id']=='avatar-verse-x-god' else 'chunithm'
        series_name='默认 Avatar' if series=='deepchuni' else pages[series]
        entries.append({**old,'kind':'bundled','series':series,'seriesName':series_name,'label':'SD 插画' if series=='irodori-midori' else '','artist':'','release':'','aliases':['鲸鱼企鹅','鲸鱼中二企鹅','Whalpen','默认头像'] if series=='deepchuni' else ['Q版','SD'] if series=='irodori-midori' else [],'format':Path(theme_assets.get(old['id'],{}).get('file','image.webp')).suffix.lstrip('.'),'image':None})
assert len({e['id'] for e in entries})==len(entries)
assert len({e['gameId'] for e in entries if 'gameId' in e})==len(game)
assert len([e for e in entries if e.get('officialKey')])==len(official)
meta={'retrievedAt':'2026-11-10','gameCount':len(game),'officialArtCount':len(official),'total':len(entries),'sources':[{'url':url,'sha256':hashlib.sha256(raw[name]).hexdigest()} for name,url in sources.items()],'scope':'角色目录与站点内置形象，按系列统一浏览；不代表游戏内拥有情况。','classification':'按已知系列归类；来源信息保留用于核验，不作为浏览筛选项。'}
(root/'src/avatar-catalog.json').write_text(json.dumps({'meta':meta,'avatars':entries},ensure_ascii=False,separators=(',',':'))+'\n',encoding='utf8')
(root/'docs/avatar49-sources.json').write_text(json.dumps(meta,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
print(json.dumps(meta,ensure_ascii=False,indent=2))
