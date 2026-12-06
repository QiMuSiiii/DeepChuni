"""Apply only verified XV-author rows; never turn another version's defaults into facts."""
from pathlib import Path
import json,base64,gzip,hashlib,argparse,re,unicodedata,html
import openpyxl
parser=argparse.ArgumentParser();parser.add_argument('--sheet',type=Path,required=True)
for name in ['archive-september','archive-october','here-wiki','luminous-sheet','public-op-record']:parser.add_argument('--'+name,type=Path)
args=parser.parse_args()
root=Path(__file__).resolve().parents[1];history=json.loads((root/'src/history-snapshots.json').read_text());saved=history['24000'];catalog=json.loads(gzip.decompress(base64.b64decode(saved['gzip'])))
book=openpyxl.load_workbook(args.sheet,read_only=True,data_only=True);proofs=[(2746,2,'オーバーライド','定数変動まとめ',25,4,'EXP'),(173,2,'Halcyon','シート39',61,2,'EXPERT'),(2203,2,'エバ','シート39',63,2,'EXPERT')];records=[]
source='https://docs.google.com/spreadsheets/d/1wewufZZ9iOy-3To6ITc_vwbUpfMhEVlGUKAmse2JgSs/edit'
for ident,difficulty,title,sheet,rowno,col,diff in proofs:
 row=next(values for i,values in enumerate(book[sheet].values,1) if i==rowno)
 assert row[0]==title and row[1]==diff,(title,row[:3]);value=float(row[col]);song=next(s for s in catalog['songs'] if s['id']==ident);assert song['title']==title
 chart=next(d for d in song['difficulties'] if d['difficulty']==difficulty);low=float(chart['level'].replace('+',''))+(.5 if '+' in chart['level'] else 0);assert low<=value<=low+.4+1e-7
 assert chart.get('level_value') is None or abs(chart['level_value']-value)<1e-7
 chart['level_value']=value
 records.append({'id':ident,'difficulty':difficulty,'title':title,'constant':value,'version':24000,'source':source,'sheet':sheet,'row':rowno,'sourceSha256':hashlib.sha256(args.sheet.read_bytes()).hexdigest(),'evidence':'Explicit VRS→XVRS change' if sheet=='定数変動まとめ' else 'Dated author measurement '+row[3].isoformat()})
def apply(ident,difficulty,value,record,evidenceType=None):
 song=next(s for s in catalog['songs'] if s['id']==ident);chart=next(d for d in song['difficulties'] if d['difficulty']==difficulty)
 assert chart.get('level_value') is None or abs(chart['level_value']-value)<1e-7,(ident,difficulty)
 chart['level_value']=value
 if evidenceType:chart['constantEvidenceType']=evidenceType
 records.append({'id':ident,'difficulty':difficulty,'title':song['title'],'constant':value,'version':24000,**record})
if args.archive_september and args.archive_october:
 norm=lambda s:''.join(unicodedata.normalize('NFKC',str(s)).split()).casefold();archiveMaps=[];digests=[]
 for p,expected,date in [(args.archive_september,'594da07ff8480d090a93b267e5b5fe6d3a258ecbcfc57e92ba7b01ee22788529','2025-08-29'),(args.archive_october,'214dbaf2886f78d0ed254182cd9f4c16220198d86a86db33222088418461d066','2025-10-03')]:
  raw=p.read_bytes();raw=gzip.decompress(raw) if p.suffix=='.gz' else raw;assert hashlib.sha256(raw).hexdigest()==expected;data=json.loads(raw);assert data['updateTime'].startswith(date);index={}
  for s in data['songs']:
   for d in s['sheets']:
    if d['type']=='std':index.setdefault((norm(s['title']),d['difficulty']),[]).append((s,d))
  archiveMaps.append(index);digests.append(expected)
 original=json.loads((root/'docs/constant-archives/v71-original-missing.json').read_text());basekeys={(x['id'],x['difficulty']) for x in records};count=0
 for item in original:
  if (item['id'],item['difficulty']) in basekeys:continue
  key=(norm(item['title']),['basic','advanced','expert','master','ultima'][item['difficulty']]);hits=[m.get(key,[]) for m in archiveMaps]
  if any(len(x)!=1 or x[0][1].get('internalLevel') is None for x in hits):continue
  (a,x),(b,y)=[x[0] for x in hits];value=float(x['internalLevel']);assert value==float(y['internalLevel']) and x['level']==y['level']==item['level']
  song=next(s for s in catalog['songs'] if s['id']==item['id']);chart=next(d for d in song['difficulties'] if d['difficulty']==item['difficulty'])
  assert norm(song['artist'])==norm(a['artist'])==norm(b['artist']);assert chart['notes']['total']==x['noteCounts']['total']==y['noteCounts']['total'];low=float(item['level'].replace('+',''))+(.5 if '+' in item['level'] else 0);assert low<=value<=low+.4+1e-7
  apply(item['id'],item['difficulty'],value,{'source':'https://web.archive.org/web/20251008092901id_/https://dp4p6x0xfi5o9.cloudfront.net/chunithm/data.json','sourceSha256':digests[1],'corroboratingSource':'https://web.archive.org/web/20250903051654id_/https://dp4p6x0xfi5o9.cloudfront.net/chunithm/data.json','corroboratingSha256':digests[0],'evidence':'Two source-published X-VERSE-period archives, matching non-null internalLevel, difficulty, title, artist and note count. This is archival confirmation, not a claim of fresh game measurement.'});count+=1
 assert count==285,count
if args.here_wiki:
 raw=args.here_wiki.read_bytes();text=html.unescape(re.sub('<[^>]*>','',raw.decode('utf8')));assert '10.2(LUMINOUS+～)' in text
 apply(2654,2,10.2,{'source':'https://wikiwiki.jp/chunithmwiki/Here%20the%20Our%20MIRAI%21','sourceSha256':hashlib.sha256(raw).hexdigest(),'evidence':'Explicit EXP 10.2 (LUMINOUS+ onward) version range, covering X-VERSE.'})
if args.luminous_sheet and args.public_op_record:
 lb=openpyxl.load_workbook(args.luminous_sheet,read_only=True,data_only=True);s=lb['新曲のみ'];assert [s[x].value for x in ['AK14','AL14','AN14','AO14']]==['群青シグナル','EXP',10,10.1]
 raw=args.public_op_record.read_bytes();text=raw.decode('utf8');assert '"ud":"Sep 12, 2025"' in text and 'Last updated: Sep 12, 2025' in text
 rows=[x.split('</tr>')[0] for x in text.split('<tr') if '136cb9b6a74341e5' in x.split('</tr>')[0]];cells=[]
 for row in rows:
  candidate=[html.unescape(re.sub('<[^>]*>','',x)) for x in re.findall('<td[^>]*>(.*?)</td>',row,re.S)]
  if len(candidate)>15 and candidate[1]=='EXP' and candidate[3]=='991,840':cells=candidate;break
 assert cells and cells[8]=='NONE' and cells[12]=='25-07-20' and cells[14]=='53.86'
 # S-range OP: 0.005 units. Keep only the unique 0.1 constant matching shown OP.
 candidates=[c/10 for c in range(100,105) if (c*100+(991840-975000)//25)//2/100==53.86];assert candidates==[10.1]
 apply(2681,2,10.1,{'source':'https://chunirec.net/users/Ln22','sourceSha256':hashlib.sha256(raw).hexdigest(),'corroboratingSource':'https://docs.google.com/spreadsheets/d/1ySnda8wjXIhWzCTJ4tqDi-XnZCABpQdWik9lUOqzHuM/edit','corroboratingSha256':hashlib.sha256(args.luminous_sheet.read_bytes()).hexdigest(),'sheet':'新曲のみ','cell':'AO14','evidence':'LMNP author measurement 10.1 cross-checked with an OP contribution record in a profile last updated during X-VERSE (2025-09-12): score 991840, no FC/AJ, displayed OP 53.86; unique 0.1-step constant is 10.1. The current unknown constant column is not used. This is a historical cross-check, not a new official measurement.','verification':'historical-op-crosscheck'},'historical-op-crosscheck')
unknown=[{'id':s['id'],'difficulty':d['difficulty'],'title':s['title'],'level':d['level']} for s in catalog['songs'] for d in s['difficulties'] if d['difficulty']<5 and d.get('level_value') is None]
total=sum(d['difficulty']<5 for s in catalog['songs'] for d in s['difficulties']);references=sum(d.get('constantEvidenceType')=='historical-op-crosscheck' for s in catalog['songs'] for d in s['difficulties']);saved['unknownConstants']=len(unknown);saved['knownConstants']=total-len(unknown);saved['historicalReferenceConstants']=references;saved['verifiedConstants']=total-len(unknown)-references;saved['v71Supplement']={'sources':sorted(set(x['source'] for x in records)),'applied':len(records),'archivalConfirmed':len(records)-references,'historicalReference':references,'evidenceFile':'docs/constant-archives/v71-completions.json'};saved['gzip']=base64.b64encode(gzip.compress(json.dumps(catalog,ensure_ascii=False,separators=(',',':')).encode(),mtime=0)).decode()
(root/'src/history-snapshots.json').write_text(json.dumps(history,separators=(',',':'))+'\n',encoding='utf8')
sources=json.loads((root/'docs/constant-archives/sources.json').read_text());entry=next(x for x in sources if x['version']==24000);entry.update({k:saved[k] for k in ['unknownConstants','knownConstants','historicalReferenceConstants','verifiedConstants','v71Supplement']});(root/'docs/constant-archives/sources.json').write_text(json.dumps(sources,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
(root/'docs/constant-archives/unknown-24000.json').write_text(json.dumps(unknown,ensure_ascii=False,indent=2)+'\n',encoding='utf8');(root/'docs/constant-archives/v71-completions.json').write_text(json.dumps(records,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
print(json.dumps({'added':len(records),'archivalConfirmed':len(records)-references,'historicalReference':references,'remainingUnknown':len(unknown),'available':total-len(unknown),'total':total},ensure_ascii=False))
