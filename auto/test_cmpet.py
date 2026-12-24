import unittest
from datetime import datetime
if __package__:from . import cmpet as C,apply as A
else:import cmpet as C,apply as A
NO='2026000560'
def rank(ty,n,code,area,got,how,**more):return dict(HOUSE_MANAGE_NO=NO,PBLANC_NO=NO,HOUSE_TY=ty,SUPLY_HSHLDCO=n,SUBSCRPT_RANK_CODE=code,RESIDE_SECD={'해당지역':'01','기타지역':'02','기타경기':'03'}[area],RESIDE_SENM=area,REQ_CNT=got,CMPET_RATE=how,**more)
RANKS=[rank('084.9409A',51,1,'기타지역','132','-'),rank('084.9409A',51,1,'해당지역','707','13.86',LWET_SCORE=56,TOP_SCORE=69,AVRG_SCORE=61),rank('084.9409A',51,2,'해당지역','0','-',LWET_SCORE=0,TOP_SCORE=0,AVRG_SCORE=0),
    rank('059.9000 ',10,1,'해당지역','4','(△6)'),rank('059.9000 ',10,1,'기타경기','3','(△3)'),rank('059.9000 ',10,2,'해당지역','1,200','400.00')]
SCORES=[dict(HOUSE_MANAGE_NO=NO,HOUSE_TY='084.9409A',RESIDE_SENM='해당지역',LWET_SCORE='56',TOP_SCORE='69',AVRG_SCORE='60.89'),dict(HOUSE_MANAGE_NO=NO,HOUSE_TY='084.9409A',RESIDE_SENM='기타지역',LWET_SCORE='0',TOP_SCORE='0',AVRG_SCORE='0'),
    dict(HOUSE_MANAGE_NO=NO,HOUSE_TY='059.9000 ',RESIDE_SENM='해당지역',LWET_SCORE='-',TOP_SCORE='-',AVRG_SCORE='-')]
SPECIAL=[dict(HOUSE_MANAGE_NO=NO,HOUSE_TY='084.9409A',SPSPLY_HSHLDCO=59,NWWDS_NMTW_HSHLDCO=16,CRSPAREA_NWWDS_NMTW_CNT=158,ETC_AREA_NWWDS_NMTW_CNT=31,OLD_PARNTS_SUPORT_HSHLDCO=3,CRSPAREA_OPS_CNT=4,YGMN_HSHLDCO=0,INSTT_RECOMEND_HSHLDCO=11,INSTT_RECOMEND_DCSN_CNT=2,INSTT_RECOMEND_PREPAR_CNT=2)]
X=dict(no=NO,cat='분양',ty='민영 분양',s=[['공고','2026-11-13'],['특별공급','2026-11-23'],['1순위','2026-11-25'],['2순위','2026-11-26'],['당첨 발표','2026-12-03'],['계약','2026-12-14','2026-12-16']])
def api(**rows):
    def call(name,page,cond):
        got=rows.get(name,[]);assert cond=={'cond[HOUSE_MANAGE_NO::EQ]':NO}
        return dict(data=got if page==1 else [],matchCount=len(got),totalCount=99999)
    return call
class T(unittest.TestCase):
    def test_values_as_published(self):
        self.assertEqual([C.rate(v) for v in ('13.86','1,042.00','(△52)','-',None,'0.00')],['13.86','1042.00','-52','','','0.00'])
        self.assertEqual([C.score(v) for v in ('56','60.89',44,'-','0',-1,None)],[56,60.89,44,None,None,None,None])
        for bad in ('미달','△5'):
            with self.assertRaises(ValueError):C.rate(bad)
        with self.assertRaises(ValueError):C.score('120')
        with self.assertRaises(ValueError):C.count('많음')
    def test_apt(self):
        b,a=C.apt(RANKS,SCORES,SPECIAL)  # small homes first
        self.assertEqual(a,dict(ty='84㎡ A',n=51,r=[[1,'해당지역',707,'13.86'],[1,'기타지역',132,'']],g=[['해당지역',56,69,60.89]],sn=59,s=[['신혼부부',16,158,0,31],['노부모부양',3,4,0,0],['기관추천',11,2,0,0]]))
        # a shortage keeps its size, later rows stay in the order homes are handed out
        self.assertEqual(b,dict(ty='59㎡',n=10,r=[[1,'해당지역',4,'-6'],[1,'기타경기',3,'-3'],[2,'해당지역',1200,'400.00']]))
    def test_scores_fall_back_to_the_rank_rows(self):
        self.assertEqual(C.apt(RANKS,[],[])[1]['g'],[['해당지역',56,69,61]])
    def test_same_name_twice_gets_the_exact_area(self):
        rows=[rank('084.9409A',5,1,'해당지역','9','1.80'),rank('084.1200A',5,1,'해당지역','9','1.80')]
        self.assertEqual([t['ty'] for t in C.apt(rows,[],[])],['84.12㎡ A','84.9409㎡ A'])
        # shown from the small homes, A before B whatever the exact area
        self.assertEqual(list(C.names([dict(HOUSE_TY=t) for t in ('084.9900B','059.9950B','084.9950A','059.9990A','101.0000 ')]).values()),['59㎡ A','59㎡ B','84㎡ A','84㎡ B','101㎡'])
        with self.assertRaises(ValueError):C.names([dict(HOUSE_TY='084.1A1'),dict(HOUSE_TY='084.1A2'),dict(HOUSE_TY='84.1A1')])
    def test_left_and_cancel(self):
        self.assertEqual(C.left([dict(HOUSE_TY='084.7576A',SUPLY_HSHLDCO=2,REQ_CNT='1417',CMPET_RATE='708.50')]),[dict(ty='84㎡ A',n=2,r=[['',1417,'708.50']])])
        row=dict(HOUSE_TY='084.9600D',SUPLY_HSHLDCO=1,NORMAL_HSHLDCO=0,NORMAL_REQ_CNT='0',NORMAL_CMPET_RATE='0.00',NWWDS_HSHLDCO=1,NWWDS_REQ_CNT='10503',NWWDS_CMPET_RATE='10,503.00')
        self.assertEqual(C.cancel([row]),[dict(ty='84㎡ D',n=1,k=[['신혼부부',1,10503,'10503.00']])])
    def test_changed_shape_is_refused(self):
        for bad in (dict(SUBSCRPT_RANK_CODE=3),dict(RESIDE_SENM='해외'),dict(REQ_CNT='?'),dict(CMPET_RATE='높음'),dict(HOUSE_TY='')):
            with self.assertRaises(ValueError):C.apt([{**RANKS[1],**bad}],[],[])
        with self.assertRaises(ValueError):C.apt([RANKS[1],{**RANKS[0],'SUPLY_HSHLDCO':50}],[],[])
        with self.assertRaises(ValueError):C.own([dict(HOUSE_MANAGE_NO='1')],NO)
    def test_when_to_ask_again(self):
        at=lambda t:datetime.strptime(t,'%Y-%m-%d %H:%M')
        self.assertFalse(C.due(X,'',at('2026-11-22 23:00')));self.assertTrue(C.due(X,'',at('2026-11-23 00:10')))
        # until the day after the winners are shown: every six hours; later: once a day
        self.assertFalse(C.due(X,'2026-12-04 06:00',at('2026-12-04 11:00')));self.assertTrue(C.due(X,'2026-12-04 06:00',at('2026-12-04 11:40')))
        self.assertFalse(C.due(X,'2026-12-05 06:00',at('2026-12-05 20:00')));self.assertTrue(C.due(X,'2026-12-05 06:00',at('2026-12-06 05:10')))
    def test_gather_keeps_what_it_had(self):
        saved={};now=datetime(2026,12,5,9,0);ok=api(getAPTLttotPblancCmpet=RANKS,getAptLttotPblancScore=SCORES,getAPTSpsplyReqstStus=SPECIAL)
        index,asked,failed=C.gather(ok,[X],{},now,saved.__setitem__)
        self.assertEqual((index,asked,failed,saved[NO]['k'],saved[NO]['at'],len(saved[NO]['t'])),({NO:['2026-12-05 09:00',1]},1,0,'apt','2026-12-05 09:00',2))
        # nothing new within a day, an odd answer or an empty one later: the file and its mark stay
        self.assertEqual(C.gather(ok,[X],index,datetime(2026,12,5,20,0),saved.__setitem__)[1],0)
        later=datetime(2026,12,6,10,0);odd=api(getAPTLttotPblancCmpet=[{**RANKS[0],'CMPET_RATE':'?'}]);kept={}
        self.assertEqual(C.gather(odd,[X],index,later,kept.__setitem__),({NO:['2026-12-05 09:00',1]},1,1))
        self.assertEqual((C.gather(api(),[X],index,later,kept.__setitem__)[0],kept),({NO:['2026-12-06 10:00',1]},{}))
        self.assertEqual(C.gather(api(),[X],{},later,kept.__setitem__)[0],{NO:['2026-12-06 10:00',0]})
        # refused: the rest is not asked and nothing is marked
        asked=[];marks=[]
        def denied(name,page,cond):asked.append(cond);raise A.Denied('401')
        with self.assertRaises(A.Denied):C.gather(denied,[dict(X,no=str(n)) for n in range(2026000001,2026000041)],{},later,kept.__setitem__,marks.append)
        self.assertLess(len(asked),9);self.assertEqual((marks,kept),([],{}))
    def test_progress_is_marked_one_by_one(self):
        marks=[];two=[X,dict(X,no='2026000561')]
        def call(name,page,cond):
            rows=[{**r,'HOUSE_MANAGE_NO':cond['cond[HOUSE_MANAGE_NO::EQ]']} for r in RANKS] if name=='getAPTLttotPblancCmpet' else []
            return dict(data=rows if page==1 else [],matchCount=len(rows),totalCount=0)
        C.gather(call,two,{},datetime(2026,12,5,9,0),lambda no,data:None,lambda out:marks.append(dict(out)))
        self.assertEqual([len(m) for m in marks],[1,2])
    def test_files_are_swapped_in_whole(self):
        import tempfile,pathlib,json
        with tempfile.TemporaryDirectory() as d:
            f=pathlib.Path(d)/'1.json';C.put(f,dict(a='가'));C.put(f,dict(a='나'))
            self.assertEqual((json.loads(f.read_text()),sorted(p.name for p in pathlib.Path(d).iterdir())),(dict(a='나'),['1.json']))
    def test_kinds_without_a_result_are_not_asked(self):
        asked=[];call=lambda name,page,cond:asked.append(name) or dict(data=[],matchCount=0,totalCount=0)
        C.fetch(call,dict(X,cat='무순위',ty='무순위(사후)'));C.fetch(call,dict(X,cat='무순위',ty='계약 취소분 재공급'));C.fetch(call,dict(X,cat='무순위',ty='임의공급'));C.fetch(call,dict(X,cat='무순위',ty='새 종류'))
        self.assertEqual(asked,['getRemndrLttotPblancCmpet','getCancResplLttotPblancCmpet','getOPTLttotPblancCmpet'])
if __name__=='__main__':unittest.main()
