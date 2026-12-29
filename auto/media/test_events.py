import sys,unittest
from pathlib import Path
sys.path.insert(0,str(Path(__file__).parent))
import events as E
X=dict(contentid='7',title='겨울 빛 축제',mapy='37.5',mapx='127.1',eventstartdate='20261220',eventenddate='20270110',addr1='서울특별시 송파구 잠실동 1-2 어디',firstimage='http://tong.visitkorea.or.kr/a.jpg',cpyrhtDivCd='Type1')
T='2026-12-29'
class Events(unittest.TestCase):
    def test_row(self):
        self.assertEqual(E.row(X,T),[7,'겨울 빛 축제',37.5,127.1,'2026-12-20','2027-01-10','서울특별시 송파구 잠실동','겨울 축제',1,'https://tong.visitkorea.or.kr/a.jpg'])
    def test_drops(self):
        for bad in (dict(eventenddate='20261228'),dict(eventstartdate=''),dict(eventstartdate='20270201',eventenddate='20270101'),dict(mapy='0'),dict(title=''),dict(eventstartdate='20270801',eventenddate='20270810'),dict(eventenddate='20270231')):self.assertIsNone(E.row({**X,**bad},T))
        for bad in (dict(cpyrhtDivCd='Type4'),dict(firstimage='https://evil.example/a.jpg'),dict(firstimage='')):self.assertEqual(E.row({**X,**bad},T)[8:],[0,''])
    def test_kind(self):
        for n,k in (('대관령눈꽃축제','겨울 축제'),('서울빛초롱축제','빛 축제'),('20세기 사진 거장전 - 빛','전시'),('간절곶 해맞이','해맞이'),('광화문 마켓','마켓'),('영동곶감축제','먹거리 축제'),('이름','')):self.assertEqual(E.kind(n),k)
        self.assertEqual(E.text('VIP석 70,000원- R석 60,000원',60),'VIP석 70,000원 · R석 60,000원')
    def test_merge(self):
        r=E.row(X,T);self.assertEqual(E.merge([r],{},T)[0]['born'],'')
        old=dict(list=[dict(r=[*r[:5],'2027-01-05',*r[6:]],born='2026-12-20',more=dict(fee='무료'))]);n=[8,*r[1:]]
        L=E.merge([r,n],old,T);self.assertEqual(L[0]['chg'],[T,'2026-12-20','2027-01-05']);self.assertEqual((L[0]['born'],L[0]['more'],L[1]['born']),('2026-12-20',dict(fee='무료'),T))
    def test_more(self):
        A=dict(eventplace='광장',playtime='17:00<br>~22:00',usetimefestival='무료',eventhomepage='');B=dict(homepage='<a href="https://www.x.go.kr/f">보기</a>')
        self.assertEqual(E.more('k',7,lambda k,w,q:(1,[A if w=='detailIntro2' else B])),dict(place='광장',time='17:00 ~22:00',fee='무료',home='https://www.x.go.kr/f'))
        self.assertEqual(E.link('javascript:alert(1)'),'');self.assertEqual(E.link('www.x.kr'),'');self.assertEqual(E.link('https://www.instagram.com/x'),'')
if __name__=='__main__':unittest.main()
