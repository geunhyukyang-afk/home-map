import unittest
from datetime import date
from fresh import board,update
T=date(2026,12,23)
def homes(**rows):return {i:('서울' if i<'m' else '부산','단지'+i,'동네','11110',False,r) for i,r in rows.items()}
A=[59.9,50000,5,'26.12.01',False];B=[59.9,51000,7,'26.12.20',False];C=[84.9,70000,3,'26.12.21',True]
class Fresh(unittest.TestCase):
    def test_first_run_calls_nothing_new(self):
        s=update(homes(a=[A,B]),T,{});self.assertEqual((s['keys'],len(s['seen'])),([],2))
    def test_only_unseen_reports_count_and_stay_all_day(self):
        s=update(homes(a=[A]),T,{});s=update(homes(a=[A,B]),T,s);self.assertEqual(len(s['keys']),1)
        s=update(homes(a=[A,B],z=[C]),T,s);self.assertEqual(len(s['keys']),2)
        b=board(homes(a=[A,B],z=[C]),s);self.assertEqual(b['day'],'26.12.23')
        self.assertEqual(b['d']['전국']['apt'][0],2);self.assertEqual(b['d']['부산']['apt'][1][0][4:],[84.9,70000,'26.12.21',3,1])
        s=update(homes(a=[A,B],z=[C]),date(2026,12,24),s);self.assertEqual((s['day'],len(s['keys'])),('26.12.23',2))
        D=[59.9,52000,8,'26.12.22',False];s=update(homes(a=[A,B,D],z=[C]),date(2026,12,24),s);self.assertEqual((s['day'],len(s['keys'])),('26.12.24',1))
    def test_cancelled_report_leaves_and_old_contract_is_ignored(self):
        s=update(homes(a=[A]),T,{});s=update(homes(a=[A,B]),T,s);s=update(homes(a=[A]),T,s);self.assertEqual(s['keys'],[])
        s=update(homes(a=[A,[59.9,1000,3,'26.01.01',False]]),T,s);self.assertEqual(s['keys'],[])
    def test_sudden_growth_is_not_news(self):
        s=update(homes(a=[A]),T,{});many=[[59.9,50000+i,5,'26.12.10',False] for i in range(3100)]
        self.assertEqual(update(homes(a=[A]+many),T,s)['keys'],[])
if __name__=='__main__':unittest.main()
