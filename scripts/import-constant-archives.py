from pathlib import Path
import json,gzip,base64,hashlib,datetime,collections,unicodedata
import argparse
parser=argparse.ArgumentParser(description='Import downloaded, version-specific public catalog files. Source URLs and hashes are recorded in docs/constant-archives/sources.json.')
parser.add_argument('--input-dir',type=Path,required=True)
args=parser.parse_args()
root=Path(__file__).resolve().parents[1]; inp=args.input_dir; history=json.loads((root/'src/history-snapshots.json').read_text()); now=datetime.datetime.now(datetime.timezone.utc).isoformat()
versions=[(22000,'LUMINOUS'),(22500,'LUMINOUS PLUS'),(23000,'VERSE'),(24000,'X-VERSE'),(24500,'X-VERSE-X'),(25000,'MATE')]
all_versions=json.loads((root/'src/catalog-24000.json').read_text())['versions']
all_versions=[v for v in all_versions if v['version']<25000]+[{'id':21,'title':'CHUNITHM MATE','version':25000}]
version_names={'無印':10000,'PLUS':10500,'AIR':11000,'AIR+':11500,'STAR':12000,'STAR+':12500,'AMAZON':13000,'AMAZON+':13500,'CRYSTAL':14000,'CRYSTAL+':14500,'PARADISE':15000,'PARADISE×':15500,'NEW':20000,'NEW+':20500,'SUN':21000,'SUN+':21500,'LUMINOUS':22000,'LUMINOUS+':22500,'VERSE':23000,'X-VERSE':24000,'X-VERSE-X':24500,'Mate':25000}
base=json.loads((inp/'chuni-catalog-24000.json').read_text()); base_map={s['id']:s for s in base['songs']}; provenance=[]
files={22500:('chuni-verified-luminousplus.json','4d0b18b24f518b91605c8691b81195d6d8e1e928'),24500:('chuni-verified-xversex.json','083027af84f345963c9cd22322a438c3ac88c0ba'),25000:('chuni-music-ex.json','main')}
def numeric(value):
 try:return float(unicodedata.normalize('NFKC',str(value)))
 except ValueError:return None
for version,name in versions:
 if version not in files:
  raw=(inp/f'chuni-catalog-{version}.json').read_bytes();data=json.loads(raw);source=f'https://maimai.lxns.net/api/v0/chunithm/song/list?version={version}&notes=true';extra={'provider':'落雪 LXNS','region':'国服','reference':False}
 else:
  filename,ref=files[version];raw=(inp/filename).read_bytes();songs=[];unknown=[];seen=set()
  for item in json.loads(raw):
   if item.get('we_kanji'):continue
   song_version=version_names.get(item['version']);assert song_version is not None,item['version']
   if song_version>version:continue
   ident=int(item['id']);assert ident not in seen;seen.add(ident);fallback=base_map.get(ident,{})
   diffs=[]
   for i,part in enumerate(['bas','adv','exp','mas','ult']):
    level=item.get('lev_'+part,'');value=item.get('lev_'+part+'_i','')
    if not level:continue
    # The API uses displayed integer/+ half-steps below 10. Above that, retain unknown rather than borrow another version's constant.
    constant=numeric(value) if value else float(level.replace('+',''))+(.5 if '+' in level else 0) if float(level.replace('+',''))<10 else None
    lower=float(level.replace('+',''))+(.5 if '+' in level else 0);upper=int(lower)+(.9 if '+' in level else .4)
    if constant is not None and not lower-1e-6<=constant<=upper+1e-6:constant=None
    if constant is None:unknown.append({'id':ident,'difficulty':i,'title':item['title'],'level':level})
    diffs.append({'difficulty':i,'level':level,'level_value':constant,'note_designer':item.get('lev_'+part+'_designer',''),'notes':{'total':int(item.get('lev_'+part+'_notes') or 0)},'version':song_version})
   songs.append({'id':ident,'title':item['title'],'artist':item['artist'],'genre':fallback.get('genre',item['catname']),'bpm':float(item['bpm']) if item.get('bpm','').replace('.','').isdigit() else None,'version':song_version,'difficulties':diffs})
  data={'songs':songs,'genres':[{'id':i,'genre':g} for i,g in enumerate(sorted(set(s['genre'] for s in songs)))],'versions':[v for v in all_versions if v['version']<=version]};source=f'https://raw.githubusercontent.com/zvuc/otoge-db/{ref}/chunithm/data/music-ex.json';extra={'provider':'OTOGE DB 版本档案','region':'日服定数参考','reference':True,'unknownConstants':len(unknown),'knownConstants':sum(d['level_value'] is not None for s in songs for d in s['difficulties'])}
  (root/f'docs/constant-archives/unknown-{version}.json').write_text(json.dumps(unknown,ensure_ascii=False,indent=2)+'\n')
 payload=json.dumps(data,ensure_ascii=False,separators=(',',':')).encode();history[str(version)]={'source':source,'retrievedAt':now,'sha256':hashlib.sha256(raw).hexdigest(),'gzip':base64.b64encode(gzip.compress(payload,compresslevel=9,mtime=0)).decode(),**extra}
 provenance.append({'version':version,'name':name,'songs':len(data['songs']),'charts':sum(len(s['difficulties']) for s in data['songs']),'source':source,'retrievedAt':now,'sha256':hashlib.sha256(raw).hexdigest(),**extra});print({k:v for k,v in provenance[-1].items() if k not in ['source','sha256','retrievedAt']})
(root/'src/history-snapshots.json').write_text(json.dumps(history,separators=(',',':'))+'\n');(root/'docs/constant-archives/sources.json').write_text(json.dumps(provenance,ensure_ascii=False,indent=2)+'\n')
