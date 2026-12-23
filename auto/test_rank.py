import unittest
from datetime import date
from rank import build
T=date(2026,12,23)
def place(rows,villa=0):return ('서울','단지','서울 마포구','11440',villa,rows)
class Rank(unittest.TestCase):
    def test_days_lead_over_one_bulk_day(self):
        places={'bulk':place([[59.9,50000,5,'26.12.15',False]]*60),'steady':place([[59.9,50000,5,f'26.12.{d:02}',False] for d in range(1,15)])}
        rows=build(places,T,True)['전국']['apt']['vol']
        self.assertEqual([(r[0],r[5],r[7]) for r in rows],[('steady',14,14),('bulk',60,1)])
    def test_studio_complexes_and_old_sales_are_left_out(self):
        places={'studio':place([[20,10000,5,'26.12.15',False]]),'old':place([[59.9,1,5,'26.11.23',False]]),'villa':place([[20,1,5,'26.12.15',False]],1)}
        out=build(places,T,True)['전국']
        self.assertNotIn('vol',out.get('apt',{}));self.assertEqual(out['villa']['vol'][0][0],'villa')
if __name__=='__main__':unittest.main()
