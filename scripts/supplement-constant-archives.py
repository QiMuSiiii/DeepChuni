from pathlib import Path
import json,gzip,base64,unicodedata,hashlib,openpyxl
import argparse
parser=argparse.ArgumentParser(description='Supplement independent version archives using exact title, difficulty and displayed-level matches in the corresponding author table. Run after import-constant-archives.py. Requires openpyxl.')
parser.add_argument('--input-dir',type=Path,required=True)
args=parser.parse_args()
root=Path(__file__).resolve().parents[1];inp=args.input_dir;history=json.loads((root/'src/history-snapshots.json').read_text());sources=json.loads((root/'docs/constant-archives/sources.json').read_text())
ids={22500:'1ySnda8wjXIhWzCTJ4tqDi-XnZCABpQdWik9lUOqzHuM',24500:'1UgalRHELZBe4Wb4yKXffBJ6juj57bHgSdEWphCDsByE',25000:'1XK3_hjMlJk1YXLMRbSNAnZdVrGh986Qp5X0rXc2qSHQ'}
norm=lambda x:''.join(unicodedata.normalize('NFKC',str(x)).split()).casefold()
for v,sid in ids.items():
 saved=history[str(v)];data=json.loads(gzip.decompress(base64.b64decode(saved['gzip'])));songmap={}
 for s in data['songs']:
  songmap.setdefault(norm(s['title']),[]).append(s)
  # Both independent precise-constant sources and the matching Lv11+ sheet agree.
  if s['id']==2598 and v in [22500,24500]:
   for d in s['difficulties']:
    if d['difficulty']==2:d['level']='11+'
 w=openpyxl.load_workbook(inp/f'chuni-constants-{v}.xlsx',read_only=True,data_only=True);added=[];conflicts=[]
 for sh in w.worksheets:
  if sh.title in ['レート計算とOP','シート39','定数変動まとめ']:continue
  for rowno,row in enumerate(sh.values,1):
   for j in range(max(0,len(row)-4)):
    difficulty={'BAS':0,'ADV':1,'EXP':2,'MAS':3,'ULT':4}.get(str(row[j+1] or '').strip())
    if difficulty is None or not row[j]:continue
    try:value=float(unicodedata.normalize('NFKC',str(row[j+4])))
    except (ValueError,TypeError):continue
    if not 1<=value<=16:continue
    match=songmap.get(norm(row[j]),[])
    if len(match)>1:
     # Duplicate titles must also identify exactly one chart by difficulty and level interval.
     match=[song for song in match if any(d['difficulty']==difficulty and float(d['level'].replace('+',''))+(.5 if '+' in d['level'] else 0)<=value<=int(float(d['level'].replace('+','')))+(.9 if '+' in d['level'] else .4) for d in song['difficulties'])]
    if len(match)!=1:continue
    song=match[0];d=next((d for d in song['difficulties'] if d['difficulty']==difficulty),None)
    if not d:continue
    lower=float(d['level'].replace('+',''))+(.5 if '+' in d['level'] else 0);upper=int(lower)+(.9 if '+' in d['level'] else .4)
    if not lower<=value<=upper:continue
    if d['level_value'] is None:
     # Reject a title or column mismatch: the constant must fit that version's displayed level.
     lower=float(d['level'].replace('+',''))+(.5 if '+' in d['level'] else 0);upper=int(lower)+(.9 if '+' in d['level'] else .4)
     if not lower<=value<=upper:continue
     d['level_value']=value;added.append({'id':song['id'],'difficulty':difficulty,'title':song['title'],'constant':value,'sheet':sh.title,'row':rowno})
    elif abs(d['level_value']-value)>.001:conflicts.append({'id':song['id'],'difficulty':difficulty,'archive':d['level_value'],'sheet':value})
 unknown=[{'id':s['id'],'difficulty':d['difficulty'],'title':s['title'],'level':d['level']} for s in data['songs'] for d in s['difficulties'] if d['level_value'] is None]
 extra={'source':'https://docs.google.com/spreadsheets/d/'+sid+'/edit','sha256':hashlib.sha256((inp/f'chuni-constants-{v}.xlsx').read_bytes()).hexdigest(),'applied':len(added)}
 saved.update({'gzip':base64.b64encode(gzip.compress(json.dumps(data,ensure_ascii=False,separators=(',',':')).encode(),compresslevel=9,mtime=0)).decode(),'unknownConstants':len(unknown),'provider':'OTOGE DB / 版本定数表','supplementarySources':[extra]})
 for s in sources:
  if s['version']==v:s.update({'unknownConstants':len(unknown),'knownConstants':sum(len(s['difficulties']) for s in data['songs'])-len(unknown),'provider':saved['provider'],'supplementarySources':[extra]})
 for name,values in [('unknown',unknown),('sheet-values',added),('sheet-conflicts',conflicts)]: (root/f'docs/constant-archives/{name}-{v}.json').write_text(json.dumps(values,ensure_ascii=False,indent=2)+'\n')
 print(v,'supplemented',len(added),'remaining',len(unknown),'known source differences retained',len(conflicts))
(root/'src/history-snapshots.json').write_text(json.dumps(history,separators=(',',':'))+'\n');(root/'docs/constant-archives/sources.json').write_text(json.dumps(sources,ensure_ascii=False,indent=2)+'\n')
