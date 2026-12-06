"""Cache the actual image titles from the documented LXNS public asset host.
Requires Pillow for WebP encoding; the artwork is not redrawn.
"""
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
import io, json, urllib.request
root=Path(__file__).resolve().parents[1]; source=root/'src/profile-trophies.json'; data=json.loads(source.read_text()); directory=root/'src/assets/trophies'; directory.mkdir(exist_ok=True)
manifest=json.loads((root/'src/theme-assets.json').read_text())
def load(t):
    key='trophy-'+str(t['id']); path=directory/(key+'.webp'); url='https://assets2.lxns.net/chunithm/trophy/'+str(t['id'])+'.png'
    try:
        if not path.exists():
            with urllib.request.urlopen(url,timeout=20) as response: raw=response.read()
            Image.open(io.BytesIO(raw)).convert('RGBA').save(path,'WEBP',lossless=True,method=6)
        return t,key,path.stat().st_size
    except Exception as error:
        print('Remote fallback',t['id'],type(error).__name__); return t,None,0
total=0
with ThreadPoolExecutor(max_workers=2) as executor:
    for t,key,size in executor.map(load,data['trophies']):
        if key:
            t['art']=key; manifest[key]={'file':'trophies/'+key+'.webp','type':'image/webp'}; total+=size
source.write_text(json.dumps(data,ensure_ascii=False,separators=(',',':'))+'\n');(root/'src/theme-assets.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n')
print('Bundled',sum('art' in t for t in data['trophies']),'title images;',total,'bytes')
