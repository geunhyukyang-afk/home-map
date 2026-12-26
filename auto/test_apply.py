import unittest
from datetime import date
if __package__:from . import apply as A
else:import apply as A
APT=dict(HOUSE_MANAGE_NO='2026000700',PBLANC_NO='2026000700',HOUSE_NM='해운대  시험 단지',HOUSE_DTL_SECD_NM='민영',SUBSCRPT_AREA_CODE_NM='부산',HSSPLY_ADRES='부산광역시 해운대구 우동 1',TOT_SUPLY_HSHLDCO='1200',RCRIT_PBLANC_DE='2026-12-11',RCEPT_BGNDE='2026-12-21',RCEPT_ENDDE='2026-12-24',SPSPLY_RCEPT_BGNDE='2026-12-21',SPSPLY_RCEPT_ENDDE='2026-12-21',GNRL_RNK1_CRSPAREA_RCPTDE='2026-12-22',GNRL_RNK1_CRSPAREA_ENDDE='2026-12-22',GNRL_RNK1_ETC_AREA_RCPTDE='2026-12-23',GNRL_RNK1_ETC_AREA_ENDDE='2026-12-23',GNRL_RNK2_CRSPAREA_RCPTDE='2026-12-24',GNRL_RNK2_CRSPAREA_ENDDE='2026-12-24',PRZWNER_PRESNATN_DE='2026-12-31',CNTRCT_CNCLS_BGNDE='2027-01-12',CNTRCT_CNCLS_ENDDE='2027-01-14',MVN_PREARNGE_YM='203005',MDHS_TELNO='15990000')
LEFT=dict(HOUSE_MANAGE_NO='2026910400',HOUSE_NM='평택 시험',HOUSE_SECD='04',SUBSCRPT_AREA_CODE_NM='경기',HSSPLY_ADRES='경기도 평택시 고덕동 1',RCRIT_PBLANC_DE='20261218',SUBSCRPT_RCEPT_BGNDE='2026-12-23',SUBSCRPT_RCEPT_ENDDE='2026-12-23',PRZWNER_PRESNATN_DE='2026-12-29')
def api(apt=(APT,),left=(LEFT,),mdl=None):
    def call(name,page,cond):
        rows=list(apt if name=='getAPTLttotPblancDetail' else left if name=='getRemndrLttotPblancDetail' else mdl(cond['cond[HOUSE_MANAGE_NO::EQ]']) if mdl else [])
        return dict(data=rows[(page-1)*1:page*1],matchCount=len(rows),totalCount=99999)
    return call
class T(unittest.TestCase):
    def test_special_city_is_the_same_city(self):
        row=dict(SUBSCRPT_AREA_CODE_NM='경기',HSSPLY_ADRES='경기도 수원특례시 영통구 매탄동 1')
        codes={'41117':['경기도','수원시 영통구']}
        self.assertEqual((A.place(row),A.code(row,codes)),('수원','41117'))
    def test_apt(self):
        x=A.item(APT,False,[dict(HOUSE_TY='084.9500A',LTTOT_TOP_AMOUNT='138,400'),dict(HOUSE_TY='059.9000',LTTOT_TOP_AMOUNT='57350')])
        self.assertEqual(x['reg'],'부산 해운대구');self.assertEqual(x['t'],'해운대 시험 단지')
        self.assertEqual(x['pn'],'2026000700');self.assertNotIn('pn',A.item(LEFT,True))
        self.assertEqual(x['s'],[['공고','2026-12-11'],['특별공급','2026-12-21'],['1순위','2026-12-22','2026-12-23'],['2순위','2026-12-24'],['당첨 발표','2026-12-31'],['계약','2027-01-12','2027-01-14']])
        self.assertEqual(x['price'],[['84㎡ A','13.84억',[84.95,0,0]],['59㎡','5.735억',[59.9,0,0]]])
        two=[dict(HOUSE_TY='084.9500A',SUPLY_AR='112.3456',SUPLY_HSHLDCO='30',LTTOT_TOP_AMOUNT='90000'),dict(HOUSE_TY='084.9100A',SUPLY_AR='999',SUPLY_HSHLDCO='5',LTTOT_TOP_AMOUNT='88000')]
        self.assertEqual(A.prices(two[:1]),[['84㎡ A','9억',[84.95,112.3456,30]]]);self.assertEqual(A.prices(two),[['84㎡ A','8.8억~9억',[0,0,35]]])
    def test_rule(self):
        x=A.item({**APT,'SPECLT_RDN_EARTH_AT':'Y','MDAT_TRGET_AREA_SECD':'N','PARCPRC_ULS_AT':'Y'},False)
        self.assertEqual(x['rule'],['투기과열지구','분양가상한제']);self.assertNotIn('rule',A.item(APT,False))
    def test_left(self):
        x=A.item(LEFT,True)
        self.assertEqual((x['reg'],x['ty'],x['cat']),('평택','무순위(사후)','무순위'));self.assertEqual(x['s'][1],['접수','2026-12-23']);self.assertNotIn('price',x)
    def test_left_special(self):
        x=A.item({**LEFT,'SPSPLY_RCEPT_BGNDE':'2026-12-23','SPSPLY_RCEPT_ENDDE':'2026-12-23'},True);self.assertEqual([s[0] for s in x['s']],['공고','특별공급','당첨 발표'])
        x=A.item({**LEFT,'SPSPLY_RCEPT_BGNDE':'2026-12-23','GNRL_RCEPT_BGNDE':'2026-12-24'},True);self.assertEqual(x['s'][1:3],[['특별공급','2026-12-23'],['일반공급','2026-12-24']])
    def test_one_side_empty_keeps_old(self):
        for kw in (dict(left=()),dict(apt=())):
            with self.assertRaises(ValueError):A.gather(api(**kw),date(2026,12,23),{})
    def test_code(self):
        import json,pathlib
        C=json.loads((pathlib.Path(__file__).parent/'codes.json').read_text());f=lambda s,a:A.code(dict(SUBSCRPT_AREA_CODE_NM=s,HSSPLY_ADRES=a),C)
        self.assertEqual(f('부산','부산광역시 해운대구 우동 1'),'26350');self.assertEqual(f('경기','경기도 수원시 영통구 원천동 1'),'41117')
        self.assertEqual(f('경기','경기도 수원시 원천동 1'),'');self.assertEqual(f('경남','경상남도 고성군 고성읍'),'48820');self.assertEqual(f('광주','광주광역시 북구 운암동')[:2],'12')
        # an address that opens with a project name: the district is read from the bracket, and never guessed
        gum='인천 검단신도시 AB13블록 호반써밋 아라 (인천광역시 검단구 이음4로 101)';sg=f('인천',gum)
        self.assertEqual(C[sg][1],'검단구');self.assertEqual(f('경기','경기도 화성시 신동 동탄2택지개발지구(A57-2블럭)'),'')
        self.assertEqual(f('인천','인천 검단신도시 (인천광역시 검단구 이음로) 인천광역시 연수구 송도동'),'')
        row={**LEFT,'SUBSCRPT_AREA_CODE_NM':'인천','HSSPLY_ADRES':gum}
        self.assertEqual((A.place(row),A.item(row,True,(),C)['reg'],A.item(row,True,(),C)['sg']),('인천','인천 검단구',sg))
        self.assertEqual(A.item({**LEFT,'HSSPLY_ADRES':'경기도 화성시 신동 1'},True,(),C)['reg'],'화성')
        # 세종 has no district name. A notice there must not stop every other notice from being read.
        x=A.item({**LEFT,'SUBSCRPT_AREA_CODE_NM':'세종','HSSPLY_ADRES':'세종특별자치시 산울동 1'},True,(),C);self.assertEqual((x['reg'],x['sg']),('세종','36110'))
        self.assertEqual([x['no'] for x in A.gather(api(left=({**LEFT,'SUBSCRPT_AREA_CODE_NM':'세종','HSSPLY_ADRES':'세종특별자치시 산울동 1'},)),date(2026,12,23),C)],['2026910400','2026000700'])
    def test_unknown(self):
        self.assertIsNone(A.item({**APT,'SUBSCRPT_AREA_CODE_NM':'모름'},False))
        self.assertIsNone(A.item({k:v for k,v in LEFT.items() if 'RCEPT' not in k},True))
        self.assertEqual(A.day('2026-13-40'),'');self.assertEqual(A.prices([dict(HOUSE_TY='084',LTTOT_TOP_AMOUNT='0')]),[])
    def test_gather(self):
        self.assertEqual([x['no'] for x in A.gather(api(),date(2026,12,23))],['2026910400','2026000700'])
        with self.assertRaises(ValueError):A.gather(api(apt=(),left=()),date(2026,12,23))
        with self.assertRaises(ValueError):A.gather(api(mdl=lambda n:[dict(HOUSE_MANAGE_NO='1')]),date(2026,12,23))
        with self.assertRaises(ValueError):A.gather(api(apt=(APT,APT)),date(2026,12,23))
if __name__=='__main__':unittest.main()
