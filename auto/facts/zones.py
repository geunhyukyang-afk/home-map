"""Which published elementary-school zones contain a complex. A point in several shared zones keeps them all."""
import struct,zipfile

def tables(path):
    with zipfile.ZipFile(path) as z:
        part={n.rsplit('.',1)[-1].lower():n for n in z.namelist()}
        return z.read(part['prj']).decode(),z.read(part['dbf']),z.read(part['shp'])

def records(d):
    n,h,size=struct.unpack('<IHH',d[4:12]);fields=[];p=32
    while d[p]!=13:fields.append((d[p:p+11].split(b'\0')[0].decode(),d[p+16]));p+=32
    for i in range(n):
        x=d[h+i*size+1:h+(i+1)*size];q=0;row={}
        for f,w in fields:row[f]=x[q:q+w].decode('cp949').strip();q+=w
        yield row

def shapes(b):
    """Yield each record as a list of rings."""
    p=100
    while p<len(b):
        words=struct.unpack('>i',b[p+4:p+8])[0];q=p+8;kind=struct.unpack('<i',b[q:q+4])[0]
        if kind==0:yield []
        elif kind in (5,15,25):
            parts,points=struct.unpack('<2i',b[q+36:q+44]);start=list(struct.unpack(f'<{parts}i',b[q+44:q+44+4*parts]))+[points]
            o=q+44+4*parts;xy=struct.unpack(f'<{2*points}d',b[o:o+16*points])
            yield [list(zip(xy[2*a:2*c:2],xy[2*a+1:2*c:2])) for a,c in zip(start,start[1:])]
        else:raise ValueError('shape kind')
        p+=8+2*words

def inside(rings,x,y):
    """Even-odd rule over all rings, so holes stay out."""
    hit=False
    for ring in rings:
        for (x1,y1),(x2,y2) in zip(ring,ring[1:]):
            if (y1>y)!=(y2>y) and x<(x2-x1)*(y-y1)/(y2-y1)+x1:hit=not hit
    return hit

def assign(points,path,project):
    """points: {id: (lat, lon)} -> {id: [[zone name, shared?], …]}"""
    prj,dbf,shp=tables(path)
    if 'Central_Meridian",127.0' not in prj or 'False_Northing",600000.0' not in prj or 'GRS_1980' not in prj:raise ValueError('projection changed')
    recs=list(records(dbf));geo=list(shapes(shp))
    if len(recs)!=len(geo) or not recs:raise ValueError('zone file layout')
    size=2000;grid={};boxes=[]
    for i,rings in enumerate(geo):
        xs=[p[0] for r in rings for p in r];ys=[p[1] for r in rings for p in r]
        boxes.append((min(xs),min(ys),max(xs),max(ys)) if xs else None)
        if xs:
            for gx in range(int(min(xs)//size),int(max(xs)//size)+1):
                for gy in range(int(min(ys)//size),int(max(ys)//size)+1):grid.setdefault((gx,gy),[]).append(i)
    out={}
    for k,(lat,lon) in points.items():
        x,y=project(lon,lat);found=set()
        for i in grid.get((int(x//size),int(y//size)),()):
            a,b,c,d=boxes[i]
            if a<=x<=c and b<=y<=d and inside(geo[i],x,y):found.add((recs[i]['HAKGUDO_GB']=='1',recs[i]['HAKGUDO_NM']))
        if found:out[k]=[[n,int(s)] for s,n in sorted(found)]
    return out,max(r['BASE_DT'] for r in recs),len(recs)

def central_belt():
    """EPSG:5186, the projection named in the file."""
    from pyproj import Transformer
    return Transformer.from_crs(4326,5186,always_xy=True).transform
