from pathlib import Path
import sqlite3,json,hashlib,re
r=Path(__file__).resolve().parent.parent;b=Path('C:/Users/Cheems/WorkBuddy/_chuni-backup/2026-11-12_v71-full');private=r/'.work/cloudflare-private';private.mkdir(parents=True,exist_ok=True)
c=sqlite3.connect((b/'data/chuni.sqlite').as_uri()+'?mode=ro',uri=True)
schema=c.execute("select type,name,sql from sqlite_master where sql is not null and name not like 'sqlite_%' order by rowid").fetchall()
quote=lambda s:'"'+s.replace('"','""')+'"'
literal=lambda v:'NULL' if v is None else str(v) if isinstance(v,(int,float)) else "X'"+v.hex()+"'" if isinstance(v,bytes) else "'"+v.replace("'","''")+"'"
lines=['PRAGMA defer_foreign_keys=ON;'];counts={};large=0
for typ,name,sql in schema:
 if typ=='table':lines.append(sql+';')
for typ,name,sql in schema:
 if typ!='table':continue
 info=c.execute('pragma table_info('+quote(name)+')').fetchall();cols=[x[1] for x in info];primary=[i for i,x in enumerate(info) if x[5]];rows=c.execute('select * from '+quote(name)).fetchall();counts[name]=len(rows)
 for row in rows:
  first=list(row);chunks=[]
  for i,v in enumerate(row):
   if isinstance(v,str) and len(v.encode())>32000:
    pieces=[v[j:j+6000] for j in range(0,len(v),6000)];first[i]=pieces[0];chunks.append((i,pieces[1:]));large+=1
  lines.append('INSERT INTO '+quote(name)+'('+','.join(map(quote,cols))+') VALUES('+','.join(map(literal,first))+');')
  for i,pieces in chunks:
   assert primary,'Chunking requires a stable primary key'
   where=' AND '.join(quote(cols[k])+'='+literal(row[k]) for k in primary)
   for p in pieces:lines.append('UPDATE '+quote(name)+' SET '+quote(cols[i])+'='+quote(cols[i])+'||'+literal(p)+' WHERE '+where+';')
for typ,name,sql in schema:
 if typ!='table':lines.append(sql+';')
dump='\n'.join(lines)+'\n';assert max(len(x.encode()) for x in lines)<100000
# Rebuild locally and compare every original value, including password hashes and ciphertext.
test=sqlite3.connect(':memory:');test.executescript(dump)
for table in counts:
 orig=c.execute('select * from '+quote(table)+' order by rowid').fetchall();new=test.execute('select * from '+quote(table)+' order by rowid').fetchall();assert orig==new,table
assert test.execute('pragma integrity_check').fetchone()[0]=='ok'
(private/'migration.sql').write_text(dump,encoding='utf8')
server=(b/'app/server.mjs').read_text(encoding='utf8');token=re.search(r'ADMIN_TOKEN\s*=\s*process\.env\.ADMIN_TOKEN\s*\|\|\s*[\'\"]([^\'\"]+)',server)
assert token,'Existing admin token not found'
secrets={'DATA_KEY':(b/'data/encryption.key').read_text().strip(),'ADMIN_TOKEN':token.group(1)}
(private/'secrets.json').write_text(json.dumps(secrets),encoding='utf8')
report={'counts':counts,'allValuesRoundTripEqual':True,'integrity':'ok','largeFieldsChunked':large,'maxStatementBytes':max(len(x.encode()) for x in lines),'sqlBytes':len(dump.encode()),'sqlSha256':hashlib.sha256(dump.encode()).hexdigest()}
(r/'deploy/cloudflare/data-verification.json').write_text(json.dumps(report,indent=2),encoding='utf8');print(json.dumps(report))
