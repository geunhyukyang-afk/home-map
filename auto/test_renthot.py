import json,tempfile,unittest
from datetime import date
from pathlib import Path
from renthot import build,last_new,publish
T=date(2026,12,27)
def put(base,code,whole,monthly,names,**more):
    (base/f'{code}.json').write_text(json.dumps({'upd':'26.12.27','from':'26.07','d':whole}))
    (base/f'm{code}.json').write_text(json.dumps({'upd':'26.12.27','from':'26.07','n':names,**more,'d':monthly}))
class RentHot(unittest.TestCase):
    def test_latest_new_contract_only(self):
        # 갱신 계약이 더 최근이어도 새 계약을 고른다. 건수가 붙은 줄도 새 계약이다.
        self.assertEqual(last_new([[59.9,[['26.12.01',3,30000,0,2],['26.12.20',4,25000,1]]]],False,'26.10.28'),(59.9,['26.12.01',3,30000]))
        self.assertEqual(last_new([[59.9,[['26.12.01',3,1000,70],['26.12.20',4,1000,60,1]]]],True,'26.10.28'),(59.9,['26.12.01',3,1000,70]))
        self.assertIsNone(last_new([[59.9,[['26.12.20',4,25000,1]]]],False,'26.10.28'))
        self.assertIsNone(last_new([[59.9,[['26.08.01',4,25000]]]],False,'26.10.28'))
    def test_tiny_and_odd_prices_are_left_out(self):
        self.assertIsNone(last_new([[24.1,[['26.12.20',4,9000]]]],False,'26.10.28'))
        rows=[['26.11.01',3,40000],['26.11.05',5,42000],['26.12.20',4,9000]]
        self.assertEqual(last_new([[84.9,rows]],False,'26.10.28')[1],['26.11.05',5,42000])
    def test_lease_only_complexes_are_left_out_and_nation_alternates(self):
        with tempfile.TemporaryDirectory() as d:
            b=Path(d);one=lambda day:[[59.9,[[day,3,30000]]]]
            put(b,'11110',{'a':one('26.12.20'),'b':one('26.12.19'),'c':one('26.12.21'),'e':one('26.12.22')},{},{'a':['가동','가',2001],'b':['가동','나',2001],'c':['가동','다'],'e':['가동','행복주택']},qp=['c'])
            put(b,'26110',{'z':one('26.12.01')},{},{'z':['나동','라',1999]})
            got=build({'11110':'서울','26110':'부산','99999':'없음'},b,T)
            self.assertEqual([r[1] for r in got['d']['서울']['jeon']],['a','b'])
            self.assertEqual([r[1] for r in got['d']['전국']['jeon']],['a','z','b']);self.assertEqual(got['d']['전국']['wol'],[]);self.assertEqual(got['upd'],'26.12.27')
    def test_nothing_is_written_without_data(self):
        with tempfile.TemporaryDirectory() as d:
            b=Path(d);(b/'i.json').write_text(json.dumps({'d':{'서울':{'sg':{'11110':[]}}}}))
            self.assertEqual(publish(T,b,b/'i.json'),{});self.assertFalse((b/'hot.json').exists())
    def test_villa_and_office_keep_small_homes(self):
        with tempfile.TemporaryDirectory() as d:
            b=Path(d)
            for code,area in (('o11110',22.5),('mo11110',22.5)):(b/f'{code}.json').write_text(json.dumps({'upd':'26.12.27','from':'26.07','n':{'a':['가동','가']},'d':{'a':[[area,[['26.12.20',3,1000,60] if code[0]=='m' else ['26.12.20',3,9000]]]]}}))
            got=build({'11110':'서울'},b,T,head='o')['d']['서울'];self.assertEqual((got['jeon'][0][3],got['wol'][0][4]),(22.5,['26.12.20',3,1000,60]))
if __name__=='__main__':unittest.main()
