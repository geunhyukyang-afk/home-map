import unittest
import rates
from rates import Skip

BOK='<table><tbody>'+''.join(f'<tr><td>{y}</td><td>{m}월 {d}일</td><td>{v}</td></tr>' for y,m,d,v in [
 ('2026','11','26','3.25'),('2026','08','27','3.00'),('2026','07','16','2.75'),('2025','05','29','2.50'),('2025','02','25','2.75'),
 ('2024','11','28','3.00'),('2024','10','11','3.25'),('2023','01','13','3.50'),('2022','11','24','3.25'),('2022','10','12','3.00'),('2022','08','25','2.50')])+'</tbody></table>'

class Rates(unittest.TestCase):
    def test_base_rate_is_the_top_row(self):
        self.assertEqual(rates.base_of(BOK,'2026-12-25'),dict(v=3.25,asof='2026-11-26',prev=3.0))
    def test_a_broken_base_table_is_refused(self):
        self.assertRaises(Skip,rates.base_of,'<p>점검 중</p>','2026-12-25')
        self.assertRaises(Skip,rates.base_of,BOK.replace('3.25','9.25',1),'2026-12-25')
        self.assertRaises(Skip,rates.base_of,BOK,'2026-11-01')  # a date in the future
    def test_bogeum_takes_the_latest_rate_already_in_force(self):
        rows=rates.rows_of({'body':{'items':[{'applyDy':'20261101','interest_10y':'4.05','interest_15y':'4.15','interest_20y':'4.2','interest_30y':'4.25'},
          {'applyDy':'20261201','interest_10y':'4.15','interest_15y':'4.25','interest_20y':'4.3','interest_30y':'4.35'},
          {'applyDy':'20270101','interest_10y':'9','interest_15y':'9','interest_20y':'9','interest_30y':'9'}]}})
        self.assertEqual(rates.bogeum_of(rows,'2026-12-25'),dict(rows=[[10,4.15],[15,4.25],[20,4.3],[30,4.35]],asof='2026-12-01'))
    def test_a_missing_or_wild_rate_is_refused(self):
        self.assertRaises(Skip,rates.bogeum_of,[{'applyDy':'20261201','interest_10y':'4.1'}],'2026-12-25')
        self.assertRaises(Skip,rates.bogeum_of,[{'applyDy':'20261201','interest_10y':'41','interest_15y':'4','interest_20y':'4','interest_30y':'4'}],'2026-12-25')
        self.assertRaises(Skip,rates.bogeum_of,[],'2026-12-25')
    def test_didim_rows_by_income(self):
        r={'applyDy':'2026-12-01',**{f'interest_{y}y_{i}':str(2+n/10+j/100) for n,y in enumerate((10,15,20,30)) for j,i in enumerate((2000,4000,6000))}}
        got=rates.didim_of([r],'2026-12-25')
        self.assertEqual(got['asof'],'2026-12-01');self.assertEqual(got['rows'][0],[2000,[2.0,2.1,2.2,2.3]]);self.assertEqual(got['rows'][2][1][3],2.32)
    def page(self,n=12,**kw):
        base=[dict(fin_co_no='1',fin_prdt_cd=str(i),kor_co_nm='가은행',fin_prdt_nm=f'상품{i}',dcls_month='202612') for i in range(n)]
        opt=[dict(fin_co_no='1',fin_prdt_cd=str(i),mrtg_type_nm='아파트',rpay_type_nm='분할상환방식',lend_rate_type_nm='고정금리',lend_rate_min=4+i/10,lend_rate_max=5+i/10,lend_rate_avg=4.5) for i in range(n)]
        return {'result':dict(err_cd='000',max_page_no=1,baseList=base,optionList=opt,**kw)}
    def test_bank_products_join_names_and_rates(self):
        got=rates.bank_of([self.page()])
        self.assertEqual(got['asof'],'2026-12');self.assertEqual(len(got['rows']),12)
        self.assertEqual(got['rows'][0],dict(bank='가은행',name='상품0',type='고정',min=4.0,max=5.0,avg=4.5,pay='분할상환방식',loan='아파트'))
    def test_bank_errors_and_thin_answers_are_refused(self):
        self.assertRaises(Skip,rates.bank_of,[{'result':{'err_cd':'010','err_msg':'미등록 인증키'}}])
        self.assertRaises(Skip,rates.bank_of,[self.page(3)])
    def test_a_failure_keeps_the_last_good_value_and_its_time(self):
        old=dict(v=3.25,asof='2026-11-26',prev=3.0,ok='2026-12-24 07:20',src='x',url='y')
        def fail():raise Skip('연결 안 됨')
        got,why=rates.merge(old,'base',fail,'2026-12-25 07:20')
        self.assertEqual((got['v'],got['ok'],got['fail'],got['why']),(3.25,'2026-12-24 07:20','2026-12-25 07:20','연결 안 됨'));self.assertEqual(why,'연결 안 됨')
        got,why=rates.merge(got,'base',lambda:dict(v=3.5,asof='2026-12-25',prev=3.25),'2026-12-26 07:20')
        self.assertEqual((got['v'],got['ok'],why),(3.5,'2026-12-26 07:20',None));self.assertNotIn('fail',got)
    def test_never_received_has_no_value_and_no_ok(self):
        def fail():raise Skip('열쇠 없음 (FINLIFE_KEY)')
        got,_=rates.merge(None,'banks',fail,'2026-12-25 07:20')
        self.assertNotIn('ok',got);self.assertNotIn('rows',got);self.assertEqual(got['why'],'열쇠 없음 (FINLIFE_KEY)')
    def test_a_failed_call_never_tells_the_address(self):
        try:rates.fetch('https://127.0.0.1:9/x?serviceKey=SECRETVALUE',2)
        except Skip as e:self.assertNotIn('SECRET',str(e))
        else:self.fail()

if __name__=='__main__':unittest.main()
