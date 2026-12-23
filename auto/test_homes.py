import unittest
import homes

class Homes(unittest.TestCase):
    def setUp(self):
        self.old=homes.table
        data={('homes','11111'):{'1':['가동',[['1','한빛아파트',1,2,300,'200001','','A'],['1','한빛빌라',3,1,8,'200001','','B'],['2','다솔',1,1,50,'','','C'],['2','다솔 2차',1,1,60,'','','D']]]},
              ('floors','11111'):{'A':[20,15,2],'C':[10,10,1]}}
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
    def test_officetel_reports_mark_the_same_building_only(self):
        old=homes.offices;homes.offices=lambda sg:frozenset({('한빛','가동',2004)})
        try:
            a=self.row(yr=2004);homes.attach(a);self.assertEqual(a['mx'],1)
            b=self.row(yr=2005,mx=1);homes.attach(b);self.assertNotIn('mx',b)
        finally:homes.offices=old

if __name__=='__main__':unittest.main()
