import json,os,sys,tempfile,unittest
import xml.etree.ElementTree as ET
from pathlib import Path
from unittest import mock
sys.path.insert(0,str(Path(__file__).parent))
import shows

def db(**k):
    d=dict(mt20id='PF1',mt10id='FC1',prfnm='달빛 다리 [서울]',prfpdfrom='2026.12.01',prfpdto='2027.02.28',fcltynm='별빛극장 (별빛극장)',prfruntime='1시간 40분',prfage='만 12세 이상',pcseguidance='R석 60,000원, S석 40,000원',prfstate='공연중',child='N',dtguidance='화요일 ~ 금요일(20:00), 토요일(14:00,18:00), HOL(14:00)');d.update(k)
    return '<db>'+''.join(f'<{a}>{b}</{a}>' for a,b in d.items())+'</db>'
x=lambda **k:ET.fromstring(db(**k))

class T(unittest.TestCase):
    def test_times(self):
        T=shows.times('화요일 ~ 금요일(20:00), 토요일(14:00,18:00), HOL(14:00)')
        self.assertEqual(T[0:3],[[],[],[1200]]);self.assertEqual(T[5:],[[1200],[840,1080],[840]])
        self.assertEqual(shows.times('토요일 ~ 일요일(15:00)')[0],[900]);self.assertEqual(shows.times('금요일(20:00), 금요일(16:00)')[5],[960,1200])
        for bad in ('','미정','화요일(저녁)','화요일(20:00) 외 문의','HOL ~ 월요일(14:00)','화요일(03:00)'):self.assertIsNone(shows.times(bad),bad)
    def test_mins_won(self):
        self.assertEqual([shows.mins(v) for v in('1시간 40분','90분','2시간','','10시간')],[100,90,120,0,0])
        self.assertEqual([shows.won(v) for v in('R석 60,000원, S석 40,000원','전석무료','전석 30000원','')],[[40000,60000],[0,0],[30000,30000],None])
    def test_hall(self):
        self.assertEqual([shows.hall(v) for v in('블루스퀘어 (구. 블루스퀘어(신한카드홀))','블루스퀘어 )','별빛극장','')],['블루스퀘어','블루스퀘어','별빛극장',''])
    def test_show(self):
        r=shows.show(x(),'연극');self.assertEqual(r[:6],['PF1','달빛 다리','연극','별빛극장','2026-12-01','2027-02-28']);self.assertEqual(r[7:],[100,40000,60000])
        for k,w in ((dict(child='Y'),'어린이 공연'),(dict(prfage='만 19세 이상'),'어른만 보는 공연'),(dict(dtguidance='미정'),'시각을 읽지 못함'),(dict(prfruntime=''),'걸리는 시간 없음'),(dict(prfstate='공연완료'),'끝남')):self.assertEqual(shows.show(x(**k),'연극'),w)
    def test_no_key_and_run(self):
        with tempfile.TemporaryDirectory() as d,mock.patch.object(shows,'OUT',Path(d)/'show'),mock.patch.object(shows,'SEEN',Path(d)/'s.json'):
            with mock.patch.dict(os.environ,{'KOPIS_KEY':''}):shows.main();self.assertFalse(shows.OUT.exists())
            def call(key,path,q=None):
                if path=='pblprfr':return ET.fromstring('<dbs>'+''.join(f'<db><mt20id>PF{q["shcate"]}{n}</mt20id></db>' for n in range(40))+'</dbs>')
                if path=='boxoffice':raise ConnectionError('x')
                if path.startswith('prfplc/'):return ET.fromstring('<dbs><db><la>37.58</la><lo>127.0</lo></db></dbs>')
                return ET.fromstring('<dbs>'+db(mt20id='PF'+str(abs(hash(path))),prfpdfrom='2020.01.01',prfpdto='2099.01.01')+'</dbs>')
            with mock.patch.dict(os.environ,{'KOPIS_KEY':'k'}),mock.patch.object(shows,'call',call):shows.main()
            # 시간이 다 되면 새로 묻지 않고, 받아 둔 것으로 그날 자료를 낸다.
            asks=[]
            with mock.patch.dict(os.environ,{'KOPIS_KEY':'k'}),mock.patch.object(shows,'LONG',-1),mock.patch.object(shows,'AGAIN',-9),mock.patch.object(shows,'call',lambda k,p,q=None:(asks.append(p),call(k,p,q))[1]):shows.main()
            self.assertFalse([p for p in asks if p.startswith('pblprfr/')])
            I=json.loads((shows.OUT/'index.json').read_text());self.assertEqual((I['total'],I['cells']),(120,['375_1270']));self.assertIn('www.kopis.or.kr',I['source'])
            r=json.loads((shows.OUT/'375_1270.json').read_text())[0];self.assertEqual(len(r),13);self.assertEqual(r[-3:],[0,37.58,127.0])
if __name__=='__main__':unittest.main()
