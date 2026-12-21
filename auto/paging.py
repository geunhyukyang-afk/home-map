import os,xml.etree.ElementTree as ET
from pathlib import Path
from datetime import date
from math import isfinite
import re

class ProviderError(ValueError):
 """A definitive response that will not improve on an immediate retry."""

def validate_trades(path,rows):
 # A valid page count alone cannot identify the requested batch.
 p=Path(path)
 if p.parent.name not in ('x','xv'):return
 district,month=p.stem.split('-')
 name='aptNm' if p.parent.name=='x' else 'mhouseNm'
 for row in rows:
  def val(k):return (row.findtext(k) or '').strip()
  if val('sggCd')!=district:raise ValueError('district mismatch')
  if val('cdealDay') or val('cdealType'):continue
  if not val(name) or not val('umdNm'):raise ValueError('missing building or town')
  try:
   dt=date(int(val('dealYear')),int(val('dealMonth')),int(val('dealDay')))
   if not re.fullmatch(r'[0-9]+|[0-9]{1,3}(?:,[0-9]{3})+',val('dealAmount')):raise ValueError
   if not re.fullmatch(r'[0-9]+(?:[.][0-9]+)?',val('excluUseAr')):raise ValueError
   price=int(val('dealAmount').replace(',',''))
   area=float(val('excluUseAr'))
   int(val('floor') or 0);int(val('buildYear') or 0)
  except (ValueError,OverflowError):raise ValueError('invalid transaction') from None
  if dt.strftime('%Y%m')!=month or price<=0 or not isfinite(area) or area<=0:
   raise ValueError('invalid transaction period, amount or area')

def parse(data):
 root=ET.fromstring(data)
 code=(root.findtext('.//returnReasonCode') or root.findtext('.//resultCode') or '').strip()
 if code in ('20','21','30','31','32','33'):raise ProviderError('접근 거부 · 인증키와 승인 상태 확인')
 if code=='22':raise ProviderError('호출 한도 확인')
 if (root.findtext('.//resultCode') or '').strip() not in ('00','000','0000'):raise ValueError('API status')
 n=int(root.findtext('.//totalCount'))
 if n<0:raise ValueError('totalCount')
 return root,n,root.findall('.//item')
def complete(path,*,target=None):
 try:
  _,n,items=parse(Path(path).read_bytes())
  if n!=len(items):return False
  validate_trades(target or path,items)
  return True
 except (ValueError,TypeError,OSError,ET.ParseError):return False
def collect(request,path):
 data=request(1)
 root,n,items=parse(data)
 if root.findtext('.//pageNo','1')!='1':raise ValueError('first page')
 def signature(rows):
  return tuple(ET.tostring(row, encoding='unicode').strip() for row in rows)
 seen={signature(items)}
 count=len(items);page=1
 while count<n:
  if count==0:raise ValueError('empty')
  page+=1
  r,total,more=parse(request(page))
  if total!=n or not more or r.findtext('.//pageNo')!=str(page):raise ValueError('paging')
  marker=signature(more)
  if marker in seen:raise ValueError('repeated full page')
  seen.add(marker)
  root.find('.//items').extend(more);count+=len(more)
 if count!=n:raise ValueError('incomplete')
 tmp=Path(str(path)+'.tmp')
 try:
  tmp.write_bytes(ET.tostring(root,encoding='utf-8') if page>1 else (data.encode('utf-8') if isinstance(data,str) else data))
  if not complete(tmp,target=path):raise ValueError('recheck')
  os.replace(tmp,path)
 finally:
  tmp.unlink(missing_ok=True)
