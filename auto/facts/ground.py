"""Height of the bare ground around every published home, once, from the Copernicus surface model (GLO-30, 2011-2015).
Produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under
COPERNICUS by the European Union and ESA; all rights reserved. The organisations in charge of the Copernicus programme
do not incur any liability for any use of the Copernicus WorldDEM-30.
The model shows roofs, so bumps narrower than 200 m are cut off. The ground hardly changes: this is run by hand, and
only ground.zip is used every day (climb.py).
usage: ground.py folder-with-tiles [app folder]   (needs numpy, scipy, pillow)"""
import math,sys,zipfile
from pathlib import Path

STEP=1800        # cells in a degree, about 60 m
BLOCK=180        # cells in a block of a tenth of a degree
KEEP=2400        # metres around a home that are kept
NAME='Copernicus_DSM_COG_10_N{:02d}_00_E{:03d}_00_DEM.tif'

def tile(job):
    """[(block name, bytes)] of one square degree."""
    import numpy as np
    from PIL import Image
    from scipy import ndimage as N
    f,y,x,near=job;Image.MAX_IMAGE_PIXELS=None;out=[]
    raw=np.array(Image.open(f)).astype('f4')
    g=N.uniform_filter(N.grey_opening(N.median_filter(raw,3),size=(7,7)),3)
    # Row 0 is the south edge here, so that a cell number grows with the latitude.
    g=g[::-1][:3600,:3600].reshape(STEP,2,STEP,2).mean(axis=(1,3))
    mark=np.ones((STEP,STEP),bool)
    for a,b in near:mark[min(STEP-1,max(0,int((a-y)*STEP))),min(STEP-1,max(0,int((b-x)*STEP)))]=False
    keep=N.distance_transform_edt(mark,sampling=(111320/STEP,111320*math.cos(math.radians(y+.5))/STEP))<=KEEP
    v=np.where(keep,np.round(g*2)+1,0).clip(0,32767).astype('<i4')   # half metres, 0 = not kept
    for i in range(0,STEP,BLOCK):
        for j in range(0,STEP,BLOCK):
            q=v[i:i+BLOCK,j:j+BLOCK]
            if q.any():out.append((f'{y*10+i//BLOCK}_{x*10+j//BLOCK}',np.diff(q,axis=1,prepend=0).astype('<i2').tobytes()))
    return out

def main(folder,app):
    from multiprocessing import Pool
    sys.path.insert(0,str(Path(__file__).parent));import walk
    tiles={};jobs=[]
    for a,b in walk.places(app):tiles.setdefault((math.floor(a),math.floor(b)),[]).append((a,b))
    # The neighbours are needed too, where a home stands close to the edge.
    for y,x in sorted({(y+i,x+j) for y,x in tiles for i in(-1,0,1) for j in(-1,0,1)}):
        f=Path(folder)/NAME.format(y,x)
        near=[(a,b) for i in(-1,0,1) for j in(-1,0,1) for a,b in tiles.get((y+i,x+j),()) if y-.03<a<y+1.03 and x-.03<b<x+1.03]
        if near and f.exists():jobs.append((f,y,x,near))
        elif (y,x) in tiles:sys.exit(f'no tile for {y},{x}')
    n=0
    with Pool(4) as pool,zipfile.ZipFile(Path(__file__).with_name('ground.zip'),'w',zipfile.ZIP_DEFLATED,compresslevel=9) as out:
        for L in pool.imap(tile,jobs):
            for k,v in L:out.writestr(zipfile.ZipInfo(k),v,zipfile.ZIP_DEFLATED,9);n+=1
    print(n,'blocks')

if __name__=='__main__':main(sys.argv[1],Path(sys.argv[2] if len(sys.argv)>2 else 'app'))
