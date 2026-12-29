import csv,json,os,sys,tempfile,unittest
from pathlib import Path
sys.path.insert(0,str(Path(__file__).parent))
import eat

HEAD=['영업상태명','사업장명','업태구분명','도로명주소','지번주소','좌표정보(X)','좌표정보(Y)','인허가일자','데이터갱신시점','전화번호']
class Straight:
    def transform(self,x,y):return x,y
class Eat(unittest.TestCase):
    def test_split(self):
        s=eat.split
        self.assertEqual(s('경기도 성남시 수정구 산성대로 123, 1층 (신흥동)'),('경기 성남시 수정구','산성대로','123'))
        self.assertEqual(s('경기도 남양주시 화도읍 경춘로 1991-1'),('경기 남양주시','화도읍 경춘로','1991-1'))
        self.assertEqual(s('세종특별자치시 나성로 38 (나성동)'),('세종','나성로','38'))
        self.assertEqual(s('서울특별시 성동구 왕십리로 지하 300 (행당동)'),('서울 성동구','왕십리로 지하','300'))
        self.assertEqual(s('경기도 성남시 분당구 판교역로146번길 20, 지하1층'),('경기 성남시 분당구','판교역로146번길','20'))
        self.assertEqual(s('충청북도 청주시 상당구 용암동 1590번지 1층'),('충북 청주시 상당구','용암동','1590'))
        for bad in ('','경기도 성남시','성남시 수정구 산성대로 1',None):self.assertIsNone(s(bad))
    def test_why(self):
        for n in ('(주)한빛 구내식당','성남초등학교','푸드트럭 달려','아레나PC방','코인노래연습장','GS25 신흥점','씨유 모란점'):self.assertTrue(eat.why('기타',n),n)
        for n in ('노래하는 갈비','커피 cute','피시앤칩스','대학교앞분식','만화경','스쿨푸드','본도시락 모란점'):self.assertEqual(eat.why('한식',n),'',n)
        self.assertTrue(eat.why('편의점','아무개'));self.assertTrue(eat.why('한식','123'))
    def test_kind(self):
        k=eat.kind
        self.assertEqual([k('한식','모란갈비'),k('한식','카페 봄'),k('기타','스타벅스 성남시청점'),k('경양식','카페식당'),k('다방','약속다방'),k('처음 보는 업태','무엇'),k('한식','본죽앤비빔밥카페'),k('기타 휴게음식점','베스킨라빈스'),k('호프/통닭','비비큐 정자점')],['h','a','a','w','a','e','h','d','k'])
        self.assertTrue(all(v in 'hcjbwskfngdeat' for v in eat.KIND.values()))
        js=(Path(__file__).parents[2]/'app/shop-base.js').read_text()
        for c in set(eat.KIND.values())|{'e'}:self.assertIn(f" {c}: '",js)
    def make(self,rows):
        d=tempfile.mkdtemp();p=d+'/a.csv'
        with open(p,'w',encoding='cp949',newline='') as f:w=csv.writer(f);w.writerow(HEAD);w.writerows(rows)
        return p
    def test_read(self):
        A='경기도 성남시 수정구 산성대로 %s (신흥동)';J='경기도 성남시 수정구 신흥동 %s';D='2026-12-26 01:00:00'
        p=self.make([['영업/정상','(주)모란갈비','한식',A%'1',J%'1','127.10','37.40','20200101',D,'031-111-2222'],
            ['폐업','옛집','한식',A%'2',J%'2','127.11','37.41','19990101',D,''],
            ['영업/정상','새집','한식',A%'2',J%'2','','','20230101',D,''],
            ['영업/정상','자리없음','한식',A%'9',J%'9','','','20230101',D,''],
            ['영업/정상','모란갈비','기타 휴게음식점',A%'1',J%'1','127.10','37.40','20210101',D,'']])
        rows,lots,last,n=eat.read(p);self.assertEqual(last,'2026-12-26');self.assertEqual(n['영업'],4)
        good=eat.once(eat.settle(rows,lots,n,Straight()),n)
        self.assertEqual(sorted(r[0] for r in good),['모란갈비','새집'])   # 폐업은 빠지고, 좌표는 같은 주소에서 얻고, 두 번 받은 허가는 하나
        t=eat.tiles(good,n);self.assertNotIn('031',json.dumps(t))
        self.assertEqual(t['1870_6355'],{'경기 성남시 수정구':{'산성대로':[['모란갈비',0,0,'h','1'],['새집',1000,1000,'h','2']]}})
    def test_far(self):
        import collections
        a=('경기 성남시 수정구','산성대로','1');n=collections.Counter()
        rows=[(f'가게{i}','한식','2020',a,127.1,37.4,'동') for i in range(6)]+[('엉뚱한 자리','한식','2020',a,129.0,35.1,'동')]
        self.assertEqual(len(eat.settle(rows,{},n,Straight())),6);self.assertEqual(n['뺌 자리가 주소와 다름'],1)
    def test_columns(self):
        d=tempfile.mkdtemp();Path(d+'/b.csv').write_text('가,나\n1,2\n',encoding='cp949')
        with self.assertRaises(RuntimeError):eat.read(d+'/b.csv')
    def test_keep(self):
        # 새로 받은 수가 확 줄면 앞의 자료를 건드리지 않는다.
        old=(eat.OUT,eat.download,eat.turner)
        try:
            eat.OUT=Path(tempfile.mkdtemp());p=self.make([['영업/정상','하나','한식','경기도 성남시 수정구 산성대로 1','','127.1','37.4','2020','2026-12-26','']])
            eat.download=lambda s,to:p;eat.turner=Straight
            (eat.OUT/'index.json').write_text(json.dumps(dict(rule=eat.RULE,gotOn='2026-01-01',total=700000)));(eat.OUT/'1_1.json').write_text('{}')
            with self.assertRaises(RuntimeError):eat.main()
            self.assertTrue((eat.OUT/'1_1.json').exists())
        finally:eat.OUT,eat.download,eat.turner=old
if __name__=='__main__':unittest.main()
