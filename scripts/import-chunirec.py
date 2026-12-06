"""Import public chunirec stat tables without retaining any player identity.

Usage: python scripts/import-chunirec.py --input-dir /workspace/scratch
Input filenames: chuni16-{bas,adv,exp,mas,ult,we}.html
"""
from html.parser import HTMLParser
from pathlib import Path
import argparse, base64, datetime, gzip, hashlib, json

class Tables(HTMLParser):
    def __init__(self):
        super().__init__(); self.rows=[]; self.row=None; self.cell=None
    def handle_starttag(self, tag, attrs):
        attrs=dict(attrs)
        if tag=='tr': self.row=[]
        if tag=='td' and self.row is not None: self.cell={'text':'','attrs':attrs}
        if tag=='a' and self.cell is not None: self.cell['href']=attrs.get('href','')
    def handle_data(self, data):
        if self.cell is not None: self.cell['text']+=data
    def handle_endtag(self, tag):
        if tag=='td' and self.cell is not None:
            self.cell['text']=self.cell['text'].strip(); self.row.append(self.cell); self.cell=None
        if tag=='tr' and self.row:
            self.rows.append(self.row); self.row=None

args=argparse.ArgumentParser(); args.add_argument('--input-dir',type=Path,required=True); args=args.parse_args()
root=Path(__file__).resolve().parents[1]; charts=[]; sources=[]
for difficulty,short in enumerate(['bas','adv','exp','mas','ult','we']):
    raw=(args.input_dir/f'chuni16-{short}.html').read_bytes(); parser=Tables(); parser.feed(raw.decode())
    assert 'MAT Ver.' in raw.decode(), 'Verify source version before replacing the MATE snapshot'
    count=0
    for row in parser.rows:
        if len(row)!=16 or '/music/' not in row[0].get('href',''): continue
        players=int(row[4]['text']); values={k:int(row[i]['attrs']['data-val']) for i,k in enumerate(['max','sssp','sss','ssp','ss','s','aj','fc'],5)}
        assert players>=0 and all(0<=x<=players for x in values.values())
        assert values['max']<=values['sssp']<=values['sss']<=values['ssp']<=values['ss']<=values['s']
        assert values['aj']<=values['fc']
        charts.append({'id':row[0]['href'].rsplit('/',1)[-1], 'title':row[0]['text'], 'difficulty':difficulty,
                       'level':row[2]['text'], 'constant':None if row[3]['text']=='-' else float(row[3]['text']),
                       'constantUnconfirmed':'unknown-const' in row[3]['attrs'].get('class',''),
                       'players':players, 'counts':values, 'genre':row[13]['text'], 'version':row[14]['text'],
                       'reading':row[15]['text']})
        count+=1
    assert count>0, f'No charts parsed for {short}'
    sources.append({'url':'https://chunirec.net/stat/records/'+short,'difficulty':difficulty,'charts':count,'sha256':hashlib.sha256(raw).hexdigest()})
    print(short,count)
assert len({(c['id'],c['difficulty']) for c in charts})==len(charts)
meta={'provider':'chunirec','version':25000,'region':'日服 MATE','source':'snapshot',
      'retrievedAt':datetime.datetime.now(datetime.timezone.utc).isoformat(),
      'updateSchedule':'源站每天日本时间05:00更新；本站显示采集快照',
      'scope':'chunirec该谱面有成绩的玩家；不代表全部CHUNITHM玩家',
      'rateDefinition':'各项达成人数 ÷ Players；评级为该级及以上，AJ包含MAX，FC包含AJ；MAX为1,010,000分',
      'chartCount':len(charts),'sources':sources}
payload=json.dumps({'meta':meta,'charts':charts},ensure_ascii=False,separators=(',',':')).encode()
archive={'gzip':base64.b64encode(gzip.compress(payload,compresslevel=9,mtime=0)).decode()}
(root/'src/chunirec-snapshot.json').write_text(json.dumps(archive,separators=(',',':'))+'\n')
(root/'docs/chunirec-provenance.json').write_text(json.dumps(meta,ensure_ascii=False,indent=2)+'\n')
print('Total',len(charts),'raw',len(payload),'gzip',len(base64.b64decode(archive['gzip'])))
