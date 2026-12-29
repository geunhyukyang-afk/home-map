"""python3 -m unittest auto/facts/test_facts.py"""
import math,sys,unittest
from pathlib import Path
sys.path.insert(0,str(Path(__file__).parent))
import build,climb,face,kapt,ledger,life,near,noise,office,prices,renew,spots,stations,walk,zones
from places import Places

def person(code,s,g,t,ri='',n=10):
    return {'법정동코드':code,'시도명':s,'시군구명':g,'읍면동명':t,'리명':ri,'계':str(n),'남자':str(n-4),'여자':'4'}
P=Places([person('1111010100','서울특별시','종로구','청운동'),person('1221010100','전남광주통합특별시','동구','대인동'),
 person('4159710100','경기도','화성시 동탄구','오산동'),person('4159310100','경기도','화성시 효행구','봉담읍','상리'),
 person('2829010100','인천광역시','검단구','당하동'),person('2827510100','인천광역시','서해구','청라동'),
 person('2812510100','인천광역시','제물포구','송월동1가'),person('3611010100','세종특별자치시','','반곡동')])
def home(**k):
    return dict({'단지고유번호':'1 ','필지고유번호':'1111010100100010000 ','주소':'서울특별시 종로구 청운동 1-9','단지명_공시가격':'가','단지명_건축물대장':'',
     '단지명_도로명주소':'','단지종류':'3','동수':'1','세대수':'8','사용승인일':'2001-02-03','도로명주소':'자하문로 1'},**k)

class Place(unittest.TestCase):
    def test_renamed_and_split_districts(self):
        self.assertEqual(P.current('2911010100','광주광역시','동구','대인동'),'1221010100')
        self.assertEqual(P.current('4159010100','경기도','화성시','오산동'),'4159710100')
        self.assertEqual(P.current('2826010100','인천광역시','서구','당하동'),'2829010100')
        self.assertEqual(P.address('경기도 화성시 봉담읍 상리 산 3-1'),('4159310100','봉담읍 상리','산 3-1'))
        self.assertEqual(P.address('세종특별자치시 반곡동 5')[0],'3611010100')
    def test_unknown_place_is_not_guessed(self):
        self.assertIsNone(P.current('2826010100','인천광역시','서구','없는동'))
        self.assertIsNone(P.current('1111010100','경기도','종로구','청운동'))
        self.assertIsNone(P.address('서울특별시 중랑구 청운동 1'))
class Homes(unittest.TestCase):
    def test_kinds_stay_apart_and_lot_checked(self):
        out,kinds,lost=build.homes([home(),home(단지고유번호='2',단지종류='1',주소='서울특별시 종로구 청운동 2')],P)
        self.assertEqual(kinds,{'다세대':1,'아파트':1});self.assertFalse(lost)
        town,rows=out['11110']['1111010100']
        self.assertEqual((town,rows[0][:6]),('청운동',['','가',1,1,8,'200102']))
        self.assertEqual(rows[1][0],'1-9')
    def test_duplicates_refused(self):
        with self.assertRaises(ValueError):build.homes([home(),home()],P)
    def test_lot(self):
        for a,b in {'219-0':'219','산 77-3':'산77-3','73-':'73','0-0':'','A2블럭':''}.items():self.assertEqual(build.lot(a),b)
class Sums(unittest.TestCase):
    def rows(self,extra=0):
        from places import SHORT
        out=[]
        for s in [x for x in SHORT if x not in('광주','전남')]:
            for g,n in (('계',3 if s!='서울' else 3+extra),(('종로구' if s=='서울' else '없음'),3)):out.append({'0':'2026-10','1':s,'2':g,'3':str(n)})
        return out
    def test_unsold_total_must_agree(self):
        with self.assertRaisesRegex(ValueError,'total'):build.unsold(self.rows(1),P)
    def test_population_parts_must_agree(self):
        with self.assertRaisesRegex(ValueError,'add up'):build.population([dict(person('1111010100','서울특별시','종로구','청운동'),남자='1')],P)
class Managed(unittest.TestCase):
    def row(self,**k):
        r=dict.fromkeys('승강기(승객용) 승강기(승객+화물) 승강기(장애인) 승강기(비상용) 총주차대수 지하층수 CCTV대수 최고층수 관리방식 시공사 건물구조 난방방식 복도유형 부대복리시설 주민운동시설 읍면 동수'.split()+
            ['전기차 충전시설 설치대수(지상)','전기차 충전시설 설치대수(지하)','관리사무소 연락처'],'')
        return dict(r,단지코드='A1',단지명='가',시도='서울특별시',시군구='종로구',동리='청운동',법정동주소='서울특별시 종로구 청운동 73- 가',세대수='120.0',사용승인일='20040517',**k)
    def test_blank_is_not_zero(self):
        r=self.row();r.update({'승강기(승객용)':'2','부대복리시설':'문고, 없음'});row=kapt.complex(r,P)
        self.assertEqual((row['b'],row['l'],row['hh'],row['u'],row['lift'],row['fac']),('1111010100','73',120,'200405',2,['문고']));self.assertNotIn('park',row)
    def test_rental_homes(self):
        r=self.row();self.assertNotIn('form',kapt.complex(r,P));r.update({'분양형태':'임대','분양세대수':'0.0','임대세대수(공공)':'120.0','임대세대수(민간)':''});row=kapt.complex(r,P)
        self.assertEqual((row['form'],row['pub']),('임대',120));self.assertNotIn('own',row);self.assertNotIn('pri',row)
    def test_office_phone_only(self):
        self.assertEqual([kapt.phone(t) for t in ('027224433','0262603500','031-123-4567','15881234','01012345678','0310000000','')],['02-722-4433','02-6260-3500','031-123-4567','1588-1234',None,None,None])
    def test_ward_without_city_letter(self):
        r=self.row();r.update(시도='경기도',시군구='화성동탄구',동리='오산동');self.assertEqual(kapt.complex(r,P)['b'],'4159710100')
    def test_newest_weekly_notice(self):
        a='<a onclick="javascript:goCheck(%s, 0);">\n K-apt 단지 관리비정보(%s)\n </a>'
        self.assertEqual(kapt.newest(a%(5,'2026년')+a%(21,'2026.12.18.')+a%(9,'2026.2.3.'),'관리비정보'),('21','20261218'))
    def test_fee_is_shared_by_homes_and_slips_are_left_out(self):
        r=lambda m,a,b,c:{'단지코드':'A1','발생년월(YYYYMM)':m,'공용관리비(합계)':a,'개별사용료계':b,'장충금 월부과액':c}
        out=kapt.fees([r('202601','1.0E6','500000','100000'),r('202602','1200000','500000','0'),r('202603','1000000','90000000','0'),r('202604','1000000','0','0')],{'A1':10})
        self.assertEqual(out,{'A1':['202602',120000,50000,0,[160000,'202601'],[170000,'202602'],2]})
    def test_floors_typed_wrong_are_left_out(self):
        # 200 for 20: the height the building register states is used; a height no home reaches and 21 basements are not written.
        r=self.row();r.update({'최고층수':'200','최고층수(건축물대장상)':'18','지하층수':'2'});self.assertEqual([kapt.complex(r,P)[k] for k in ('top','low')],[18,2])
        r=self.row();r.update({'최고층수':'1','최고층수(건축물대장상)':'27','지하층수':'21'});row=kapt.complex(r,P);self.assertEqual(row['top'],27);self.assertNotIn('low',row)
        r=self.row();r.update({'최고층수':'130','지하층수':''});self.assertNotIn('top',kapt.complex(r,P))
        r=self.row();r.update({'최고층수':'15','최고층수(건축물대장상)':'150'});self.assertEqual(kapt.complex(r,P)['top'],15)
        # The two columns: the higher one, unless it is the mistake.
        for office,register,top in ((30,35,35),(49,48,49),(12,14,14),(1,16,16),(4,1,4),(10,1,10),(50,5,5),(34,13,34),(None,28,28),(15,None,15),(0,0,None),(200,None,None)):
            self.assertEqual(kapt.tallest(office,register),top,(office,register))
    def test_a_count_of_homes_typed_wrong_is_set_right_by_the_register_when_the_television_fee_agrees(self):
        r=lambda k,m,tv:{'단지코드':k,'발생년월(YYYYMM)':m,'공용관리비(합계)':'110800000','개별사용료계':'55400000','장충금 월부과액':'0','TV수신료':tv}
        three=lambda k,tv:[r(k,m,tv) for m in ('202601','202602','202603')]
        # Nine homes on paper, 405 paying for television, 554 in the register: the bills are shared by 554.
        out=kapt.fees(three('A1','1012500'),{'A1':9},{'A1':554});self.assertEqual(out['A1'][1:4]+out['A1'][7:],[200000,100000,0,554])
        # Ten times too many: 2610 typed for 261, and 206 homes pay.
        out=kapt.fees(three('A2','515000'),{'A2':2610},{'A2':261});self.assertEqual(out['A2'][7],261);self.assertEqual(out['A2'][1],424500)
        # An office that also answers for the lots next door has more homes than the register's one entry, and they all pay.
        out=kapt.fees(three('A3','2250000'),{'A3':960},{'A3':320});self.assertEqual(len(out['A3']),7);self.assertEqual(out['A3'][1],115400)
        # Nothing to set the count right with, and no amount a home could pay comes out: nothing is divided.
        self.assertEqual(kapt.fees(three('A4','1012500'),{'A4':9}),{'A4':0})
        # More pay than counted: shops or offices may share the bills. The amount stays and is marked, however many more pay.
        out=kapt.fees(three('A5','4392500'),{'A5':440},{'A5':440});self.assertEqual([out['A5'][1]]+out['A5'][7:],[251800,0,1])
        out=kapt.fees(three('A6','900000'),{'A6':299},{'A6':299});self.assertEqual(out['A6'][7:],[0,1])
        # Under a fifth of the register's homes and no television fee to check with: 0 when no amount a home could pay comes out,
        # but the office of a small part of the complex (100 rented homes of 617) keeps its amount.
        self.assertEqual(kapt.fees([r('A7','202601','')],{'A7':8},{'A7':617}),{'A7':0})
        out=kapt.fees([dict(r('A9','202601',''),**{'공용관리비(합계)':'11080000','개별사용료계':'5540000'})],{'A9':100},{'A9':617});self.assertEqual((out['A9'][1],len(out['A9'])),(110800,7))
        # One month of television fees proves nothing.
        out=kapt.fees([r('A8','202601','5000000')],{'A8':100});self.assertEqual(len(out['A8']),7)
    def test_office_of_another_complex_on_the_lot(self):
        x=lambda name,hh,used,kind=1:['26',name,kind,16,hh,used,'',1]
        # Another complex: under two thirds of the homes, another month, another name
        self.assertFalse(kapt.whole({'n':'장미3차','hh':120,'u':'197908'},[x('장미2',1302,'198408')]))
        self.assertFalse(kapt.whole({'n':'양지마을 금호 6단지 아파트','hh':158,'u':'199204'},[x('양지마을(1단지)(금호)',918,'199303')]))
        self.assertFalse(kapt.whole({'n':'밀양대우아파트','hh':450,'u':'199406'},[x('유성청구타운',950,'199905')]))
        # A part of the complex, an office for more lots, and a count typed wrong stay
        self.assertTrue(kapt.whole({'n':'평화주공2단지아파트','hh':1350,'u':'199110'},[x('평화주공1,2',2118,'199204')]))
        self.assertTrue(kapt.whole({'n':'왕십리텐즈힐1단지(임대)','hh':333,'u':'201504'},[x('텐즈힐(1단지)',1369,'201504')]))
        self.assertTrue(kapt.whole({'n':'한라궁전 B동 아파트','hh':119,'u':'198912'},[x('한라궁전맨션',208,'199204')]))
        self.assertTrue(kapt.whole({'n':'라이프,청구,신동아','hh':960,'u':'199303'},[x('라이프',320,'199210')]))
        self.assertTrue(kapt.whole({'n':'원효산호','hh':9,'u':'197704'},[x('산호',554,'197704')]))
        self.assertTrue(kapt.whole({'n':'가','hh':9},[]));self.assertTrue(kapt.whole({'n':'가','hh':9,'u':'1'},[x('나',500,'2'),x('다',400,'2')]))
        # The register's entry for the same building: one apartment entry of the same month
        self.assertEqual(kapt.same({'u':'197704'},[x('산호',554,'197704'),x('산호빌라',8,'197704',3)])[4],554)
        self.assertIsNone(kapt.same({'u':'197704'},[x('산호',554,'197705')]));self.assertIsNone(kapt.same({},[x('산호',554,'')]));self.assertIsNone(kapt.same({'u':'1'},[x('가',5,'1'),x('나',6,'1')]))
class Ledger(unittest.TestCase):
    def row(self,bun,ji='',**k):return dict(dict(platGbCd='0',bun=bun,ji=ji,mainAtchGbCd='0',mainPurpsCdNm='공동주택',hhldCnt=8,grndFlrCnt=5,ugrndFlrCnt=0,rideUseElvtCnt=0,oudrAutoUtcnt=6,
        useAprDay='20200907',strctCdNm='철근콘크리트구조',rserthqkDsgnApplyYn='1'),**k)
    def test_only_the_home_counts(self):
        rows=[self.row('0024','0019'),self.row('0024','0019',mainPurpsCdNm='제1종근린생활시설',hhldCnt=0,rideUseElvtCnt=3),self.row('0024','0019',mainAtchGbCd='1',oudrAutoUtcnt=9)]
        self.assertEqual(ledger.summary(rows),dict(d=1,top=5,lift=0,hh=8,park=6,u='202009',frame='철근콘크리트',quake=1));self.assertIsNone(ledger.summary(rows[1:2]))
    def test_parking_of_the_whole_complex_written_in_every_building(self):
        # Nine buildings of 160 homes, each entry with the 2,892 spaces of the complex
        self.assertEqual(ledger.summary([self.row('1757',hhldCnt=160,oudrAutoUtcnt=0,indrAutoUtcnt=2892) for i in range(9)])['park'],2892)
        # Twin buildings with their own six spaces each, and buildings that differ, are added up
        self.assertEqual(ledger.summary([self.row('1'),self.row('1')])['park'],12)
        self.assertEqual(ledger.summary([self.row('1',hhldCnt=10,oudrAutoUtcnt=700),self.row('1',hhldCnt=10,oudrAutoUtcnt=100)])['park'],800)
        # What was written before: 26,028 over nine buildings looks like one total nine times, so the lot is asked again
        self.assertTrue(ledger.repeated(dict(d=9,park=26028,hh=1446)));self.assertTrue(ledger.repeated(dict(d=4,park=192,hh=48)))
        self.assertFalse(ledger.repeated(dict(d=2,park=12,hh=16)));self.assertFalse(ledger.repeated(dict(d=1,park=425,hh=48)));self.assertFalse(ledger.repeated(dict(d=3,park=305,hh=96)))
    def test_whole_town_only_when_cheaper(self):
        rows=[self.row(str(i).zfill(4)) for i in range(1,8)];asked=[]
        def call(town,page,**lot):
            asked.append(lot);hit=[r for r in rows if not lot or r['bun']==lot['bun']];return len(hit),hit[(page-1)*2:page*2]
        self.assertEqual({k:len(v) for k,v in ledger.gather('1',['1','2','3','4'],call,2).items()},{'1':1,'2':1,'3':1,'4':1});self.assertEqual(len(asked),4)
        asked.clear();self.assertEqual(len(ledger.gather('1',['1','산2'],call,2)['1']),1);self.assertEqual(len(asked),3)
        self.assertEqual((ledger.jibun(dict(platGbCd='1',bun='0003',ji='0001')),ledger.ask('산3-1')),('산3-1',dict(platGbCd=1,bun='0003',ji='0001')))
class Near(unittest.TestCase):
    def test_wrong_district_is_left_out(self):
        at=lambda a:('k','공원',a,127.0,0,'서울특별시 종로구 청운동 1')
        good,left=near.placed([at(37.58),at(35.1)],[('11110',37.58,127.0),('26110',35.1,127.0)],P);self.assertEqual((len(good),left['k']),(1,1))
    def test_squares(self):
        out,n=near.squares([('b','정류장',37.58,127.0,0,''),('b','정류장',37.5801,127.0,0,''),('b','정류장',37.59,127.0,0,'')])
        self.assertEqual((n['b'],out['751_2540']['b'][0]),(2,['정류장',3000,0]))
    def test_closed_chain_is_left_out(self):
        s=lambda n,b='':near.shop(dict(상권업종소분류명='슈퍼마켓',상호명=n,지점명=b))
        self.assertIsNone(s('홈플러스','중계점'));self.assertIsNone(s('삼성테스코홈플러스금천점'))
        self.assertEqual(s('홈플러스익스프레스','방배점')[0],'m');self.assertEqual(s('홈플러스','익스프레스 방배점')[0],'m');self.assertEqual(s('이마트','월계점')[0],'m')
        head='업태구분명,영업상태명,사업장명\n';self.assertEqual(near.shut((head+'대형마트,영업/정상,홈플러스 가점\n대형마트,폐업,홈플러스 나점\n대형마트,영업/정상,이마트 다점\n').encode('cp949')),1)
        self.assertTrue(near.SHUT.search('홈플러스 신도림점'));self.assertFalse(near.SHUT.search('롯데마트 금천점'))
    def test_shop_names(self):
        s=lambda k,n:near.shop(dict(상권업종소분류명=k,상호명=n,지점명=''))
        self.assertEqual((s('슈퍼마켓','청구마트'),s('슈퍼마켓','롯데마트문화비'),s('편의점','씨유')),(('m','청구마트'),None,('c','씨유')))
        self.assertEqual(near.clinic('(의)서일의료재단기장병원'),'기장병원')
        self.assertEqual((s('입시·교과학원','가수학'),s('음악학원','나피아노'),s('요가/필라테스 학원','다'),s('컴퓨터 학원','업소명없음')),(('a','가수학'),('s','나피아노'),None,None))
    def test_kindergartens(self):
        head=['유치원명','설립유형','대표자명','주소','만3세원아수','혼합원아수','위도','경도']
        body=[['가유치원','공립(병설)','김','서울특별시 종로구 가길 1',3,0,'37.58','127.0'],['나유치원','사립(사인)','이','서울특별시 종로구 나길 2',0,5,'37.59','127.0'],
            ['쉬는유치원','사립(사인)','박','서울특별시 종로구 다길 3',0,0,'37.58','127.0'],['새유치원','공립(단설)','최','경기도 의왕시 라길 4',9,0,' ',' ']]
        out,left=near.kinders(dict(header=head,body=body))
        self.assertEqual(([i[:5] for i in out],left),([('y','가유치원',37.58,127.0,1),('y','나유치원',37.59,127.0,0)],2))
        # 사람 이름은 어디에도 담지 않는다
        self.assertNotIn('김',str(out))
        with self.assertRaises(ValueError):near.kinders(dict(header=['유치원명','주소'],body=[]))
    def test_stops_no_bus_halts_at_and_planned_parks_are_left_out(self):
        # the same names as the app's test (tests/home-facts.test.js)
        gone=['운중교차로(미정차)','기점출발(미정차)','석수IC(경유)','남동IC(미경유)','합정역(가상)','(가상)양산JC','부두(가상1)','서귀포버스터미널(가상정류소)','가상정류장3','임시노선',
            'test0721','TEST2019','테스트 정류장20230104','당수지구상업부지(예정)','명칭예정지','(가칭)신동아아파트']
        kept=['운중동행정복지센터','(구)읍사무소','(임시)브레인시티','외북동B10(임시)','가상리창고','시청 신청사예정지','오룡리 마을회관(만수리 263번 경유)','공영차고지','후평동종점']
        data=('정류장명,위도,경도\n'+''.join(f'"{n}",37.5,127.0\n' for n in gone+kept+[''])).encode('cp949')
        self.assertEqual([i[1] for i in near.buses(data)],kept)
        park=lambda n,se='소공원':dict(PARK_NM=n,PARK_SE=se,LATITUDE='37.5',LONGITUDE='127.0',LNMADR='가',RDNMADR='')
        self.assertEqual([i[1] for i in near.parks([park('신양소공원(가칭)'),park('임시소공원1'),park('예정'),park('JC 소공원'),park('가묘지공원','묘지공원'),park('')])],['JC 소공원'])
class Renew(unittest.TestCase):
    H=[('대치동','316','은마',1979,4424),('대치동','511','한보미도맨션1',1983,1204),('대치동','511','한보미도맨션2',1985,1232),('개포동','185','개포주공6단지',1983,1060),('개포동','185','개포주공7단지',1983,900),
        ('개포동','12','개포주공6단지',2019,1000),('시흥동','109-1','무지개',1980,639),('시흥동','105-1','무지개',1981,22),('금곡동','159-59','서울',1986,365),('신림동','1','신림빌라',1990,8)]
    def test_only_a_name_without_doubt(self):
        j=lambda z,k='재건축',n=0:renew.join(z,self.H,k,n)
        self.assertEqual((j('은마아파트',n=5893),j('개포주공6,7단지',n=2698),j('금곡2(서울아파트)',n=542)),([('대치동','316')],[('개포동','185')],[('금곡동','159-59')]))
        # two blocks of one name, a part of a town, a redevelopment zone named after its town, a name nobody has
        self.assertEqual((j('무지개아파트'),j('무지개아파트',n=993),j('신림8','재개발'),j('신림1'),j('대치미도아파트',n=3914),j('한강맨션')),([],[('시흥동','109-1')],[],[],[],[]))
    def test_more_ways_a_zone_names_its_complexes(self):
        H=[('단구동','186-13','동주',1980,156),('단구동','186-11','선아',1980,110),('별양동','6','주공5',1983,800),('풍덕천동','698-2','한성',1995,774),
            ('범어리','823','주공2',1990,420),('범어리','789','주공3',1990,410),('범어동','341','범어목련',1987,250),('신림동','244','관악',1983,119),
            ('양평동1가','20','신동아',1982,495),('대림동','700','신동아',1987,590),('반포동','65-1','궁전',1984,108),('반포동','30-1','삼호가든맨션(5차)',1986,168),
            ('송월동1가','10-1','송월',1980,340),('이도이동','888','주공1',1985,480),('이도일동','1','제원',1979,90),('서정동','909-1','주공3',1988,380),
            ('가좌동','5','현대',1988,300),('북가좌동','9','삼성',1988,300)]
        j=lambda z,n=0,d='',k='재건축':renew.join(z,H,k,n,d)
        # names listed one by one stand in one town, and the plan is held against all of them
        self.assertEqual(j('동주·선아아파트',340),[('단구동','186-11'),('단구동','186-13')])
        self.assertEqual((j('동주·궁전아파트',340),j('동주·없는아파트',340),j('동주·선아아파트',100)),([],[],[]))
        # the city or ward in front, a town written without 리, 1가 or 이동
        self.assertEqual((j('과천주공5단지',1242,'과천시'),j('수지2(수지한성)',851,'용인시 수지구')),([('별양동','6')],[('풍덕천동','698-2')]))
        self.assertEqual((j('범어주공2,3차',1187),j('이도주공1단지아파트',886)),([('범어리','789'),('범어리','823')],[('이도이동','888')]))
        # brackets behind a place and a number name the complex; behind a named complex they only say where
        self.assertEqual((j('수성구29(범어목련)',279,'수성구'),j('미성아파트(관악)',490,'관악구')),([('범어동','341')],[]))
        self.assertEqual((j('신동아아파트',563),j('신동아아파트(양평)',563),j('신동아아파트(대림)',563)),([],[('양평동1가','20')],[('대림동','700')]))
        # the town and the name close the zone name, unless what stands in front makes another town of it
        self.assertEqual((j('신반포궁전아파트',249),j('서정3(송탄서정주공3단지아파트)'),j('북가좌현대아파트',400)),([('반포동','65-1')],[('서정동','909-1')],[]))
        self.assertEqual(j('삼호가든5차아파트',305),[('반포동','30-1')])
        # a complex named after its town of several parts is still found
        self.assertEqual(j('송월아파트',692,k='재개발'),[('송월동1가','10-1')])
    def test_rows_and_phases_of_one_complex(self):
        H=[('망우동','178-80','염광(5,8,10,11동)',1984,110),('망우동','178-1','염광(1,2,3,4동)',1983,87),('망우동','178-83','염광(6,7,9)',1983,36),
            ('구로동','23','우성(23)',1985,344),('구로동','1058','우성(1058)',1995,296),('원동','295','원동주공1',1987,430),('원동','295','원동주공2',1989,550),
            ('연동','261-44','제원1차',1978,278),('연동','251-38','제원2차',1979,150),('화정동','858-4','한빛1',1985,276),('화정동','858-1','한빛2',1987,499),
            ('신천동','7','장미1',1979,2100),('신천동','11','장미2',1979,1302),('신천동','11','장미3',1984,120)]
        j=lambda z,n=0:renew.join(z,H,'재건축',n)
        # the register keeps one complex building by building; a lot in the brackets tells two complexes apart
        self.assertEqual(j('염광아파트(망우1)',581),[('망우동','178-1'),('망우동','178-80'),('망우동','178-83')])
        self.assertEqual((j('구로우성아파트',522),j('염광아파트',150)),([],[]))
        # numbered parts on one main lot are the complex; on other lots, or larger than the plan, they are not
        self.assertEqual((j('원동주공아파트',1240),j('원동주공아파트'),j('제원아파트',700),j('한빛아파트',324)),([('원동','295')],[],[],[]))
        # a small part of a numbered list counts once the list as a whole fits the plan
        self.assertEqual((j('장미1,2,3차아파트',3522),j('장미1,2,3차아파트',900)),([('신천동','11'),('신천동','7')],[]))
    def test_stage_words_are_known(self):
        row='시도,시군구,구역명칭,현 사업추진단계,사업유형,사업시행자,공급 예정 세대수\n서울특별시,강남구,은마아파트,4)조합설립인가,3)재건축(공동주택),1)조합,5893 \n'
        self.assertEqual(renew.national(row.encode('cp949')),[('서울특별시','강남구','은마아파트','조합설립 인가','재건축',5893)])
        with self.assertRaises(ValueError):renew.national(row.replace('4)조합설립인가','9)새단계').encode('cp949'))
        self.assertEqual((renew.ward('안양만안구'),renew.ward('강남구')),('안양시 만안구','강남구'))
class Prices(unittest.TestCase):
    def row(self,**k):return dict({'기준연도':'2026','기준월':'01','법정동코드':'1111010100','시도':'서울특별시','시군구':'종로구','읍면':'','동리':'청운동',
        '특수지코드':'0','본번':'1','부번':'9','단지명':'가','전용면적':'59.5','공시가격':'100000000'},**k)
    def test_lowest_and_highest_only(self):
        g,base,_=prices.reduce([self.row(),self.row(공시가격='123456000'),self.row(전용면적='84',공시가격='0')],P)
        homes,_,_=build.homes([home(세대수='3')],P);out,n,missed=prices.attach(g,homes)
        self.assertEqual((base,n,missed),('202601',2,0));self.assertEqual(out['11110']['1'],[[59.5,2,10000,12345.6]])
    def test_different_household_count_is_left_out(self):
        g,_,_=prices.reduce([self.row()],P);homes,_,_=build.homes([home(세대수='8')],P)
        self.assertEqual(prices.attach(g,homes),({},0,1))
    def test_same_name_same_lot_is_left_out(self):
        g,_,_=prices.reduce([self.row()],P);homes,_,_=build.homes([home(),home(단지고유번호='2')],P)
        self.assertEqual(prices.attach(g,homes),({},0,1))
    def test_complex_priced_under_several_lots_is_put_together(self):
        far=dict(본번='2',부번='0')
        rows=[self.row(),self.row(공시가격='90000000'),self.row(공시가격='95000000'),*[self.row(**far,공시가격='130000000')]*4,self.row(**far,전용면적='84',공시가격='200000000')]
        g,_,_=prices.reduce(rows,P);homes,_,_=build.homes([home()],P)
        out,n,missed=prices.attach(g,homes)
        self.assertEqual((n,missed),(8,0));self.assertEqual(out['11110']['1'],[[59.5,7,9000,13000],[84.0,1,20000,20000]])
        # The homes must add up exactly, the complex's own lot must be one of the lots, and no other complex there may share the name.
        elsewhere=dict(주소='서울특별시 종로구 청운동 30',필지고유번호='1111010100100300000 ')
        for homes in ([home(세대수='12')],[home(**elsewhere)],[home(),home(단지고유번호='2',**elsewhere)]):
            table,_,_=build.homes(homes,P)
            self.assertEqual(prices.attach(g,table),({},0,8))
        said=list(prices.explain(g,table,{}))
        self.assertIn('연립·다세대 · 제 지번 호수가 적음, 같은 이름 단지가 또 있음: 1곳 8세대',said)
        self.assertIn('    청운동 30 가 8세대, 제 지번 0호, 같은 이름 2필지 8호',said)
    def test_complex_with_rented_homes_keeps_the_prices_of_its_own_lot(self):
        g,_,_=prices.reduce([self.row(공시가격=str(n*10000000)) for n in range(10,17)],P)
        for units,n in (('10',7),('14',7),('15',0),('4',0)):
            homes,_,_=build.homes([home(세대수=units)],P);out,got,missed=prices.attach(g,homes)
            self.assertEqual((got,missed),(n,7-n),units)
        self.assertEqual(out,{});homes,_,_=build.homes([home(세대수='10')],P)
        self.assertEqual(prices.attach(g,homes)[0]['11110']['1'],[[59.5,7,10000,16000]])
        # Two complexes with one lot and name still get none, and neither does a group with no name.
        homes,_,_=build.homes([home(세대수='10'),home(단지고유번호='2',세대수='10')],P);self.assertEqual(prices.attach(g,homes),({},0,7))
        bare,_,_=prices.reduce([self.row(단지명='') for n in range(7)],P);homes,_,_=build.homes([home(세대수='10',단지명_공시가격='')],P)
        self.assertEqual(prices.attach(bare,homes),({},0,7))
    def test_complex_without_a_lot_is_known_by_its_name_alone(self):
        none=dict(주소='서울특별시 종로구 청운동',필지고유번호='1111010100100000000 ')
        g,_,_=prices.reduce([self.row(본번='0',부번='0')]*8,P);homes,_,_=build.homes([home(**none)],P)
        self.assertEqual(homes['11110']['1111010100'][1][0][0],'')
        self.assertEqual(prices.attach(g,homes)[1:],(8,0))
        # Not when another complex in the town has that name, and not when it has no name.
        homes,_,_=build.homes([home(**none),home(단지고유번호='2')],P);self.assertEqual(prices.attach(g,homes),({},0,8))
        bare,_,_=prices.reduce([self.row(본번='0',부번='0',단지명='')]*8,P);homes,_,_=build.homes([home(**none,단지명_공시가격='')],P)
        self.assertEqual(prices.attach(bare,homes),({},0,8))
class Floors(unittest.TestCase):
    def test_unknown_floors_are_left_out(self):
        homes,_,_=build.homes([home(동수='3'),home(단지고유번호='2'),home(단지고유번호='3')],P)
        row=lambda k,n:{'단지고유번호':k+' ','지상층수':n}
        out,_=build.floors([row('1','15'),row('1','12'),row('1',''),row('2','0'),row('3','4'),row('3','5')],homes)
        self.assertEqual(out,{'11110':{'1':[15,12,2]}})
class Spots(unittest.TestCase):
    CODE='1111010100'
    def test_same_lot_first_then_estimate(self):
        lots={self.CODE+'100010002':(37.5,127.0),self.CODE+'100500001':(37.6,127.0),self.CODE+'100500009':(37.7,127.0)}
        streets={('11110','가로'):{(2,0):(37.5,127.0),(6,0):(37.501,127.0),(90,1):(37.52,127.0)}}
        want={(self.CODE,'1-2'):'가로 4',(self.CODE,'7'):'가로 4',(self.CODE,'8'):'가로 90-1',(self.CODE,'1-5'):'',(self.CODE,'50-3'):'',(self.CODE,'9'):'가로 50'}
        out={k[1]:v for k,v in spots.place(want,lots,streets).items()}
        # Lots 50-1 and 50-9 are far apart, and number 50 has no close neighbour, so neither is guessed.
        self.assertEqual(out,{'1-2':(37.5,127.0,1),'7':(37.5005,127.0,2),'8':(37.52,127.0,1),'1-5':(37.5,127.0,2)})
    def test_disagreement_is_left_out(self):
        lots={self.CODE+'100010002':(37.5,127.0)}
        self.assertEqual(spots.place({(self.CODE,'1-2'):'가로 4'},lots,{('11110','가로'):{(4,0):(37.51,127.0)}}),{})
    def test_parcel_and_road(self):
        self.assertEqual((spots.lot('산 12-3'),spots.lot('5'),spots.lot('가')),('200120003','100050000',None))
        self.assertEqual((spots.road('청평면 여울길 12-3'),spots.road('사가정로72길 26'),spots.road('')),(('여울길',12,3),('사가정로72길',26,0),None))
    def test_town_name_must_be_unique(self):
        t={'41820':{'4182025021':['가면 중리',[]],'4182031021':['나면 중리',[]]}}
        self.assertEqual(spots.codes(t),{('41820','가면 중리'):'4182025021',('41820','나면 중리'):'4182031021'})
class Stations(unittest.TestCase):
    def test_swapped_row_is_left_out(self):
        row=lambda n,a:{'STATN_NM':n,'ROUTE_NM':'대구 도시철도 1호선','RDNMADR':'서울특별시 종로구 가로 지하 4 (청운동)','LATITUDE':a,'LONGITUDE':'127.0'}
        out,left=stations.merge({'수도권 1호선':[('서울역',37.55,126.97)],'공항철도':[('서울',37.553,126.97)]},[row('용 지','37.501'),row('신천','37.9')],P,{},{('11110','가로'):{(4,0):(37.5,127.0)}})
        self.assertEqual((out,left),([['서울',['수도권 1호선','공항철도'],37.55,126.97],['용지',['대구 1호선'],37.501,127.0]],['신천']))
    def test_copied_file_is_refused(self):
        with self.assertRaisesRegex(ValueError,'same'):stations.merge({'가':[('갑',37.5,127.0)],'나':[('갑',37.5,127.0)]},[],P,{},{})
class Zone(unittest.TestCase):
    def test_hole_is_outside(self):
        sq=lambda a,b:[(a,a),(b,a),(b,b),(a,b),(a,a)]
        self.assertTrue(zones.inside([sq(0,9),sq(3,6)],1,1));self.assertFalse(zones.inside([sq(0,9),sq(3,6)],4,4))
class Walk(unittest.TestCase):
    def road(self):
        """A street of about 890 m going north, with a side street that does not touch it."""
        P=walk.Paths();n=[P.node((37.5+i/1000,127.0)) for i in range(9)]
        for a,b in zip(n,n[1:]):P.join(a,b)
        a,b=P.node((37.5078,127.0003)),P.node((37.5078,127.001));P.join(a,b);return P
    def test_minutes_follow_the_path_from_the_entrance(self):
        st=[['갑',[],37.5,127.0]];home=(37.507,127.0002)
        far,_=walk.minutes(self.road(),st,[],[home]);near,_=walk.minutes(self.road(),st,[(37.5015,127.0)],[home])
        self.assertEqual((far,near),({home:[[0,12]]},{home:[[0,10]]}))
    def test_schools_by_level(self):
        near,off=(37.507,127.0002),(37.6,127.0);sc=[['가','초등학교','',37.5,127.0],['나','초등학교','',37.504,127.0],['다','중학교','',37.503,127.0],['라','고등학교','',37.7,127.0]]
        out=walk.school_files(self.road(),sc,{'1':{near,off},'2':{near}})
        self.assertEqual(out['1'],{'s':[['나','초',37.504,127.0],['가','초',37.5,127.0],['다','중',37.503,127.0]],'at':{'37.507,127.0002':[0,6,1,12,2,7]}})
        self.assertEqual(set(out),{'1','2'})
    def test_unreachable_path_is_passed_over(self):
        home=(37.5078,127.0004);out,_=walk.minutes(self.road(),[['갑',[],37.5,127.0]],[],[home])
        self.assertEqual(out[home][0][0],0)
    def test_climb_follows_the_path(self):
        class Hill:
            """Rises 1 m every 10 m to the north from 37.5, and falls after 37.504."""
            def at(self,p):n=(p[0]-37.5)*111195/10;return n if p[0]<=37.504 else 2*44.478-n
        near=(37.504,127.0002);over=(37.507,127.0002);ways={}
        walk.minutes(self.road(),[['갑',[],37.5,127.0]],[],[near,over],ways=ways)
        a=climb.profile(ways[near][1],Hill(),walk.metres);self.assertEqual((a[0],a[2],a[3]),(44,0,10))
        b=climb.profile(ways[over][1],Hill(),walk.metres)
        # The straight line says 11 m; the hill in between is on the way too.
        self.assertTrue(b[0]==11 and 42<=b[1]<=45 and 30<=b[2]<=34)
        flat=type('Flat',(),{'at':lambda s,p:10+(int(p[0]*1e4)%2)})()
        self.assertEqual(climb.profile(ways[over][1],flat,walk.metres)[1:3],[0,0])
        none=type('None_',(),{'at':lambda s,p:None})();self.assertIsNone(climb.profile(ways[over][1],none,walk.metres))
        P=self.road();P.stops=[(37.506,127.0)]
        self.assertEqual(walk.climbs(P,{},[over],{'1':{over}},Hill()),{'1':{'37.507,127.0002':[-11,0,11,10,2]}})
        self.assertEqual(walk.climbs(P,{near:ways[near]},[near],{'1':{near}},Hill())['1']['37.504,127.0002'],a)
    def test_ground_heights(self):
        g=climb.Ground();low,high=g.at((37.4409,127.1476)),g.at((37.4535,127.1640))
        self.assertTrue(35<low<55 and 90<high<120);self.assertIsNone(g.at((36.0,131.5)))
    def test_what_can_be_walked(self):
        self.assertTrue(walk.walkable({'highway':'residential','access':'private'}))
        for t in({'highway':'motorway'},{'highway':'service','access':'no'},{'highway':'path','foot':'no'},{'railway':'rail'}):self.assertFalse(walk.walkable(t))
    def test_missing_city_stations(self):
        t={'railway':'station','station':'train','name':'원종역'}
        self.assertTrue(walk.urban(t,(37.52,126.8)));self.assertFalse(walk.urban(t,(35.1,129.0)));self.assertFalse(walk.urban({**t,'name':'장흥'},(37.7,126.9)))
        out,new=walk.complete([['갑',['1'],37.5,127.0]],[('갑',(37.503,127.0),''),('을',(37.5005,127.0),''),('병',(37.51,127.0),'서해선')])
        self.assertEqual((out[1:],new),([['병',['서해선'],37.51,127.0]],['병']))
        self.assertEqual((walk.line(t,(37.52,126.8)),walk.line({'name':'당곡','operator':'로템SRS'})),('서해선','신림선'))
        self.assertFalse(walk.urban({'railway':'station','station':'light_rail','name':'죽변'}))
class Office(unittest.TestCase):
    def test_homepage_is_an_address_and_never_a_person(self):
        h=office.homepage
        self.assertEqual((h('hillxins.aptner.com/'),h('캠퍼스타워.apti.co.kr'),h('HTTP://Cafe.Naver.com/ikby2'),h('cafe.daum.net//a1')),
            ('http://hillxins.aptner.com','http://캠퍼스타워.apti.co.kr','http://cafe.naver.com/ikby2','http://cafe.daum.net/a1'))
        self.assertEqual(h('https://www.kohom.or.kr/moffice/1402002/index.do'),'https://www.kohom.or.kr/moffice/1402002/index.do')
        for junk in ('kcc637@hanmail.net','없음','아파트너','(주)랜드코퍼레이션','양주성우apt i.co.kr','javascript:alert(1)','ftp://a.co.kr','a.co.kr/<b>',"a.co.kr/'x",'',None):self.assertEqual(h(junk),'',junk)
    def test_row_keeps_only_what_was_written(self):
        full=office.row({'kaptUrl':' '},{'kaptdWtimebus':'5분이내','kaptdWtimesub':'5~10분이내','subwayLine':'1호선, 1호선','subwayStation':'회룡역,범골역'},'2612')
        self.assertEqual(full,['2612','',1,2,'1호선','회룡역, 범골역',0])
        # 걷는 시간 없이 노선만 적힌 것은 쓰지 않는다. 아무것도 없으면 물은 달만 남는다
        self.assertEqual((office.row({},{'subwayLine':'1호선','subwayStation':'개봉역'},'2612'),office.row({'kaptUrl':'a.co.kr'},{'kaptdWtimebus':'모름'},'2612')),(['2612','',0,0,'','',0],['2612','http://a.co.kr',0,0,'','',0]))
        # 한 해 소독 횟수와 방법. 횟수가 없거나 숫자가 아니면 방법도 적지 않는다
        pest=lambda n,w:office.row({},{'kaptdDcnt':n,'disposalType':w},'2612')[6:]
        self.assertEqual((pest('8','분무식,독이식'),pest(' 12 ','분무식, 분무식'),pest('','분무식'),pest('0','분무식'),pest('999','분무식'),pest('4','<b>')),([8,'분무식, 독이식'],[12,'분무식'],[0],[0],[0],[4]))
        self.assertEqual((office.lines('1호선, 2호선, 3호선, 4호선, 5호선'),office.station(', '),office.station('가'*21)),('','',''))
    def test_front_page_of_a_shared_service_is_left_out(self):
        rows=[['2612','http://www.apti.co.kr'],['2612','http://one.kr'],['2612','http://www.one.kr'],['2612','https://one.kr'],['2612','http://가.apti.co.kr'],['2612','http://one.kr/7',1]]
        hosts=office.common(rows,['old.kr'])
        self.assertTrue({'apti.co.kr','one.kr','old.kr'}<=set(hosts) and '가.apti.co.kr' not in hosts)
        self.assertEqual([office.published(r,hosts) for r in rows],[['2612'],['2612'],['2612'],['2612'],['2612','http://가.apti.co.kr'],['2612','http://one.kr/7',1]])
        self.assertEqual(office.published(['2612','http://one.kr',2],hosts),['2612','',2])
        # A property site or a public portal is not the complex's homepage; a page inside one is
        self.assertEqual([office.published(['2612',u],hosts) for u in ('http://www.drapt.com','http://openapt.go.kr','http://openapt.seoul.go.kr/a.do?aptCode=A1','http://hbapt.co.kr')],
            [['2612'],['2612'],['2612','http://openapt.seoul.go.kr/a.do?aptCode=A1'],['2612','http://hbapt.co.kr']])
    def test_gather_stops_when_refused_and_keeps_what_it_has(self):
        asked=[]
        def call(path,k):
            asked.append(k)
            if k=='3':raise office.Refused('HTTP 429 호출 한도')
            if k=='2':raise OSError('down')
            return {'kaptUrl':k+'.co.kr'} if path==office.BASIC else {'kaptdWtimebus':'5분이내'}
        got,why=office.gather(call,['1','2','3','4','5'],'2612',30,threads=1)
        self.assertEqual((got,why,'4' in asked),({'1':['2612','http://1.co.kr',1,0,'','',0]},{'OSError':1,'HTTP 429 호출 한도':1},False))
        self.assertEqual(office.gather(call,['1'],'2612',-1,threads=1),({},{'시간':1}))
        # 소독을 읽기 전에 물은 단지는 홈페이지를 그대로 두고 나머지만 다시 묻는다
        asked.clear();got,_=office.gather(call,['7'],'2612',30,threads=1,known={'7':'http://old.kr'})
        self.assertEqual((got,asked),({'7':['2612','http://old.kr',1,0,'','',0]},['7']))
    def test_largest_complexes_are_asked_first(self):
        # A day allows a limited number of calls, so the complexes with the most homes come first; asked ones wait a year.
        sizes={'A12':300,'A2':3000,'A21':300,'A3':0,'A4':900,'A5':500,'A9':700}
        full=lambda m:[m,'',0,0,'','',0]
        have={'A4':full('2512'),'A5':full('2511'),'A9':full('2601')}
        self.assertEqual(office.queue(sizes,have,'2512'),['A2','A21','A12','A3','A5','A4'])
        # 소독을 읽기 전에 물은 단지가 맨 앞
        self.assertEqual(office.queue(sizes,dict(have,A9=['2601','http://a.kr']),'2512')[:2],['A9','A2'])
        self.assertEqual(office.queue({'A1':None},{},'2512'),['A1'])
class Living(unittest.TestCase):
    def shop(self,big,mid,small):return life.sort({'상권업종대분류명':big,'상권업종중분류명':mid,'상권업종소분류명':small})
    def test_shops_are_sorted_by_what_they_mean_for_a_home(self):
        self.assertEqual([self.shop('음식','한식','백반/한정식'),self.shop('음식','비알코올 ','카페'),self.shop('음식','주점','일반 유흥 주점'),self.shop('음식','주점','생맥주 전문'),
            self.shop('예술·스포츠','유원지·오락','노래방'),self.shop('음식','구내식당·뷔페','구내식당'),self.shop('소매','종합 소매','편의점')],['f','c','n','b','n',None,None])
    def test_counts_and_steps(self):
        p=(37.5,127.0);out=life.rows([('f',37.5010,127.0),('f',37.51,127.0),('n',37.5005,127.0)],[('m','가',37.503,127.0,0,''),('대형마트','나',37.506,127.0,0,'')],{'0':{p}})
        self.assertEqual(out['0']['37.5,127.0'],[1,0,1,0,7,0,0,0,13])
class Sounds(unittest.TestCase):
    def test_only_what_can_be_heard_is_kept(self):
        k=noise.kind
        self.assertEqual(k({'highway':'motorway','lanes':'4','oneway':'yes'}),('fast',8));self.assertEqual(k({'highway':'primary','lanes':'6'}),('road',6))
        self.assertIsNone(k({'highway':'motorway','tunnel':'yes'}));self.assertIsNone(k({'highway':'secondary','lanes':'2'}));self.assertIsNone(k({'highway':'residential','lanes':'4'}))
        self.assertEqual(k({'railway':'subway'}),('rail',0));self.assertIsNone(k({'railway':'subway','layer':'-2'}));self.assertIsNone(k({'railway':'rail','service':'yard'}))
        self.assertEqual(noise.whole({'highway':'primary'}),4);self.assertEqual(noise.whole({'highway':'primary','oneway':'yes','lanes':'3'}),6)
    def test_distance_is_from_the_edge_and_a_runway_counts_only_past_its_end(self):
        L=noise.Lines();L.add((37.5,127.0),(37.5,127.01),('road',6));p=(37.50045,127.005)
        self.assertEqual(noise.around(p,L,[]),[0,45,6,0,0])
        run=[((37.5,126.80),(37.5,126.82),'')]
        self.assertEqual(noise.under((37.5,126.85),run),3);self.assertEqual(noise.under((37.5,126.81),run),0);self.assertEqual(noise.under((37.52,126.85),run),0)
class Face(unittest.TestCase):
    def slab(self,w,h,turn=0,at=(37.4,127.1)):
        """A box w metres along and h deep, its long side turned clockwise from east."""
        k=math.cos(at[0]*math.pi/180);r=math.radians(turn);out=[]
        for x,y in((-w/2,-h/2),(w/2,-h/2),(w/2,h/2),(-w/2,h/2)):
            X,Y=x*math.cos(r)+y*math.sin(r),-x*math.sin(r)+y*math.cos(r);out.append((at[0]+Y/111195,at[1]+X/111195/k))
        return out
    def test_way(self):
        f=lambda *a:face.look(face.box(self.slab(*a)))
        self.assertEqual([f(50,12,t) for t in(0,20,45,-45,90,70,160)],[0,0,2,1,3,3,0])
        self.assertIsNone(f(30,28));L=[(37.4,127.1),(37.4,127.1006),(37.40012,127.1006),(37.40012,127.10013),(37.4005,127.10013),(37.4005,127.1)]
        self.assertIsNone(face.look(face.box(L)))   # bent
    def test_complex(self):
        a=lambda n,**k:{'building':'apartments','name':n,**k};area=({'landuse':'residential','name':'본보기'},self.slab(400,300))
        S=[area,(a('101동'),self.slab(50,12)),(a('102동'),self.slab(50,12,45,(37.4005,127.1))),(a('103동'),self.slab(28,27,0,(37.4005,127.101))),(a(''),self.slab(50,12,90,(37.4,127.101))),(a('201동'),self.slab(50,12,0,(37.41,127.1)))]
        got=face.faces(S,[(37.4002,127.1001),(37.41,127.1)])
        self.assertEqual(got,{(37.4002,127.1001):[4,'101','','102','?']})
        self.assertFalse(face.homes_in(a('상가',**{'building:levels':'2'})));self.assertTrue(face.homes_in({'building':'yes','name':'101동'}));self.assertFalse(face.homes_in({'building':'yes'}))

if __name__=='__main__':unittest.main()
