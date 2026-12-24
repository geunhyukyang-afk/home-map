import unittest
import homes

class Homes(unittest.TestCase):
    def setUp(self):
        self.old=homes.table
        data={('homes','11111'):{'1':['가동',[['1','한빛아파트',1,2,300,'200001','','A'],['1','한빛빌라',3,1,8,'200001','','B'],['2','다솔',1,1,50,'','','C'],['2','다솔 2차',1,1,60,'','','D']]]},
              ('floors','11111'):{'A':[20,15,2],'C':[10,10,1]},
              ('managed','11111'):[{'b':'1','l':'1','n':'한빛','hh':300,'park':350,'heat':'개별난방'},{'b':'1','l':'2','n':'다솔','hh':50,'park':0,'heat':'기타'},{'b':'1','l':'2','n':'다솔2차','hh':60,'park':90,'heat':'지역난방'}]}
        homes.table=lambda k,s:data.get((k,s),{})
    def tearDown(self):homes.table=self.old
    def row(self,**k):return dict({'sg':'11111','rg':'서울 나구 가동','jb':'1','n':'한빛','tr':[['26.01.01',20,1]]},**k)
    def test_apartment_and_villa_on_one_lot_stay_apart(self):
        a,v=self.row(),self.row(n='한빛빌라');homes.attach(a);homes.attach(v,True)
        self.assertEqual((a['hh'],a['top'],a['tlo']),(300,20,15));self.assertEqual(v['hh'],8);self.assertNotIn('top',v)
    def test_name_decides_when_a_lot_has_two(self):
        a=self.row(jb='2',n='다솔',tr=[['26.01.01',3,1]]);homes.attach(a)
        self.assertEqual((a['hh'],a['top'],a.get('tlo')),(50,10,None))
        b=self.row(jb='2',n='모름');self.assertFalse(homes.attach(b));self.assertNotIn('hh',b)
    def test_sale_above_registered_height_drops_the_height(self):
        a=self.row(tr=[['26.01.01',21,1]]);homes.attach(a);self.assertNotIn('top',a);self.assertEqual(a['hh'],300)
    def test_heating_and_parking_come_from_the_same_lot_and_name(self):
        a,v,b,c=self.row(),self.row(n='한빛빌라',heat='지역난방'),self.row(jb='2',n='다솔'),self.row(jb='2',n='다솔 2차')
        for e,villa in ((a,False),(v,True),(b,False),(c,False)):homes.attach(e,villa)
        self.assertEqual((a['heat'],a['park']),('개별난방',1.16));self.assertNotIn('heat',v)
        self.assertNotIn('heat',b);self.assertNotIn('park',b);self.assertEqual((c['heat'],c['park']),('지역난방',1.5))
    def test_parking_is_divided_by_the_homes_the_office_answers_for(self):
        old=homes.table
        def case(office,register=None,floors=None,fees=None,name='한빛'):
            data={('homes','11111'):{'1':['가동',[register or ['1','한빛',1,3,554,'197704','','A']]]},('managed','11111'):[dict({'b':'1','l':'1','n':name,'k':'K1','heat':'개별난방'},**office)],
                  ('floors','11111'):{'A':floors} if floors else {},('fees','11111'):fees or {}}
            homes.table=lambda k,s:data.get((k,s),{});a=self.row(tr=[['26.01.01',3,1]]);homes.attach(a);return a
        try:
            # An office that also answers for the lots next door divides by its own count.
            self.assertEqual(case({'hh':960,'park':1056},['1','한빛',1,5,320,'199303','','A'])['park'],1.1)
            # Nine homes typed for 554: the count set right in the fee file is used, or the register's when the file only says it is wrong.
            self.assertEqual(case({'hh':9,'park':514,'u':'197704'},fees={'K1':['202610',1,1,1,[1,'1'],[1,'1'],10,554]})['park'],0.92)
            self.assertEqual(case({'hh':9,'park':514,'u':'197704'},fees={'K1':0})['park'],0.92)
            # Ten times too many homes for three buildings of nine floors.
            self.assertEqual(case({'hh':2610,'d':3,'park':138},['1','한빛',1,3,261,'198701','','A'],[9,9,3])['park'],0.52)
            # More than six spaces a home is a lot shared with shops, or a slip: nothing is written.
            a=case({'hh':20,'park':181},['1','한빛',1,1,20,'','','A']);self.assertNotIn('park',a);self.assertEqual(a['heat'],'개별난방')
            # The office of another complex on the lot is not this complex at all; a part of the complex still is.
            a=case({'hh':158,'park':100,'u':'199204'},['1','한빛',1,16,918,'199303','','A'],name='다솔6단지');self.assertNotIn('park',a);self.assertNotIn('heat',a)
            a=case({'hh':333,'park':293,'u':'201504'},['1','한빛',1,16,1369,'201504','','A'],name='한빛1단지(임대)');self.assertEqual((a['park'],a['heat']),(0.87,'개별난방'))
        finally:homes.table=old
    def test_office_on_another_lot_is_linked_by_name_and_size(self):
        old=homes.table
        def case(e,managed,register):
            data={('homes','11111'):{'1':['가동',register]},('managed','11111'):managed}
            homes.table=lambda k,s:data.get((k,s),{});a=self.row(tr=[['26.01.01',3,1]],**e);homes.attach(a);return a
        try:
            office={'b':'1','l':'1335','n':'한빛아파트','k':'K1','hh':300,'u':'202106','park':330,'heat':'지역난방'}
            reg=[['1','한빛',1,3,300,'202106','','A']]
            # A rebuilt complex is sold on lot 1 while its office still says 1335.
            a=case({},[office],reg);self.assertEqual((a['heat'],a['park']),('지역난방',1.1))
            # Another size is another complex of the name, and two offices of the name are not decided.
            self.assertNotIn('heat',case({},[dict(office,hh=120)],reg))
            self.assertNotIn('heat',case({},[office,dict(office,l='7',k='K2')],reg))
            # Newer than the register: the year built decides and the office's own count divides the parking.
            a=case({'jb':'9','yr':2021},[office],reg);self.assertEqual((a['heat'],a['park']),('지역난방',1.1));self.assertNotIn('hh',a)
            self.assertNotIn('heat',case({'jb':'9','yr':2018},[office],reg))
            # An office with the exact name and size of the complex on another lot is that complex's, not this one's.
            two=[['1','한빛',1,8,1008,'202006','','A'],['7','다솔메트로원',1,10,1108,'202206','','B']]
            other={'b':'1','l':'1','n':'다솔 메트로원','k':'K3','hh':1108,'u':'202206','park':1179,'heat':'개별난방'}
            self.assertNotIn('heat',case({},[other],two))
            # It stays when it answers for both complexes (another size).
            self.assertEqual(case({},[dict(other,hh=2116)],two)['heat'],'개별난방')
            # Another size, the same month of approval and more homes under the office: rented blocks or a block next door.
            wide=dict(office,l='56-1',hh=360,park=396)
            a=case({},[wide],reg);self.assertEqual((a['heat'],a['park'],a['hh']),('지역난방',1.1,300))
            self.assertNotIn('heat',case({},[dict(wide,u='202107')],reg));self.assertNotIn('heat',case({},[dict(wide,hh=250)],reg))
            # Another complex on the office's lot: the two together must make the office's count.
            both=reg+[['56-1','한빛2차',1,1,60,'202106','','B']]
            self.assertEqual(case({},[wide],both)['park'],1.1);self.assertNotIn('heat',case({},[wide],reg+[['56-1','늘푸른',1,4,673,'202106','','B']]))
            # The building register's parking of this very lot comes before the office that answers for more lots.
            data={('homes','11111'):{'1':['가동',reg]},('managed','11111'):[wide],('ledger','11111'):{'1':{'1':{'hh':300,'park':345}}}}
            homes.table=lambda k,s:data.get((k,s),{});a=self.row(tr=[['26.01.01',3,1]]);homes.attach(a);self.assertEqual(a['park'],1.15)
            data[('ledger','11111')]={'1':{'1':{'hh':900,'park':345}}};a=self.row(tr=[['26.01.01',3,1]]);homes.attach(a);self.assertEqual(a['park'],1.1)
            # A register entry without a lot and an office without one (a complex sold under a block number).
            self.assertEqual(case({'jb':'가-','yr':2021},[dict(wide,l='')],[['','한빛',1,3,300,'202106','','A'],['','다른새단지',1,2,500,'202301','','B']])['park'],1.1)
        finally:homes.table=old
    def test_two_towns_of_one_name_are_told_apart_by_the_lot(self):
        old=homes.table
        data={('homes','11111'):{'1':['화원읍 본리리',[['113-1','한빛',1,2,300,'200001','','A']]],'2':['옥포읍 본리리',[['2590','다솔',1,1,50,'','','C']]]},
              ('managed','11111'):[{'b':'1','l':'113-1','n':'한빛','hh':300,'park':330,'heat':'개별난방'}]}
        homes.table=lambda k,s:data.get((k,s),{})
        try:
            a=self.row(rg='대구 달성군 본리리',jb='113-1');homes.attach(a);self.assertEqual((a['hh'],a['heat'],a['park']),(300,'개별난방',1.1))
            self.assertEqual(homes.towns(self.row(rg='대구 달성군 본리리',jb='9')),set())
            self.assertEqual(homes.towns(self.row(rg='대구 달성군 옥포읍 본리리',jb='9')),{'2'})
        finally:homes.table=old
    def test_complex_without_a_lot_in_the_register_is_found_by_name_and_year(self):
        old=homes.table
        def case(rows,villa=False,**sale):
            data={('homes','11111'):{'1':['가동',rows]},('floors','11111'):{'N':[29,20,9]}}
            homes.table=lambda k,s:data.get((k,s),{})
            e=self.row(**dict({'jb':'가-','n':'새빛 자이','yr':2023,'tr':[['26.01.01',12,1]]},**sale));homes.attach(e,villa);return e
        try:
            new=['','새빛자이',1,9,1052,'202306','','N']
            a=case([new]);self.assertEqual((a['hh'],a['top'],a['tlo']),(1052,29,20))
            self.assertEqual(case([new],jb='1196')['hh'],1052)
            self.assertNotIn('hh',case([new],yr=2021),'another year built')
            self.assertNotIn('hh',case([new],yr=None),'year not known')
            self.assertNotIn('hh',case([new,['','새빛자이',1,2,300,'202306','','M']]),'two of one name')
            self.assertNotIn('hh',case([new],n='새빛자이 2차'),'another name')
            self.assertNotIn('hh',case([new],n='새빛자이',villa=True),'an apartment complex is not a villa')
            # The register has a lot: an apartment complex on the same main number only.
            lot=['산51-18','새빛자이',1,2,160,'202306','','N']
            self.assertEqual(case([lot],jb='산51-19')['hh'],160)
            self.assertNotIn('hh',case([lot],jb='산52-1'))
            self.assertNotIn('hh',case([['603-5','새빛자이',3,1,8,'202306','','N']],villa=True,jb='603-14'),'villas stand lot by lot')
            self.assertEqual(case([['','새빛자이',3,1,8,'202306','','N']],villa=True)['hh'],8)
            # A lot that the register does carry goes first.
            self.assertEqual(case([new,['7','다른 이름',1,1,40,'200001','','M']],jb='7')['hh'],40)
        finally:homes.table=old
    def test_officetel_reports_mark_the_same_building_only(self):
        old=homes.offices;homes.offices=lambda sg:frozenset({('한빛','가동',2004)})
        try:
            a=self.row(yr=2004);homes.attach(a);self.assertEqual(a['mx'],1)
            b=self.row(yr=2005,mx=1);homes.attach(b);self.assertNotIn('mx',b)
        finally:homes.offices=old

if __name__=='__main__':unittest.main()
