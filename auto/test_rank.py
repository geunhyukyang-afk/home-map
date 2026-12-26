import unittest
from datetime import date
import random
from rank import affordable,build
T=date(2026,12,23)
def place(rows,villa=0):return ('서울','단지','서울 마포구','11440',villa,rows)
class Rank(unittest.TestCase):
    def test_most_sales_lead_without_bulk_days(self):
        sold=lambda n,days:[[59.9,50000,5,f'26.12.{1+i%days:02}',False] for i in range(n)]
        places={'bulk':place([[59.9,50000,5,'26.12.15',False]]*60),'half':place(sold(3,3)+[[59.9,50000,5,'26.12.15',False]]*4),'days':place(sold(14,14)),'most':place(sold(20,10)),'few':place([[59.9,50000,5,'26.12.15',False]]*2)}
        rows=build(places,T,True)['전국']['apt']['vol']
        self.assertEqual([(r[0],r[5],r[7]) for r in rows],[('most',20,10),('days',14,14),('few',2,1)])
        self.assertEqual({r[0] for r in affordable(places,T)['서울']['apt']['vol']},{'most','days','few'})
    def test_studio_complexes_and_old_sales_are_left_out(self):
        places={'studio':place([[20,10000,5,'26.12.15',False]]),'old':place([[59.9,1,5,'26.11.23',False]]),'villa':place([[20,1,5,'26.12.15',False]],1)}
        out=build(places,T,True)['전국']
        self.assertNotIn('vol',out.get('apt',{}));self.assertEqual(out['villa']['vol'][0][0],'villa')
    def test_any_budget_gets_its_true_first_ten(self):
        pick=random.Random(7);places={}
        for n in range(400):
            base=pick.randrange(5000,150000,100);rows=[]
            for area in (59.9,84.9):
                rows+=[[area,base+pick.randrange(-3000,3000,100),5,'26.11.10',False],[area,base+pick.randrange(-3000,3000,100),6,f'26.12.{pick.randrange(1,23):02}',False]]
            places[f'c{n:03}']=place(rows)
        fit=affordable(places,T)['서울']['apt']
        self.assertLess(len(fit['up']),200)
        for cap in (4000,9000,21000,47000,99000,200000):
            for key,price in (('up',lambda r:r[6][2]),('dn',lambda r:r[6][2]),('pk',lambda r:r[6][2]),('vol',lambda r:r[8][2])):
                first=lambda rows:list(dict.fromkeys(r[0] for r in rows if price(r)<=cap))[:10]
                whole=affordable(places,T,top=10**6)['서울']['apt'][key]
                self.assertEqual(first(fit[key]),first(whole),(cap,key))
if __name__=='__main__':unittest.main()
