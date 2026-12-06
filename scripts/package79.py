"""Package the verified v79 source and Cloudflare deployment without private data."""
from pathlib import Path, PurePosixPath
import hashlib,json,zipfile,shutil
R=Path(__file__).resolve().parents[1]
release=R/'releases';release.mkdir(exist_ok=True)
sha=lambda b:hashlib.sha256(b).hexdigest()
runtime=(R/'worker/index.js').read_bytes()
assert runtime==(R/'dist/server/index.js').read_bytes()==(R/'deploy/standalone/app.mjs').read_bytes()
status=json.loads((R/'DEPLOYMENT_STATUS.json').read_text(encoding='utf-8'))
assert status['version']=='v79' and status['status']=='succeeded'
assert status['runtimeSHA256']==sha(runtime)
tops={'.env.example','.gitignore','AGENTS.md','README.md','CHANGELOG.md','DEVELOPMENT_PROGRESS.md','REQUIREMENTS_TRACE.md','VERSION.json','VERSION.txt','build-info.json','package.json','DEPLOYMENT_STATUS.json'}
dirs={'src','scripts','tests','docs','drizzle','deploy','worker','dist'}
blocked={'.git','.work','backups','releases','node_modules','data','__pycache__','.wrangler'}
def allowed(p):
 rel=p.relative_to(R);parts=rel.parts
 if any(x in blocked for x in parts):return False
 if '.openai' in parts and rel.as_posix()!='dist/.openai/hosting.json':return False
 if p.name=='.dev.vars' or (p.name.startswith('.env.') and p.name!='.env.example') or p.name=='.env' or p.suffix.lower() in {'.key','.db','.sqlite','.pyc','.sqlbak'} or '.sqlite' in p.name.lower():return False
 if 'browser-failure' in p.name:return False
 if p.suffix.lower()=='.zip' and rel.as_posix()!='src/assets/mascots.zip':return False
 return (len(parts)==1 and (p.name in tops or p.name.startswith('UPDATE_LOG_v'))) or (len(parts)>1 and parts[0] in dirs)
files=sorted(p for folder in dirs for p in (R/folder).rglob('*') if p.is_file() and allowed(p))
files+=sorted(p for p in R.iterdir() if p.is_file() and allowed(p))
assert not any(p.suffix=='.sql' and not p.relative_to(R).as_posix().startswith(('drizzle/','deploy/standalone/drizzle/','deploy/cloudflare/migrations/')) for p in files)
secrets=json.loads((R/'.work/cloudflare-private/secrets.json').read_text(encoding='utf-8'))
secret_bytes=[str(v).encode() for v in secrets.values() if isinstance(v,str) and len(v)>=16]
secret_bytes.append((R/'.work/cloudflare-private/fish-client-secret.txt').read_text(encoding='utf-8').strip().encode())
lxns_secrets=json.loads((R/'.work/cloudflare-private/lxns79-secrets.json').read_text(encoding='utf-8'))
secret_bytes.extend(str(v).encode() for k,v in lxns_secrets.items() if k!='LXNS_CLIENT_ID' and len(str(v))>=16)
for p in files:
 data=p.read_bytes()
 assert not any(value in data for value in secret_bytes),'Private value present in '+str(p.relative_to(R))
manifest=[{'path':p.relative_to(R).as_posix(),'bytes':p.stat().st_size,'sha256':sha(p.read_bytes())} for p in files]
manifest_text=json.dumps({'version':'v79','runtimeSHA256':sha(runtime),'files':manifest},ensure_ascii=False,indent=2)
(R/'SOURCE_MANIFEST.json').write_text(manifest_text,encoding='utf-8')
def pack(name,entries,include_manifest=False):
 dest=release/name
 if dest.exists():raise RuntimeError('Refuse to overwrite an existing release: '+name)
 with zipfile.ZipFile(dest,'w',zipfile.ZIP_DEFLATED,compresslevel=6) as z:
  for p,arc in entries:
   assert '..' not in PurePosixPath(arc).parts and not PurePosixPath(arc).is_absolute()
   z.write(p,arc)
  if include_manifest:z.writestr('SOURCE_MANIFEST.json',manifest_text)
 with zipfile.ZipFile(dest) as z:
  assert z.testzip() is None
  assert not any(any(part in blocked for part in PurePosixPath(n).parts) or n.endswith(('.key','.sqlite','.db')) or n.endswith('/secrets.json') for n in z.namelist())
 return {'file':name,'bytes':dest.stat().st_size,'sha256':sha(dest.read_bytes())}
artifacts=[pack('CHUNI_RECORD_v79_complete.zip',[(p,p.relative_to(R).as_posix()) for p in files],True)]
cloud=[(p,p.relative_to(R/'deploy/cloudflare').as_posix()) for p in files if p.is_relative_to(R/'deploy/cloudflare')]
cloud += [(R/n,n) for n in ['VERSION.json','build-info.json','UPDATE_LOG_v79.md','DEPLOYMENT_STATUS.json']]
cloud += [(R/'docs/deployment/LXNS_v79.md','DEPLOYMENT.md')]
artifacts.append(pack('CHUNI_RECORD_v79_cloudflare.zip',cloud))
shutil.copy2(R/'UPDATE_LOG_v79.md',release/'UPDATE_LOG_v79.md')
(release/'SHA256SUMS_v79.txt').write_text(''.join(x['sha256']+'  '+x['file']+'\n' for x in artifacts),encoding='utf-8')
(R/'docs/validation/v79/packages.json').write_text(json.dumps({'privateValueScan':'PASS','databaseFilesExcluded':True,'runtimeParity':'PASS','artifacts':artifacts},indent=2),encoding='utf-8')
print(json.dumps(artifacts,indent=2))
