import os,xml.etree.ElementTree as ET
from pathlib import Path
def parse(data):
 root=ET.fromstring(data)
 if root.findtext('.//resultCode') not in ('00','000','0000'):raise ValueError('API status')
 n=int(root.findtext('.//totalCount'))
 if n<0:raise ValueError('totalCount')
 return root,n,root.findall('.//item')
def complete(path):
 try:
  _,n,items=parse(Path(path).read_bytes())
  return n==len(items)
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
 tmp.write_bytes(ET.tostring(root,encoding='utf-8') if page>1 else (data.encode('utf-8') if isinstance(data,str) else data))
 if not complete(tmp):raise ValueError('recheck')
 os.replace(tmp,path)
