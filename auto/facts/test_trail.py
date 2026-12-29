import json,tempfile,unittest
from pathlib import Path
import trail

class Trail(unittest.TestCase):
    def test_kinds(self):
        T=trail.trail
        self.assertTrue(T({'highway':'path'}))
        self.assertTrue(T({'highway':'footway','sac_scale':'hiking'}))
        self.assertTrue(T({'highway':'steps'},True))
        for t in({'highway':'footway'},{'highway':'path','footway':'sidewalk'},{'highway':'path','access':'private'},{'highway':'path','bicycle':'designated'},{'highway':'residential'},{'highway':'path','surface':'asphalt'}):self.assertFalse(T(t),t)
        self.assertEqual([trail.level({'sac_scale':x}) for x in('hiking','mountain_hiking','alpine_hiking','')],[1,2,3,0])
    def test_tiles_join_without_gap(self):
        got=trail.tiles([(2,'북한산',[(37.6612,126.985),(37.6618,127.005),(37.6699,127.011)])])
        self.assertEqual(sorted(got),[(376,1269),(376,1270)])
        ends=[]
        for (i,j),L in got.items():
            for lv,n,d in L:
                self.assertEqual((lv,n),(2,'북한산'));y,x=i*trail.T+d[0],j*trail.T+d[1];P=[(y,x)]
                for a,b in zip(d[2::2],d[3::2]):y+=a;x+=b;P.append((y,x))
                ends+=[P[0],P[-1]]
        self.assertEqual(len(set(ends)),3)
    def test_thin(self):
        P=[(3766000,12700000),(3766010,12700010),(3766020,12700020),(3766020,12700120)]
        self.assertEqual(trail.thin(P),[P[0],P[2],P[3]])
    def test_read(self):
        try:import osmium
        except ImportError:self.skipTest('osmium')
        x='<osm version="0.6">'+''.join(f'<node id="{i}" version="1" lat="{37.6+i/1000}" lon="127.0"/>' for i in range(1,5))+'<way id="1" version="1"><nd ref="1"/><nd ref="2"/><tag k="highway" v="footway"/></way><way id="2" version="1"><nd ref="2"/><nd ref="3"/><tag k="highway" v="path"/><tag k="sac_scale" v="hiking"/></way><way id="3" version="1"><nd ref="3"/><nd ref="4"/><tag k="highway" v="footway"/></way><relation id="9" version="1"><member type="way" ref="1" role=""/><tag k="type" v="route"/><tag k="route" v="hiking"/><tag k="name" v="둘레길"/></relation></osm>'
        with tempfile.TemporaryDirectory() as d:
            f=Path(d)/'a.osm';f.write_text(x)
            self.assertEqual([(a,b,len(c)) for a,b,c in trail.read(str(f))],[(0,'둘레길',2),(1,'',2)])

if __name__=='__main__':unittest.main()
