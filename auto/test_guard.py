"""월이 바뀌어 창에서 빠진 달 때문에 품질 가드가 정상 자료를 막지 않는지, 진짜 감소는 막는지 본다."""
import collections,hashlib,json,os,tempfile,unittest
from datetime import datetime
from pathlib import Path
from xml.sax.saxutils import escape
import guard
from fetch import expected,KST

CODES={'11110':1,'11140':1}
def xml(cd,month,rows):
    items=''.join('<item>'+''.join(f'<{k}>{v}</{k}>' for k,v in dict(
        sggCd=cd,umdNm=town,jibun=jb,aptNm=escape(name),excluUseAr='84.9',
        dealYear=month[:4],dealMonth=month[4:],dealDay=f'{day:02}',floor='3',dealAmount='50,000',dealingGbn='중개거래').items())+'</item>'
        for town,jb,name,day in rows)
    return f'<response><header><resultCode>000</resultCode></header><body><items>{items}</items><numOfRows>100</numOfRows><pageNo>1</pageNo><totalCount>{len(rows)}</totalCount></body></response>'

def entry(cd,town,jb,name,last='26.12.05'):
    ref=hashlib.sha256(json.dumps([cd,town,jb,name,False],ensure_ascii=False,separators=(',',':')).encode()).hexdigest()
    return 'n'+ref[:32],dict(id='n'+ref[:32],identity=ref,n=name,sg=cd,umd=town,jb=jb,rg='test',ll=[37.5,127.0],exact=True,tr=[[last,3,50000]])

class Rollover(unittest.TestCase):
    def setUp(self):
        self.home=os.getcwd();self.dir=tempfile.TemporaryDirectory();os.chdir(self.dir.name)
        Path('app/nat').mkdir(parents=True);Path('auto/x').mkdir(parents=True)
        self.now=datetime(2027,1,1,10,0,tzinfo=KST);self.window=list(map(str,expected(self.now,CODES)))
        Path('app/nat/status.json').write_text(json.dumps(dict(published=dict(at='26.12.31 23:05'))))

    def tearDown(self):
        os.chdir(self.home);self.dir.cleanup()

    def dropped_month(self):
        # 2025-11 was the oldest month of the window published on 12-31; on 1-1 it is outside the window.
        for cd in CODES:Path(f'auto/x/{cd}-202511.xml').write_text(xml(cd,'202511',[
            ('읍면동','1','빠진 집 하나',30),('읍면동','2','빠진 집 둘',30),('읍면동','3','빠진 집 셋',30),
            ('읍면동','4','계속 있는 집',30),('읍면동','5','오래된 신고 집',30)]))

    def test_new_month_drops_the_oldest_files_only(self):
        self.dropped_month()
        got=guard.dropped_files(self.now,CODES,self.window)
        # 아파트 창은 2025-11이, 빌라 창(6개월)은 2026-07이 빠진다.
        self.assertEqual(sorted(got),sorted([f'auto/x/{cd}-202511.xml' for cd in CODES]+[f'auto/xv/{cd}-202607.xml' for cd in CODES]))
        # 같은 달 안에서 다시 만들면 빠지는 달이 없다.
        Path('app/nat/status.json').write_text(json.dumps(dict(published=dict(at='27.01.01 09:00'))))
        self.assertEqual(guard.dropped_files(self.now,CODES,self.window),[])

    def test_only_buildings_from_the_rolled_month_are_left_out(self):
        self.dropped_month()
        f='auto/x/11110-202511.xml'
        names=['빠진 집 하나','빠진 집 둘','빠진 집 셋','계속 있는 집','오래된 신고 집']
        OLD={};lost_expected=set()
        for jb,name in enumerate(names,1):
            i0,e=entry('11110','읍면동',str(jb),name,'25.11.20' if name=='오래된 신고 집' else '26.12.05');OLD[i0]=e
            if name.startswith('빠진'):lost_expected.add(i0)
        for i in range(5):
            i0,e=entry('11110','읍면동',str(10+i),f'남은 집 {i}');OLD[i0]=e
        self.assertEqual(len(OLD),10)
        # Today's window still has '계속 있는 집' and the five remaining buildings.
        now_keys={(cd,umd,jb,name,vl) for cd,umd,jb,name,vl in guard.keys_in([f]) if name=='계속 있는 집'}
        now_keys|={('11110','읍면동',str(10+i),f'남은 집 {i}',False) for i in range(5)}
        kept={i0 for i0,e in OLD.items() if e['n']=='오래된 신고 집'}
        now_ids={i0 for i0,e in OLD.items() if i0 not in lost_expected}
        # build.py의 G는 defaultdict라 그대로 빼면 TypeError가 난다.
        lost=guard.rolled_out([f],collections.defaultdict(list,{k:1 for k in now_keys}),OLD,'25.12',now_ids-kept)
        # 계속 있는 집 is in today's window; 오래된 신고 집 is kept as it was. The three 빠진 집만 빠진다.
        self.assertEqual(lost,lost_expected)
        newcounts=collections.Counter({'11110':7})   # 5 remaining + 계속 있는 집 + kept 오래된 신고 집
        self.assertFalse(guard.check(now_ids,newcounts,OLD),'창이 밀린 몫을 빼지 않으면 10곳 중 7곳은 막힌다')
        self.assertTrue(guard.check(now_ids,newcounts,OLD,lost),'빠진 세 곳을 빼고 견주면 통과한다')
        # A real loss is still stopped: one more building gone from today's window.
        self.assertFalse(guard.check(set(sorted(now_ids)[:-1]),newcounts,OLD,lost))

    def test_ignores_cancelled_reports(self):
        rows=xml('11110','202511',[('읍면동','1','취소 거래',30),('읍면동','1','진짜 거래',30)])
        rows=rows.replace('<item><sggCd>11110</sggCd><umdNm>읍면동</umdNm><jibun>1</jibun><aptNm>취소 거래</aptNm>',
                          '<item><cdealType>O</cdealType><sggCd>11110</sggCd><umdNm>읍면동</umdNm><jibun>1</jibun><aptNm>취소 거래</aptNm>')
        Path('auto/x/11110-202511.xml').write_text(rows)
        self.assertEqual(guard.keys_in(['auto/x/11110-202511.xml']),{('11110','읍면동','1','진짜 거래',False)})

if __name__=='__main__':unittest.main()
