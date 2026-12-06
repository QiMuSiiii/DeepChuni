"""Build verified, size-limited public jacket thumbnails; never substitute another song's art."""
import concurrent.futures,hashlib,io,json,pathlib,threading,time
import requests
from PIL import Image,ImageOps
R=pathlib.Path(__file__).resolve().parent.parent
work=R/'.work/jackets90';work.mkdir(parents=True,exist_ok=True)
raw=work/'original';raw.mkdir(exist_ok=True)
out=R/'src/assets/jackets90';out.mkdir(parents=True,exist_ok=True)
wanted=json.loads((work/'wanted.json').read_text(encoding='utf8'))
index=json.loads((R/'src/jacket-index.json').read_text(encoding='utf8'))
preferred=set(map(int,index['segaFirst']))
local=threading.local();stop=threading.Event();started=time.monotonic()
Image.MAX_IMAGE_PIXELS=16_000_000
def session():
 if not hasattr(local,'session'):
  local.session=requests.Session();local.session.headers.update({'User-Agent':'DeepChuni-Public-Jacket-Asset-Build/90','Accept':'image/webp,image/png,image/jpeg'})
 return local.session
def build(song_id):
 if stop.is_set():return {'id':song_id,'error':'build stopped'}
 cached=work/f'{song_id}.json'
 if cached.exists():
  info=json.loads(cached.read_text(encoding='utf8'))
  if (out/(info['asset']+'.webp')).exists():return info
 urls=[f'https://assets2.lxns.net/chunithm/jacket/{song_id}.png']
 filename=index['files'].get(str(song_id))
 official='https://new.chunithm-net.com/chuni-mobile/html/mobile/img/'+filename if filename else None
 if official and song_id in preferred:urls.insert(0,official)
 elif official:urls.append(official)
 urls.append(f'https://assets.lxns.net/chunithm/jacket/{song_id}.png')
 errors=[]
 for url in urls:
  try:
   response=session().get(url,timeout=(4,7),stream=True)
   with response:
    if response.status_code!=200:errors.append(str(response.status_code));continue
    if not response.headers.get('Content-Type','').startswith('image/'):errors.append('non-image');continue
    data=bytearray()
    for chunk in response.iter_content(65536):
     data.extend(chunk)
     if len(data)>2*1024*1024:raise ValueError('image too large')
   original=bytes(data)
   with Image.open(io.BytesIO(original)) as source:
    source.load()
    if source.format not in ('PNG','JPEG','WEBP'):raise ValueError('unsupported image')
    image=ImageOps.exif_transpose(source).convert('RGBA')
    original_size=image.size
    if image.getchannel('A').getextrema()==(255,255):image=image.convert('RGB')
    image.thumbnail((256,256),Image.Resampling.LANCZOS)
    buffer=io.BytesIO();image.save(buffer,'WEBP',quality=82,method=5)
    encoded=buffer.getvalue();digest=hashlib.sha256(encoded).hexdigest()
    (out/(digest+'.webp')).write_bytes(encoded)
    (raw/(str(song_id)+'.image')).write_bytes(original)
    info={'id':song_id,'asset':digest,'bytes':len(encoded),'width':image.width,'height':image.height,'source':url,'originalBytes':len(original),'originalWidth':original_size[0],'originalHeight':original_size[1]}
    cached.write_text(json.dumps(info,ensure_ascii=False)+'\n',encoding='utf8')
    return info
  except requests.exceptions.SSLError:
   stop.set();return {'id':song_id,'error':'TLS verification failed; no verification bypass attempted'}
  except Exception as e:errors.append(type(e).__name__)
 return {'id':song_id,'error':','.join(errors)}
results=[]
with concurrent.futures.ThreadPoolExecutor(max_workers=6) as executor:
 for future in concurrent.futures.as_completed([executor.submit(build,i) for i in wanted['ids']]):
  results.append(future.result())
  if len(results)%100==0:print(json.dumps({'done':len(results),'total':len(wanted['ids']),'ready':sum('asset' in x for x in results),'seconds':round(time.monotonic()-started)}),flush=True)
assert not stop.is_set(),'Public image download TLS verification failed'
successful=sorted((r for r in results if 'asset'in r),key=lambda r:r['id'])
missing=sorted((r for r in results if 'asset'not in r),key=lambda r:r['id'])
manifest={'version':'jackets90','maxDimension':256,'format':'image/webp','files':{str(r['id']):{k:r[k] for k in ['asset','bytes','width','height']} for r in successful}}
(R/'src/jacket-thumbs90.json').write_text(json.dumps(manifest,ensure_ascii=False,separators=(',',':'))+'\n',encoding='utf8')
(R/'src/jacket-thumbs90.sources.json').write_text(json.dumps({'purpose':'Public original game jacket provenance; resized only, no AI art','files':successful},ensure_ascii=False,indent=2)+'\n',encoding='utf8')
summary={'wanted':len(wanted['ids']),'ready':len(successful),'uniqueAssets':len(set(r['asset'] for r in successful)),'originalBytes':sum(r['originalBytes'] for r in successful),'thumbnailBytes':sum(r['bytes'] for r in successful),'missing':missing,'catalogs':wanted['catalogs'],'maxDimension':256,'seconds':round(time.monotonic()-started)}
(R/'docs/validation/v90').mkdir(parents=True,exist_ok=True)
(R/'docs/validation/v90/jacket-assets.json').write_text(json.dumps(summary,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
print(json.dumps(summary,ensure_ascii=False),flush=True)
