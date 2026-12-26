from pathlib import Path as P
import zipfile,re
def inline(name):return re.sub(r'^import .*?;','',P(name).read_text(),flags=re.M).replace('export ','')
src='\n'.join(inline(x) for x in ['src/book.mjs','src/audit.mjs','src/city.mjs','web/worker.js'])
page=P('web/index.html').read_text().replace('/*ENGINE*/',src).replace('/*UI*/',inline('web/ui.js'))
dest=P('dist/civilization-engine');dest.mkdir(exist_ok=True,parents=True)
(dest/'index.html').write_text(page)
(dest/'.nojekyll').write_text('')
(dest/'NOTICE.txt').write_text(P('NOTICE.txt').read_text())
with zipfile.ZipFile('dist/Civilization-Preview.zip','w') as z:
 for f in sorted(dest.iterdir()):
  assert f.name in ['.nojekyll','index.html','NOTICE.txt']
  z.writestr(zipfile.ZipInfo(f.name,(2026,12,27,0,0,0)),f.read_bytes(),compress_type=zipfile.ZIP_DEFLATED)
