import sys,unittest
from pathlib import Path
sys.path.insert(0,str(Path(__file__).parent))
import course as C
AT={'4':[37.545,127.04,'food'],'1':[37.544,127.037,'date'],'2':[37.546,127.044,'date'],'9':[35.15,129.11,'date']}
part=lambda n,i,name:dict(subnum=str(n),subcontentid=i,subname=name)
class T(unittest.TestCase):
    def test_course(self):
        x=dict(contentid='7',title='성수  한 바퀴')
        self.assertEqual(C.course(x,[part(1,'2','온량'),part(0,'1','서울숲'),part(2,'4','옛 식당'),part(3,'3','점심식사(모름)')],AT),[7,'성수 한 바퀴',[[1,'서울숲',37.544,127.037,'date'],[2,'온량',37.546,127.044,'date']]])
        self.assertEqual(C.course(x,[part(0,'1','서울숲'),part(1,'3','모르는 곳')],AT),'자리 모름');self.assertEqual(C.course(x,[part(0,'1','서울숲'),part(1,'9','광안리')],AT),'멀리 흩어짐')
        self.assertEqual(C.course(x,[part(0,'1','서울숲')],AT),'장소 수');self.assertEqual(C.course(x,[{}],AT),'차례 없음')
    def test_pages(self):
        ask=lambda key,kind,page:(3,[{'n':page}]*(2 if page==1 else 1));self.assertEqual(len(C.pages('k','25',ask)),3)
    def test_merge(self):
        from datetime import datetime
        now=datetime(2026,12,27);L=[dict(contentid=str(i),title='c') for i in(1,2,3)];P=[part(0,'1','a'),part(1,'2','b')]
        doc,_=C.merge(dict(list=[[2,'옛것',[]],[9,'없어진 것',[]]]),L,[(L[0],P),(L[1],None)],AT,now)
        self.assertEqual([c[0] for c in doc['list']],[1,2]);self.assertEqual(doc['left'],[2,3]);again,_=C.merge(doc,L,[(L[1],P)],AT,now);self.assertEqual(again['left'],[3]);self.assertFalse(C.fresh(doc,now));self.assertTrue(C.fresh(dict(doc,left=[]),now));self.assertFalse(C.fresh({},now))
if __name__=='__main__':unittest.main()
