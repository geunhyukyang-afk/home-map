import sys,json,re,os,html,urllib.parse,zipfile,io
sys.path.insert(0,'auto/facts')
import collect as c
from pathlib import Path
O=Path('trial');O.mkdir(exist_ok=True)
def show(*t):print('@@',*t,flush=True)
def text(p):return re.sub(r'\s+',' ',html.unescape(re.sub(r'<script.*?</script>|<style.*?</style>|<[^>]+>',' ',p,flags=re.S)))
for pk,kind in (('15083298','fileData'),('15037485','fileData'),('15036719','fileData'),('15101155','openapi'),('15101154','openapi'),('15020786','openapi'),('15088924','fileData')):
    try:
        p=c.get(f'{c.PORTAL}/data/{pk}/{kind}.do',2).decode('utf-8','replace');t=text(p)
        show(pk,re.search(r'<title>(.*?)</title>',p,re.S)[1].strip()[:60],[t[m.start():m.start()+90] for m in re.finditer('이용허락범위|수정일 |심의유형|업데이트 주기|확장자',t)][:6])
        if kind=='fileData':
            u=re.search(r"fn_fileDataDown\('%s', '(uddi:[^']+)'"%pk,p)
            if not u:show(pk,'no file link');continue
            b=c.download(pk,u[1]);show(pk,len(b),b[:4])
            if b[:2]==b'PK':
                z=zipfile.ZipFile(io.BytesIO(b));show(pk,[(i.filename,i.file_size) for i in z.infolist()][:8]);b=z.read(z.infolist()[0])
            (O/f'{pk}.bin').write_bytes(b[:3000000])
            for enc in ('utf-8-sig','cp949'):
                try:show(pk,enc,b[:1500].decode(enc)[:700]);break
                except UnicodeDecodeError:pass
    except Exception as e:show(pk,kind,type(e).__name__,str(e)[:100])
