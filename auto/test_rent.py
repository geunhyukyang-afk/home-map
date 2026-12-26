import json,os,tempfile,unittest
from datetime import datetime
from pathlib import Path
from identity import identify
from lease import unsold
from paging import ProviderError
from rent import KST,collect,months,pack,publish,run
NOW=datetime(2026,12,23,1,0,tzinfo=KST)
def row(**kw):
    d=dict(sggCd='11110',umdNm='가동',jibun='1-2',aptNm='가 & 나',mhouseNm='가 & 나',offiNm='가 & 나',excluUseAr='59.9',dealYear='2026',dealMonth='12',dealDay='3',deposit='30,000',monthlyRent='0',floor='7',contractType='신규');d.update(kw)
    return '<item>'+''.join(f'<{k}>{str(v).replace("&","&amp;")}</{k}>' for k,v in d.items())+'</item>'
def page(items,total=None,no=1):
    return f'<response><header><resultCode>000</resultCode></header><body><items>{"".join(items)}</items><totalCount>{len(items) if total is None else total}</totalCount><pageNo>{no}</pageNo></body></response>'.encode()
class Rent(unittest.TestCase):
    def test_months_cross_year(self):
        self.assertEqual(months(datetime(2026,2,1,tzinfo=KST)),['202602','202601','202512','202511','202510','202509'])
    def test_monthly_contracts_keep_deposit_and_rent(self):
        got=collect(lambda *a:page([row(),row(monthlyRent='50'),row(contractType='갱신',deposit='28,000')]),'11110','202612','r')
        self.assertEqual([(x[6],x[7],x[8]) for x in got],[(30000,0,0),(30000,0,50),(28000,1,0)])
    def test_nameless_building_uses_lot_number(self):
        got=collect(lambda *a:page([row(offiNm='')]*7+[row()]),'11110','202612','ro')
        self.assertEqual([x[2] for x in got],['(1-2)']*7+['가 &amp; 나'])
        with self.assertRaises(ValueError):collect(lambda *a:page([row(offiNm='',jibun='')]*7),'11110','202612','ro')
    def test_every_page_is_read(self):
        calls=[]
        def ask(c,m,k,p):calls.append(p);return page([row(floor=p)],2,p)
        self.assertEqual(len(collect(ask,'11110','202612','r')),2);self.assertEqual(calls,[1,2])
    def test_other_district_is_refused(self):
        with self.assertRaises(ValueError):collect(lambda *a:page([row(sggCd='11140')]),'11110','202612','r')
    def test_complexes_without_any_sale_are_marked(self):
        with tempfile.TemporaryDirectory() as d:
            hist,facts=Path(d)/'hist',Path(d)/'facts';[(facts/k).mkdir(parents=True) for k in ('homes','managed')]
            ref=lambda name:identify(('11110','가동','1-2',name),False,{})[1][:16]
            built=dict(팔린단지=2000,휴먼시아1단지=2008,새단지=2025,작은집=2010,이름만같은아파트=2005,분양단지=2020,새공공=2026,섞인단지=2015,민간임대=2025,행복주택=2022,엇갈린단지=2000);built['나 &amp; 다']=2001
            homes={ref(n):['가동',n,y] for n,y in built.items()}
            (facts/'homes/11110.json').write_text(json.dumps({'1111010100':['가동',[['1','작은집',1,1,30,'201001','','x']]]}))
            office=lambda n,l,form,**k:dict(k='A',n=n,l=l,b='1111010100',form=form,**k)
            (facts/'managed/11110.json').write_text(json.dumps([office('분양단지','3','분양',own=9),office('관리소가 적은 다른 이름','4','임대',pub=9),office('민간임대','5','임대',pri=9),office('섞인단지','7','혼합',own=9,pub=2),office('행복주택','6','임대',pri=9),office('이웃 임대','8','임대',pub=9),office('엇갈린단지','9','분양',own=9),office('팔린단지','10','혼합',own=9,pub=2)]))
            def save(y,keys):(hist/str(y)).mkdir(parents=True,exist_ok=True);(hist/str(y)/'11110.json').write_text(json.dumps({k:[] for k in keys}))
            for y in (2023,2024):save(y,['가동|1-2|팔린단지'])
            save(2025,['가동|1-2|나 & 다','가동|9|이름만같은'])
            save(2026,['가동|1-2|팔린단지']);lot={ref('새공공'):'4',ref('엇갈린단지'):'8'}
            S=lambda *n:sorted(map(ref,n));ask=lambda **k:unsold('11110',homes,2026,hist=hist,facts=facts,**k)
            # 분양이라고 적힌 곳은 매매가 없어도 빼고, 임대라고 적힌 곳은 새로 지었어도 고른다. 이름이 달라도 지번으로 잇는다. 지번과 이름이 다르게 말하는 곳은 q에만 둔다.
            all=dict(q=S('휴먼시아1단지','섞인단지','새공공','민간임대','행복주택','엇갈린단지'),qp=S('새공공','행복주택'),qr=S('민간임대'),qm=S('섞인단지','팔린단지'));self.assertEqual(ask(lot=lot),all)
            self.assertNotIn(ref('새공공'),ask()['q'])
            # 새해에 올해 파일이 아직 없어도 고르고, 지난 자료가 빠져 있으면 고르지 않는다.
            (hist/'2026/11110.json').unlink();self.assertEqual(ask(lot=lot),all)
            (hist/'2024/11110.json').unlink();self.assertEqual(ask(lot=lot),dict(q=[],qp=[],qr=[],qm=[]))
    def test_publish_waits_for_all_months_and_matches_sales_identity(self):
        with tempfile.TemporaryDirectory() as d:
            base,out=Path(d)/'a',Path(d)/'o'
            def ask(c,m,k,p):
                if k=='rv':raise ProviderError('접근 거부')
                return page([row(dealYear=m[:4],dealMonth=int(m[4:]))])
            count,refused,left=run(NOW,{'11110':[]},ask,budget=5,base=base)
            self.assertEqual(count['ok'],5);publish(NOW,{'11110':[]},{},base,out);self.assertFalse((out/'11110.json').exists())
            count,refused,left=run(NOW,{'11110':[]},ask,base=base);self.assertIn('rv',refused)
            publish(NOW,{'11110':[]},{},base,out);data=json.loads((out/'11110.json').read_text())
            ref=identify(('11110','가동','1-2','가 &amp; 나'),False,{})[1][:16]
            self.assertEqual(data['d'][ref][0][0],59.9);self.assertEqual(len(data['d'][ref][0][1]),5);self.assertEqual(data['from'],'26.07')
            self.assertFalse((out/'v11110.json').exists())
    def test_monthly_goes_to_its_own_file_with_names(self):
        with tempfile.TemporaryDirectory() as d:
            base,out=Path(d)/'a',Path(d)/'o'
            def ask(c,m,k,p):
                when=dict(dealYear=m[:4],dealMonth=int(m[4:]))
                return page([row(**when),row(deposit='1,000',monthlyRent='70',buildYear='1999',**when)])
            run(NOW,{'11110':[]},ask,base=base);publish(NOW,{'11110':[]},{},base,out)
            whole,monthly=[json.loads((out/f'{x}11110.json').read_text()) for x in ('','m')]
            ref=identify(('11110','가동','1-2','가 &amp; 나'),False,{})[1][:16]
            self.assertEqual(whole['d'][ref][0][1][-1],['26.12.03',7,30000]);self.assertNotIn('n',whole)
            self.assertEqual(monthly['d'][ref][0][1][-1],['26.12.03',7,1000,70]);self.assertEqual(monthly['n'][ref],['가동','가 & 나',1999])
            self.assertTrue((out/'mv11110.json').exists())
    def test_monthly_lines_are_counted(self):
        a=['26.10.19',12,1000,70]
        self.assertEqual(pack([a,a],4),[a+[0,2]]);self.assertEqual(pack([a+[1]],4),[a+[1]])
    def test_same_lines_become_a_count_and_last_new_contract_stays(self):
        a=['26.10.19',12,45500,1]
        self.assertEqual(pack([a,a,a]),[a+[3]]);self.assertEqual(pack([['26.10.19',12,45500]]*2),[['26.10.19',12,45500,0,2]])
        got=pack([['26.07.01',5,40000]]+[['26.1%d.01'%(k%3),k,45000,1] for k in range(1,8)])
        self.assertEqual((len(got),got[0]),(5,['26.07.01',5,40000]))
    def test_unreachable_machine_stops_early(self):
        calls=[]
        def ask(*a):calls.append(a);raise OSError('unreachable')
        with tempfile.TemporaryDirectory() as d:
            count,refused,left=run(NOW,{str(i):[] for i in range(20)},ask,base=Path(d))
        self.assertIn('net',refused);self.assertLess(len(calls),40);self.assertEqual(left,360);self.assertGreater(count['later'],300)
if __name__=='__main__':unittest.main()
