import json,os,tempfile,unittest
from datetime import datetime
from pathlib import Path
import hist

def xml(code,ym,rows):
    items=''.join(f'<item><sggCd>{code}</sggCd><aptNm>{n}</aptNm><umdNm>가동</umdNm><jibun>1</jibun><dealYear>{ym[:4]}</dealYear><dealMonth>{int(ym[4:])}</dealMonth><dealDay>{d}</dealDay><dealAmount>{p}</dealAmount><excluUseAr>84.90</excluUseAr><floor>{f}</floor><buildYear>2000</buildYear><cdealType>{c}</cdealType><dealingGbn>{g}</dealingGbn></item>' for n,d,p,f,c,g in rows)
    return f'<response><header><resultCode>000</resultCode></header><body><items>{items}</items><numOfRows>1000</numOfRows><pageNo>1</pageNo><totalCount>{len(rows)}</totalCount></body></response>'

class Hist(unittest.TestCase):
    def setUp(self):
        self.home=os.getcwd();self.tmp=tempfile.TemporaryDirectory();os.chdir(self.tmp.name)
        self.now=datetime(2022,2,10,tzinfo=hist.KST)
    def tearDown(self):os.chdir(self.home);self.tmp.cleanup()
    def put(self,folder,ym,rows=()):
        p=Path(folder)/f'11111-{ym}.xml';p.parent.mkdir(parents=True,exist_ok=True);p.write_text(xml('11111',ym,rows));return p
    def test_cancelled_sales_are_left_out_and_direct_ones_marked(self):
        p=self.put('auto/h/x','202101',[('한빛',3,'10,000',5,'',''),('한빛',2,'9,000',1,'',"직거래"),('한빛',4,'99,000',5,'O','')])
        self.assertEqual(hist.table([p]),{'가동|1|한빛':{'84.9':[[102,1,9000,1],[103,5,10000]]}})
    def test_year_is_published_only_when_every_month_is_there(self):
        for m in range(1,12):self.put('auto/h/x',f'2021{m:02}')
        done={};self.assertEqual(hist.publish({'11111':0},self.now,done,0)[0],0)
        self.assertEqual([p.stem for p in hist.plan({'11111':0},self.now,{})],['11111-202112'])
        self.put('auto/x','202112',[('한빛',3,'10,000',5,'','')])
        self.assertEqual(hist.publish({'11111':0},self.now,done,0)[0],1);self.assertEqual(done,{'2021':['11111']})
        self.assertIn('가동|1|한빛',json.loads(Path('app/hist/2021/11111.json').read_text()))
        self.assertEqual(list(hist.plan({'11111':0},self.now,done)),[])
    def test_last_year_takes_late_reports_until_march(self):
        for m in range(1,13):self.put('auto/x',f'2021{m:02}')
        done={};made,stamp=hist.publish({'11111':0},datetime(2022,1,2,tzinfo=hist.KST),done,0)
        self.assertEqual((made,done),(1,{'2021':['11111']}))
        self.put('auto/x','202112',[('한빛',30,'10,000',5,'','')])
        self.assertEqual(hist.publish({'11111':0},datetime(2022,1,3,tzinfo=hist.KST),done,stamp)[0],0)
        self.assertEqual(hist.publish({'11111':0},datetime(2022,1,20,tzinfo=hist.KST),done,stamp)[0],1)
        self.assertIn('가동|1|한빛',json.loads(Path('app/hist/2021/11111.json').read_text()))
        self.assertEqual(hist.publish({'11111':0},datetime(2022,4,1,tzinfo=hist.KST),done,0)[0],0)
    def test_limit_stops_the_run(self):
        def request(p,page):raise hist.ProviderError('호출 한도')
        counts,why=hist.fetch([Path(f'auto/h/x/11111-2021{m:02}.xml') for m in range(1,13)],request,60)
        self.assertEqual(counts['ok'],0);self.assertGreater(counts['pending'],0);self.assertTrue(why)

if __name__=='__main__':unittest.main()
