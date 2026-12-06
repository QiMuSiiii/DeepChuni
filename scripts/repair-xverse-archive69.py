"""Import the maintainer's frozen X-VERSE final snapshot and its matching author table.
Public inputs only. This replaces the wrongly duplicated 24000 constant archive;
src/catalog-24000.json remains the independent CN availability baseline.
"""
from pathlib import Path
import argparse,base64,gzip,hashlib,json,unicodedata,datetime
import openpyxl
arg=argparse.ArgumentParser();arg.add_argument('--snapshot',type=Path,required=True);arg.add_argument('--sheet',type=Path,required=True);args=arg.parse_args()
root=Path(__file__).resolve().parents[1];hist=json.loads((root/'src/history-snapshots.json').read_text(encoding='utf8'))
raw=args.snapshot.read_bytes();items=json.loads(raw.decode('utf-8-sig'));base=json.loads((root/'src/catalog-24000.json').read_text(encoding='utf8'));byid={s['id']:s for s in base['songs']}
versions={'無印':10000,'PLUS':10500,'AIR':11000,'AIR+':11500,'STAR':12000,'STAR+':12500,'AMAZON':13000,'AMAZON+':13500,'CRYSTAL':14000,'CRYSTAL+':14500,'PARADISE':15000,'PARADISE×':15500,'NEW':20000,'NEW+':20500,'SUN':21000,'SUN+':21500,'LUMINOUS':22000,'LUMINOUS+':22500,'VERSE':23000,'X-VERSE':24000}
norm=lambda x:''.join(unicodedata.normalize('NFKC',str(x)).split()).casefold()
def number(x):
 try:return float(unicodedata.normalize('NFKC',str(x)))
 except (ValueError,TypeError):return None
def fits(level,value):
 low=float(level.replace('+',''))+(.5 if '+' in level else 0);return value is not None and low-1e-6<=value<=int(low)+(.9 if '+' in level else .4)+1e-6
songs=[]
for item in items:
 if item.get('we_kanji'):continue
 ident=int(item['id']);ver=versions[item['version']];fallback=byid.get(ident,{})
 ds=[]
 for i,part in enumerate(['bas','adv','exp','mas','ult']):
  level=item.get('lev_'+part,'')
  if not level:continue
  if ident==2598 and i==2:level='11+' # Exact title/difficulty match in the X-VERSE author's Lv11+ sheet.
  value=number(item.get('lev_'+part+'_i'))
  if value is None and float(level.replace('+',''))<10:value=float(level.replace('+',''))+(.5 if '+' in level else 0)
  ds.append({'difficulty':i,'level':level,'level_value':value if fits(level,value) else None,'version':ver,'note_designer':item.get('lev_'+part+'_designer',''),'notes':{'total':int(item.get('lev_'+part+'_notes') or 0)}})
 songs.append({'id':ident,'title':item['title'],'artist':item['artist'],'genre':fallback.get('genre',item['catname']),'bpm':number(item.get('bpm')),'version':ver,'difficulties':ds})
songmap={}
for s in songs:songmap.setdefault(norm(s['title']),[]).append(s)
w=openpyxl.load_workbook(args.sheet,read_only=True,data_only=True);added=[];conflicts=[]
for sheet in w:
 if sheet.title in ['レート計算とOP','定数変動まとめ','シート39']:continue
 for rowno,row in enumerate(sheet.values,1):
  for j in range(max(0,len(row)-4)):
   diff={'BAS':0,'ADV':1,'EXP':2,'MAS':3,'ULT':4}.get(str(row[j+1] or '').strip());value=number(row[j+4])
   if diff is None or value is None or not 1<=value<=16:continue
   matches=[(s,d) for s in songmap.get(norm(row[j]),[]) for d in s['difficulties'] if d['difficulty']==diff and fits(d['level'],value)]
   if len(matches)!=1:continue
   s,d=matches[0]
   if d['level_value'] is None:d['level_value']=value;added.append({'id':s['id'],'difficulty':diff,'title':s['title'],'constant':value,'sheet':sheet.title,'row':rowno})
   elif abs(d['level_value']-value)>.001:conflicts.append({'id':s['id'],'difficulty':diff,'archive':d['level_value'],'sheet':value,'sheetName':sheet.title})
unknown=[{'id':s['id'],'difficulty':d['difficulty'],'title':s['title'],'level':d['level']} for s in songs for d in s['difficulties'] if d['level_value'] is None]
data={'songs':songs,'genres':[{'id':i,'genre':g} for i,g in enumerate(sorted(set(s['genre'] for s in songs)))],'versions':[v for v in base['versions'] if v['version']<=24000]}
source='https://raw.githubusercontent.com/zvuc/otoge-db/6a8ae4be9e9de009b9d8cc0a33310931b1fa1fd8/chunithm/data/music-ex-xverse-final.json'
meta={'source':source,'retrievedAt':datetime.datetime.now(datetime.timezone.utc).isoformat(),'sha256':hashlib.sha256(raw).hexdigest(),'provider':'OTOGE DB X-VERSE 最终档案 / 对应版本作者表','region':'日服定数参考','reference':True,'unknownConstants':len(unknown),'knownConstants':sum(len(s['difficulties']) for s in songs)-len(unknown),'sourceCommit':'6a8ae4be9e9de009b9d8cc0a33310931b1fa1fd8','sourceDate':'2026-08-05T14:18:09+09:00','archiveCreatedCommit':'29c2959679e987737e39ff313e449c62f9c7d712','archiveCreatedAt':'2025-12-11T12:31:06+09:00','supplementarySources':[{'source':'https://docs.google.com/spreadsheets/d/1wewufZZ9iOy-3To6ITc_vwbUpfMhEVlGUKAmse2JgSs/edit','sha256':hashlib.sha256(args.sheet.read_bytes()).hexdigest(),'applied':len(added)}]}
hist['24000']={**meta,'gzip':base64.b64encode(gzip.compress(json.dumps(data,ensure_ascii=False,separators=(',',':')).encode(),mtime=0)).decode()}
(root/'src/history-snapshots.json').write_text(json.dumps(hist,separators=(',',':'))+'\n',encoding='utf8')
sources=json.loads((root/'docs/constant-archives/sources.json').read_text(encoding='utf8'))
sources=[{'version':24000,'name':'X-VERSE','songs':len(songs),'charts':sum(len(s['difficulties']) for s in songs),**meta} if s['version']==24000 else s for s in sources]
(root/'docs/constant-archives/sources.json').write_text(json.dumps(sources,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
for name,val in [('sheet-values-24000',added),('sheet-conflicts-24000',conflicts),('unknown-24000',unknown)]:
 (root/f'docs/constant-archives/{name}.json').write_text(json.dumps(val,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
print(json.dumps({'songs':len(songs),'known':meta['knownConstants'],'unknown':len(unknown),'supplemented':len(added),'conflicts':conflicts[:12]},ensure_ascii=False))
