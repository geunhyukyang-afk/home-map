"""python3 -m unittest auto/facts/test_facts.py"""
import sys,unittest
from pathlib import Path
sys.path.insert(0,str(Path(__file__).parent))
import build,kapt,ledger,near,prices,renew,spots,stations,walk,zones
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
class Ledger(unittest.TestCase):
    def row(self,bun,ji='',**k):return dict(dict(platGbCd='0',bun=bun,ji=ji,mainAtchGbCd='0',mainPurpsCdNm='공동주택',hhldCnt=8,grndFlrCnt=5,ugrndFlrCnt=0,rideUseElvtCnt=0,oudrAutoUtcnt=6,
        useAprDay='20200907',strctCdNm='철근콘크리트구조',rserthqkDsgnApplyYn='1'),**k)
    def test_only_the_home_counts(self):
        rows=[self.row('0024','0019'),self.row('0024','0019',mainPurpsCdNm='제1종근린생활시설',hhldCnt=0,rideUseElvtCnt=3),self.row('0024','0019',mainAtchGbCd='1',oudrAutoUtcnt=9)]
        self.assertEqual(ledger.summary(rows),dict(d=1,top=5,lift=0,hh=8,park=6,u='202009',frame='철근콘크리트',quake=1));self.assertIsNone(ledger.summary(rows[1:2]))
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
    def test_shop_names(self):
        s=lambda k,n:near.shop(dict(상권업종소분류명=k,상호명=n,지점명=''))
        self.assertEqual((s('슈퍼마켓','청구마트'),s('슈퍼마켓','롯데마트문화비'),s('편의점','씨유')),(('m','청구마트'),None,('c','씨유')))
        self.assertEqual(near.clinic('(의)서일의료재단기장병원'),'기장병원')
        self.assertEqual((s('입시·교과학원','가수학'),s('음악학원','나피아노'),s('요가/필라테스 학원','다'),s('컴퓨터 학원','업소명없음')),(('a','가수학'),('s','나피아노'),None,None))
class Renew(unittest.TestCase):
    H=[('대치동','316','은마',1979,4424),('대치동','511','한보미도맨션1',1983,1204),('대치동','511','한보미도맨션2',1985,1232),('개포동','185','개포주공6단지',1983,1060),('개포동','185','개포주공7단지',1983,900),
        ('개포동','12','개포주공6단지',2019,1000),('시흥동','109-1','무지개',1980,639),('시흥동','105-1','무지개',1981,22),('금곡동','159-59','서울',1986,365),('신림동','1','신림빌라',1990,8)]
    def test_only_a_name_without_doubt(self):
        j=lambda z,k='재건축',n=0:renew.join(z,self.H,k,n)
        self.assertEqual((j('은마아파트',n=5893),j('개포주공6,7단지',n=2698),j('금곡2(서울아파트)',n=542)),([('대치동','316')],[('개포동','185')],[('금곡동','159-59')]))
        # two blocks of one name, a part of a town, a redevelopment zone named after its town, a name nobody has
        self.assertEqual((j('무지개아파트'),j('무지개아파트',n=993),j('신림8','재개발'),j('신림1'),j('대치미도아파트',n=3914),j('한강맨션')),([],[('시흥동','109-1')],[],[],[],[]))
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
if __name__=='__main__':unittest.main()
