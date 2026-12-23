"""python3 -m unittest auto/facts/test_facts.py"""
import sys,unittest
from pathlib import Path
sys.path.insert(0,str(Path(__file__).parent))
import build,prices,spots,stations,walk,zones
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
    def test_blank_is_not_zero(self):
        e=dict(kaptCode='A1',kaptName='가',bjdCode='1111010100',as1='서울특별시',as2='종로구',as3='청운동',as4=None)
        row=build.managed(e,dict(kaptCode='A1',kaptAddr='서울특별시 종로구 청운동 73- 가',kaptdaCnt=240.0,hoCnt=120,kaptUsedate='20040517'),dict(kaptCode='A1',kaptdPcnt='0',kaptdPcntu=''),P)
        self.assertEqual((row['l'],row['hh'],row['u']),('73',120,'200405'));self.assertNotIn('park',row)
        with self.assertRaises(ValueError):build.managed(e,dict(kaptCode='B'),dict(kaptCode='A1'),P)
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
