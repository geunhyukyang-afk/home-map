import contextlib,io,json,tempfile,unittest
from datetime import datetime
from pathlib import Path
import offi
from paging import ProviderError
NOW=datetime(2026,12,23,22,0,tzinfo=offi.KST);CODES={'11110':['서울특별시','종로구'],'41135':['경기도','성남시 분당구']}
def row(code,month,**kw):
    d=dict(sggCd=code,umdNm='가동',jibun='1-2',offiNm='가 & 나',excluUseAr='29.9',dealAmount='21,500',dealYear=month[:4],dealMonth=int(month[4:]),dealDay=3,floor=7,buildYear=2015,cdealType='',cdealDay='',dealingGbn='중개거래');d.update(kw)
    return '<item>'+''.join(f'<{k}>{str(v).replace("&","&amp;")}</{k}>' for k,v in d.items())+'</item>'
def page(items):
    return f'<response><header><resultCode>000</resultCode></header><body><items>{"".join(items)}</items><totalCount>{len(items)}</totalCount><pageNo>1</pageNo></body></response>'
class Offi(unittest.TestCase):
    def setUp(self):
        d=tempfile.TemporaryDirectory();self.addCleanup(d.cleanup);self.raw,self.out=Path(d.name)/'xo',Path(d.name)/'nat';self.out.mkdir()
        self.log=io.StringIO();c=contextlib.redirect_stdout(self.log);c.__enter__();self.addCleanup(c.__exit__,None,None,None)
    def get(self,ask):return offi.fetch(NOW,CODES,ask,self.raw)
    def test_refusal_asks_once_and_writes_nothing(self):
        calls=[]
        def ask(*a):calls.append(a);raise ProviderError('접근 거부 403')
        refused,left=self.get(ask)
        self.assertEqual((refused,len(calls),len(left)),('접근 거부 403',1,12));self.assertEqual(list(self.raw.iterdir()),[])
    def test_every_region_is_kept_apart_and_cancelled_sales_are_left_out(self):
        def ask(code,month,no):
            more=[row(code,month,cdealType='O',cdealDay='26.12.10',dealAmount='99,999')]
            if month=='202612':more+=[row(code,month,offiNm='',jibun='9'),row(code,month,dealDay=9,dealAmount='22,000',dealingGbn='직거래')]
            return page([row(code,month)]+more)
        self.assertEqual(self.get(ask),('',[]))
        self.assertEqual(offi.build(NOW,CODES,self.raw,self.out,lambda e,t=None:e if e['n'][0]=='(' else {**e,'ll':[37.5,127]}),4)
        index=json.loads((self.out/'offi.json').read_text());seoul=json.loads((self.out/'o0.json').read_text())
        self.assertEqual((index['sg'],index['n'][:3]),({'11110':[1,1],'41135':[1,1]},[2,2,0]))
        self.assertEqual({e['n'] for e in seoul},{'가 &amp; 나','(9)'})
        home=next(e for e in seoul if e['n']!='(9)')
        self.assertEqual((home['tr'][-1],home['rg']),(['26.12.09',7,22000,1],'서울 종로구 가동'));self.assertNotIn(99999,[t[2] for t in home['tr']])
        self.assertEqual(offi.load(self.out)[home['id']],home)
    def test_old_sales_stay_and_a_sudden_drop_stops(self):
        old=dict(id='n'+'0'*32,n='옛',rg='서울 종로구 가동',yr=2001,ar=20.0,tr=[['26.01.02',3,9000]],sg='11110',jb='5',um='가동')
        (self.out/'o0.json').write_text(json.dumps([old]))
        self.get(lambda c,m,n:page([row(c,m)]));self.assertEqual(offi.build(NOW,CODES,self.raw,self.out),3)
        (self.out/'o0.json').write_text(json.dumps([{**old,'id':'n%032d'%i,'tr':[['26.12.01',3,9000]]} for i in range(9)]))
        with self.assertRaises(RuntimeError):offi.build(NOW,CODES,self.raw,self.out)
    def test_new_positions_are_added_without_new_sales(self):
        self.get(lambda c,m,n:page([row(c,m)]));offi.build(NOW,CODES,self.raw,self.out);before=offi.load(self.out)
        offi.place(lambda e:{**e,'ll':[37.5,127]},self.out);after=offi.load(self.out)
        self.assertEqual({i:{**e,'ll':[37.5,127]} for i,e in before.items()},after)
        self.assertEqual({n for _,n in json.loads((self.out/'offi.json').read_text())['sg'].values()},{0})
    def test_key_never_reaches_the_log(self):
        def ask(*a):raise OSError('https://x?serviceKey=SECRET')
        offi.time.sleep,keep=(lambda s:None),offi.time.sleep
        try:refused,left=self.get(ask)
        finally:offi.time.sleep=keep
        self.assertEqual((refused,len(left)),('',12));self.assertNotIn('SECRET',self.log.getvalue())
if __name__=='__main__':unittest.main()
