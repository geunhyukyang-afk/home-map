"""python3 -m unittest auto/facts/test_juso.py"""
import sys,unittest
from pathlib import Path
sys.path.insert(0,str(Path(__file__).parent))
import juso

def row(**k):return dict(dict(siNm='전라남도',sggNm='영광군',emdNm='영광읍',liNm='백학리',admCd='4687025021',rnMgtSn='1',udrtYn='0',buldMnnm='5',buldSlno='0',mtYn='0',lnbrMnnm='393',lnbrSlno='0'),**k)
turn=lambda x,y:(y,x)
class Juso(unittest.TestCase):
    def test_only_the_same_lot_in_one_area(self):
        self.assertEqual(len(juso.on_lot([row(),row(lnbrSlno='1'),row(mtYn='1')],'영광 백학리','393')),1)
        self.assertEqual(juso.on_lot([row(),row(admCd='1')],'영광 백학리','393'),[])
        self.assertEqual(juso.on_lot([row(emdNm='묘량면',liNm='영양리')],'영광 백학리','393'),[])
        self.assertEqual(len(juso.on_lot([row(mtYn='1',lnbrMnnm='3',lnbrSlno='2')],'영광 백학리','산 3-2')),1)
    def test_buildings_must_sit_together(self):
        two=[row(),row(buldMnnm='7')];at={'5':(126.5,35.28),'7':(126.501,35.28)}
        spot=lambda q:[dict(zip(('entX','entY'),map(str,at[q['buldMnnm']])))]
        self.assertEqual(juso.point('영광 백학리','393',lambda k:two,spot,turn),(35.28,126.501))
        at['7']=(126.6,35.28);self.assertIsNone(juso.point('영광 백학리','393',lambda k:two,spot,turn))
        self.assertIsNone(juso.point('영광 백학리','393',lambda k:[],spot,turn))
    def test_asks_only_what_is_left_and_remembers_misses(self):
        E=[dict(sg='1',rg='영광 백학리',jb='393',ll=[1,2]),dict(sg='1',rg='영광 백학리',jb='9',ll=[1,2]),dict(sg='1',rg='영광 백학리',jb='7',ll=[1,2],spot=1)];n=[]
        def ask(url,**q):n.append(q);return ([row()] if q['keyword'].endswith(' 393') else []) if url==juso.FIND else [dict(entX='126.5',entY='35.28')]
        have={};self.assertEqual(juso.gather(E,have,'a','b',wait=0,ask=ask,turn=turn),2);self.assertEqual(have,{'1':{'백학리':{'393':[35.28,126.5],'9':0}}})
        self.assertEqual([q['confmKey'] for q in n],['a','b','a']);self.assertEqual(juso.gather(E,have,'a','b',wait=0,ask=ask,turn=turn),0)
if __name__=='__main__':unittest.main()
