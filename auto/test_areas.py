"""거래가 많은 면적에서 석 달치가 모두 남고, 덜어 낸 만큼 1년 숫자가 따로 남는지 본다."""
import unittest
from datetime import date,timedelta
from areas import by_area,text,trade

TODAY=date(2026,12,23)
def sale(back,price,area=84.0,floor=5,direct=False):return (area,price,2000,floor,text(TODAY-timedelta(days=back)),direct)

class Areas(unittest.TestCase):
    def test_busy_area_keeps_three_months_and_counts_the_year(self):
        rows=[sale(d,1000+d) for d in range(0,360,3)]
        ar,main,rest,y=by_area(rows,TODAY)
        self.assertEqual((ar,rest),(84.0,[]))
        self.assertEqual(len([r for r in main if r[4]>=text(TODAY-timedelta(days=92))]),31)
        self.assertEqual(y[:4],[120,1000,1357,'26.12'])
        self.assertEqual(y[4][0],sum(r[4].startswith('26.12') for r in rows))
        self.assertEqual(y[4][5],sum(r[4].startswith('26.07') for r in rows))
    def test_quiet_area_is_whole(self):
        rows=[sale(d,1000) for d in (400,300,200)]
        self.assertIsNone(by_area(rows,TODAY)[3])
        self.assertEqual(len(by_area(rows,TODAY)[1]),3)
    def test_second_area(self):
        rows=[sale(d,1000) for d in range(0,300,10)]+[sale(d,700,59.0) for d in range(0,290,10)]
        rest=by_area(rows,TODAY)[2]
        self.assertEqual(rest[0][0],59.0);self.assertEqual(rest[0][5][0],29)
        self.assertEqual(len(by_area(rows+[sale(1,500,40.0)],TODAY)[2][0]),5)
    def test_registered_sale_is_marked_after_direct(self):
        r=sale(1,1000);self.assertEqual(trade(r)[3:],[])
        self.assertEqual([trade(r[:5]+(d,g))[3:] for d,g in ((False,True),(True,True),(True,False))],[[0,1],[1,1],[1]])

if __name__=='__main__':unittest.main()
