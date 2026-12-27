import json,tempfile,unittest
from pathlib import Path
from unittest import mock
if __package__:from . import cost
else:import cost
class Cost(unittest.TestCase):
    def test_fee_only_when_one_meaning(self):
        for t,n in (('무료',0),('무료 (특별전 제외)',None),('무료 / 일부 유료',None),('무료관람일 : 수요일',None),('성인 3,000원 / 청소년 2,000원',3000),('어른 : 1,000원',1000),('성인(개인) 5000원',5000),('성인 3,000원, 단체 성인 2,400원',None),('특별전 성인 9,000원',None),('성인 100원',None),('[개인]- 어른 5,000원- 어린이 2,000원[단체(15명 이상)]- 어른 3,500원',5000),('무료 (단, 특별전의 경우 유료)',None),('전시마다 다름',None),('',None),(None,None)):self.assertEqual(cost.fee(t),n,t)
    def test_spend(self):
        for t,n in (('약 1시간',60),('1시간 30분',90),('1시간반',90),('40분 내외',40),('1시간~2시간',None),('30분 이상',None),('',None),('5분',None)):self.assertEqual(cost.spend(t),n,t)
    def test_hours(self):
        H=cost.hours
        self.assertEqual(H('10:00~18:00 (입장마감 17:00)','매주 월요일 / 1월 1일'),{'h':[[600,1080]],'last':1020,'off':[1],'hol':1})
        self.assertEqual(H('09:00~18:00<br>※ 입장은 폐관 1시간 전까지','월요일, 화요일 매주 휴관'),{'h':[[540,1080]],'last':1020,'off':[1,2]})
        self.assertEqual(H('상시 개방','연중무휴'),{'always':1,'off':[]})
        self.assertEqual(H('화요일~토요일 10:30~18:00 (입장 마감 17:00)','매주 일요일~월요일 / 설 연휴'),{'h':[[630,1080]],'last':1020,'off':[0,1],'hol':1})
        self.assertEqual(H('09:30~17:30 (입장 마감 17:00)','매주 토요일~월요일')['off'],[0,1,6])
        m=H('하절기(3월~10월) 10:00~18:00 (입장마감 17:30)- 동절기(11월~2월) 11:00~17:00 (입장마감 16:30)','매주 월요일')['m'];self.assertEqual((m[0],m[2],m[11]),([660,1020,990],[600,1080,1050],[660,1020,990]))
        self.assertEqual(H('[1월~2월/11월~12월]09:00~17:00 (입장마감 16:00)[3월~5월/9월~10월]09:00~18:00 (입장마감 17:00)[6월~8월] 09:00~18:30','매주 화요일')['m'][6],[540,1110,None])
        for a,b in (('[3월~10월] 10:00~18:00 [11월~1월] 10:00~17:00','연중무휴'),('월요일~금요일 10:00~17:00','매주 일요일'),('10:00~17:00 (휴게시간 12:00~13:00)','연중무휴'),('10:00~18:00','홈페이지 참조'),('하절기 09:00~19:00 / 동절기 09:00~18:00','매주 월요일'),('10:00~18:00','매월 첫째 주 월요일'),('10:00~18:00',''),('10:00~18:00 / 11:00~19:00','연중무휴'),('10:00~18:00, 입장 마감 별도 안내','연중무휴'),('18:00~10:00','연중무휴'),('10:00~18:00','월요일')):self.assertIsNone(H(a,b),a+b)
    def test_shops(self):
        t='시도,시군,업종,업소명,주소,메뉴1,가격1,메뉴2,가격2,메뉴3,가격3,메뉴4,가격4\n'+'서울특별시,중구,한식,바다식당,서울특별시 중구 세종대로 11,백반,"8,000 ",잔치,300000,,,,\n'+'서울특별시,중구,미용업,머리,서울특별시 중구 세종대로 12,커트,8000,,,,,,\n'+'서울특별시,중구,제과업,빵,서울특별시 중구 세종대로 13,식빵,3000원,,,,,,\n'+'서울특별시,중구,기타,사진관,서울특별시 중구 세종대로 15,증명사진,20000,,,,,,\n'+'서울특별시,중구,기타,찻집,서울특별시 중구 세종대로 16,아메리카노,2000,,,,,,\n'+'서울특별시,중구,한식,값없음,서울특별시 중구 세종대로 14,백반,,,,,,,\n'
        for enc in ('cp949','utf-8-sig'):self.assertEqual(cost.shops(t.encode(enc)),{'서울특별시 중구':[['바다식당','서울특별시 중구 세종대로 11','food',[['백반',8000]]],['빵','서울특별시 중구 세종대로 13','cafe',[['식빵',3000]]],['찻집','서울특별시 중구 세종대로 16','cafe',[['아메리카노',2000]]]]})
        with self.assertRaises(RuntimeError):cost.shops('가,나\n1,2\n'.encode())
    def test_palace(self):
        m=cost.PALACE['경복궁']['open']['m'];self.assertEqual((m[0],m[4],m[6],m[11]),([540,1020,960],[540,1080,1020],[540,1110,1050],[540,1020,960]))
    def test_free_wednesday(self):
        self.assertEqual({k:v.get('free') for k,v in cost.PALACE.items()},{'경복궁':None,'창덕궁':[3],'덕수궁':[3],'창경궁':[3],'창덕궁과 후원':[3]})
    def test_play_adds_and_keeps(self):
        with tempfile.TemporaryDirectory() as d,mock.patch.object(cost,'OUT',Path(d)/'cost'),mock.patch.object(cost.tour,'OUT',Path(d)/'tour'):
            (Path(d)/'tour').mkdir();(Path(d)/'tour'/'375_1269.json').write_text(json.dumps([[i,'곳',37.56,126.97,'date',1,'x'] for i in range(1,6)]+[[9,'밥',37.56,126.97,'food',1,'x']]))
            asked=[]
            def get(key,i,k):asked.append((i,k));return dict(usefee='무료',usetimeculture='10:00~18:00',restdateculture='매주 월요일',spendtime='1시간') if k=='14' else {}
            cost.play('k','2026-12-27',{1,2},get);D=json.loads((Path(d)/'cost'/'play.json').read_text())['at']
            self.assertEqual(sorted(asked),[(1,'14'),(2,'14'),(3,'12'),(4,'12'),(5,'12')]);self.assertEqual(D['1'],['2026-12-27',{'show':1,'fee':0,'open':{'h':[[600,1080]],'off':[1]},'spend':60},cost.RULE])
            asked.clear();cost.play('k','2026-12-28',{1},get);self.assertEqual(asked,[])
            before=(Path(d)/'cost'/'play.json').read_text();cost.play('k','2027-06-28',{1},lambda *a:None);self.assertEqual((Path(d)/'cost'/'play.json').read_text(),before)
if __name__=='__main__':unittest.main()
