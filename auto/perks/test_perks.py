import io,json,tempfile,unittest,urllib.error
from pathlib import Path
from unittest import mock
if __package__:from . import perks
else:import perks
X={'서비스ID':'305000000001','서비스명':' 청년  월세 ','서비스목적요약':'요약','지원대상':'○ 무주택 청년','지원내용':'월 20만 원','신청기한':'상시신청','소관기관명':'경기도 성남시','소관기관유형':'시군구','사용자구분':'개인||가구','서비스분야':'주거·자립','조회수':'12','수정일시':'20261201093000'}
C={'JA0110':19,'JA0111':39,'JA0326':'Y','JA0412':'Y','JA0201':'Y','JA0202':'Y'}
class Perks(unittest.TestCase):
    def test_row(self):
        self.assertEqual(perks.row(X,C),('경기',['305000000001','청년 월세','요약','무주택 청년','월 20만 원','상시신청','성남시','주거·자립',19,39,'w','h','12',12,'20261201']))
    def test_place(self):
        P=perks.place
        self.assertEqual(P('보건복지부','중앙행정기관'),('',''));self.assertEqual(P('경기도교육청','교육청'),('경기',''))
        self.assertEqual(P('전남광주통합특별시 북구','시군구'),('광주','북구'));self.assertEqual(P('전남광주통합특별시 신안군','시군구'),('전남','신안군'));self.assertEqual(P('전남광주통합특별시','광역시도'),('광주·전남',''))
        self.assertEqual(P('광주광역시 서구','시군구'),('광주','서구'));self.assertEqual(P('경기도 광주시','시군구'),('경기','광주시'));self.assertEqual(P('부산항만공사','공공기관'),('',''))
        self.assertEqual(P('충청북도 청주시','시군구'),('충북','청주시'));self.assertIsNone(P('어느시','시군구'))
    def test_drops(self):
        for bad in ({'사용자구분':'소상공인'},{'서비스ID':'"><x'},{'서비스명':''},{'소관기관명':'모르는군','소관기관유형':'시군구'}):self.assertIsNone(perks.row({**X,**bad},C),bad)
        self.assertIsNone(perks.row(X,{'JA0313':'Y'}));self.assertIsNone(perks.row(X,{'JA0110':0,'JA0111':7}))
    def test_open_conditions(self):
        self.assertEqual(perks.marks({'JA0322':'Y','JA0326':'Y','JA0410':'Y','JA0412':'Y',**{k:'Y' for k in perks.INCOME}}),['','',''])
        self.assertEqual(perks.years({'JA0110':0,'JA0111':120}),(0,0));self.assertEqual(perks.years({'JA0110':65,'JA0111':120}),(65,0));self.assertEqual(perks.years({}),(0,0))
    def test_pages(self):
        self.assertEqual(len(perks.pull('k','x',lambda k,w,p:(2,[p]))),2)
        with self.assertRaises(RuntimeError):perks.pull('k','x',lambda k,w,p:(2,[]))
    def test_refused_once_and_key_not_shown(self):
        with mock.patch.object(perks.urllib.request,'urlopen',side_effect=urllib.error.HTTPError('u?serviceKey=SECRET',401,'',{},None)) as m:
            with self.assertRaises(PermissionError) as e:perks.ask('SECRET','serviceList',1)
            self.assertEqual(m.call_count,1);self.assertNotIn('SECRET',str(e.exception))
    def test_save_keeps_last_good(self):
        D,_=perks.build([{**X,'서비스ID':f'30500000{i:04}','소관기관명':o,'소관기관유형':'중앙행정기관' if o=='보건복지부' else '시군구'} for i,o in enumerate(['보건복지부','경기도 성남시','전남광주통합특별시']*4)],[])
        self.assertEqual({k:len(v) for k,v in D.items()},{'':4,'경기':4,'광주':4,'전남':4})
        with tempfile.TemporaryDirectory() as d:
            out=Path(d)/'perks';perks.save(D,out,'2026-12-27');self.assertEqual(len(json.loads((out/'경기.json').read_text())),4)
            with self.assertRaises(RuntimeError):perks.save({'':D[''][:1]},out)
            self.assertEqual(json.loads((out/'index.json').read_text())['total'],16)
    def test_papers(self):
        self.assertEqual(perks.papers('○ 신분증\n○ 통장 사본\n- 신분증'),['신분증','통장 사본']);self.assertEqual(perks.papers('해당없음||신청인 제출서류'),[]);self.assertEqual(perks.papers(None),[])
        self.assertEqual(perks.papers('1. 신청서 2. 임대차계약서 사본'),['신청서','임대차계약서 사본'])
        self.assertEqual(perks.papers('건강보험료 납부확인서(최근 3개월)||소득금액증명'),['건강보험료 납부확인서(최근 3개월)','소득금액증명'])
    def test_news(self):
        row=lambda i,due='상시',seen=1:[i,'이름','','대상','내용',due,'','',0,0,'','','',seen,'']
        old={'':{'a':row('a'),'b':row('b'),'g':row('g')}};D={'':[row('a','2027.1.3'),row('b',seen=99),row('z')]}
        self.assertEqual(perks.news(old,D,[['2026-12-28','n','','a',''],['2026-12-28','n','','b',''],['2026-12-01','n','','q','']],'2026-12-30'),
            [['2026-12-30','c','','a','기한'],['2026-12-30','n','','z',''],['2026-12-30','x','','g',''],['2026-12-28','n','','b','']])
        self.assertEqual(perks.news({},D,[],'2026-12-30'),[])
        self.assertEqual(perks.news({'':{str(i):row(str(i)) for i in range(100)}},{'':[row('n'+str(i)) for i in range(100)]},[],'2026-12-30'),[])
    def test_more_kept_when_missing(self):
        D,_=perks.build([X],{});D={'':[r for v in D.values() for r in v]}
        with tempfile.TemporaryDirectory() as d:
            out=Path(d)/'perks';perks.save(D,out,'2026-12-27',perks.details([{'서비스ID':X['서비스ID'],'구비서류':'신분증','신청방법':'방문||인터넷'}],D))
            self.assertEqual(json.loads((out/'more/정부.json').read_text()),{X['서비스ID']:[['신분증'],'방문, 인터넷']})
            perks.save(D,out,'2026-12-28');self.assertTrue((out/'more/정부.json').exists());self.assertEqual(json.loads((out/'news.json').read_text()),[])
if __name__=='__main__':unittest.main()
