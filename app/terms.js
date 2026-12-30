/* 어려운 부동산 말 풀이. 화면의 작은 물음표와 마이의 용어 모음이 이 글 하나를 함께 쓴다.
   X_q('ltv')        그 말의 물음표 단추. 모르는 이름이면 빈 글
   X_qFor('빚과 압류') 글에 들어 있는 말을 찾아 물음표 단추. 없으면 빈 글
   X_tail('글.','ltv') 글 끝에 물음표를 붙이되 줄이 바뀌어도 마지막 낱말과 함께 둔다
   X_term('ltv')     풀이 창 열기,  X_terms() 용어 모음 열기
   글 원칙: 처음 집을 구하는 사람이 읽는다. s는 뜻 한 줄, m은 왜 중요한지 한두 줄. 바뀌기 쉬운 숫자는 적지 않고 계산 화면에 맡긴다.
   기준(2026-12-23 확인)
   대항력, 우선변제권, 확정일자  찾기쉬운 생활법령 https://www.easylaw.go.kr/CSA/template/hwp/csm/629/2-3-1-1/parsed/content.view.html
                                (전입 당일로 바꾸는 법안은 국회 통과를 확인하지 못해 지금 법대로 적음)
   DSR, 심사용 금리              금융위원회 https://www.fsc.go.kr/no010101/84617
   방 공제, LTV, DTI             loan.js 머리글의 출처와 같음
   취득세, 재산세, 양도세         tax.js 머리글의 출처와 같음
   전월세 순서와 날짜             rent-guide.js 머리글의 출처와 같음
   상환 방법의 예                 1억 원, 연 4%, 30년을 식으로 계산(tests/terms.test.js) */
(root=>{
'use strict';
const T=[
['대출',[
 ['repay','원리금균등과 원금균등','상환 방법 상환방식 원리금 균등 원금 균등',
  '빌린 돈을 매달 어떻게 나눠 갚을지 정하는 방법이에요.',
  '원리금균등은 매달 내는 돈이 같아요. 원금균등은 처음에 많이 내고 점점 줄어서 이자를 덜 내요.',
  {cap:'1억 원을 연 4%로 30년 빌리면',head:['','원리금균등','원금균등'],rows:[['첫 달','47만 7천 원','61만 1천 원'],['마지막 달','47만 7천 원','27만 9천 원'],['이자 합계','7,187만 원','6,017만 원']]},['pi','grace','early']],
 ['pi','원리금','원금 이자',
  '빌린 돈(원금)과 이자를 더한 돈이에요.',
  '월 원리금이 60만 원이면 매달 통장에서 60만 원이 나가요.',0,['repay','dsr']],
 ['graduated','체증식 상환','체증식 분할상환',
  '처음에는 적게 내고 갈수록 많이 내는 방법이에요.',
  '초반 부담은 적지만 이자 합계는 더 많아요. 고를 수 있는 대출과 나이가 정해져 있어요.',0,['repay']],
 ['grace','거치 기간','거치식 만기일시 이자만',
  '원금은 갚지 않고 이자만 내는 기간이에요.',
  '이 기간이 끝나면 원금을 함께 갚아서 매달 내는 돈이 크게 늘어요.',0,['repay']],
 ['ltv','집값 대비 대출 비율 (LTV)','LTV 엘티브이 담보인정비율 적용 비율 주택담보대출비율',
  '집값의 몇 %까지 빌려 주는지 정한 비율이에요.',
  '은행이 보는 집값이 5억이고 이 비율이 70%면 3억 5천만 원까지예요. 소득에 따라 더 적게 나올 수 있어요.',0,['dsr','kb','room']],
 ['dsr','버는 돈 중 갚는 돈 (DSR)','DSR 디에스알 총부채원리금상환비율 갚는 비율',
  '1년에 버는 돈 가운데 모든 대출을 갚는 데 쓰는 돈의 비율이에요.',
  '신용대출과 카드론도 들어가요. 정해진 비율을 넘으면 집값이 충분해도 대출이 줄어요.',0,['dti','stress','ltv']],
 ['dti','정책대출이 보는 비율 (DTI)','DTI 디티아이 총부채상환비율',
  '버는 돈 가운데 집 대출을 갚는 돈과 다른 대출의 이자가 차지하는 비율이에요.',
  '디딤돌과 보금자리론이 봐요. 다른 대출은 이자만 넣어서 은행이 보는 비율(DSR)보다 덜 빡빡해요.',0,['dsr','didim','bogeum']],
 ['stress','심사용 금리 (스트레스 금리)','스트레스 dsr 가산금리',
  '금리가 오를 때를 대비해 은행이 심사할 때만 더해 보는 금리예요.',
  '빌릴 수 있는 돈은 줄지만, 내가 실제로 내는 이자에는 붙지 않아요. 앱은 가장 많이 더하는 변동금리 기준으로 계산해요.',0,['dsr']],
 ['room','방 공제','방공제 소액임차보증금 최우선변제 방빼기',
  '집이 경매로 넘어가면 세입자가 먼저 받는 보증금 몫을 은행이 대출에서 미리 빼는 돈이에요.',
  '법이 세입자의 작은 보증금을 먼저 돌려주게 해서, 세입자가 없어도 빼요. 금액은 지역과 방 수에 따라 달라요. 보험이나 보증에 들면 빼지 않기도 해요.',0,['mi','ltv']],
 ['mi','모기지보험','mci mcg 모기지신용보험 모기지신용보증',
  '방 공제를 빼지 않고 빌릴 수 있게 해 주는 보험이에요.',
  '은행마다, 때마다 받아 주는지가 달라요. 상담 때 꼭 물어보세요.',0,['room']],
 ['firsthome','생애최초','생애 최초 첫 집',
  '지금까지 집을 가져 본 적이 없는 것을 말해요.',
  '대출과 취득세에서 도움을 받아요. 대출은 같은 세대 가족까지, 취득세는 본인과 배우자까지 봐요.',0,['ltv','acq','homeless']],
 ['didim','디딤돌대출','디딤돌',
  '소득과 집값이 기준 안일 때 받는, 금리가 낮은 정부 대출이에요.',
  '집을 살 때 쓰고, 산 집에 들어가 살아야 해요.',0,['bogeum','dti']],
 ['bogeum','보금자리론','보금자리',
  '한국주택금융공사의 대출로, 처음 정한 금리가 끝까지 그대로예요.',
  '디딤돌보다 소득 기준이 넓어요. 은행보다 덜 빡빡한 비율(DTI)로 봐요.',0,['didim','fixed']],
 ['beotim','버팀목대출','버팀목 전세자금대출',
  '전세나 월세 보증금을 낮은 금리로 빌려 주는 정부 대출이에요.',
  '소득과 자산, 보증금이 기준 안이어야 해요.',0,['guard']],
 ['fixed','고정금리와 변동금리','고정 금리 변동 금리 혼합형 주기형',
  '고정은 금리가 그대로이고, 변동은 정해진 때마다 바뀌어요.',
  '처음 몇 년만 고정인 대출도 많아요. 언제부터 바뀌는지 물어보세요.',0,['stress']],
 ['early','중도상환수수료','중도 상환 수수료 조기상환',
  '대출을 약속한 날보다 일찍 갚을 때 내는 돈이에요.',
  '보통 몇 년이 지나면 없어져요. 목돈으로 갚을 계획이면 미리 확인하세요.',0,['repay']],
 ['group','집단대출','중도금 대출 집단 대출',
  '새 아파트에 당첨된 사람들이 한꺼번에 받는 대출이에요.',
  '중도금을 낼 때 써요. 입주할 때는 잔금 대출로 바꾸는데, 그때 소득을 다시 봐요.',0,['mid','bal']]]],
['집값과 면적',[
 ['ask','호가','부르는 값 매물 가격',
  '집주인이 받고 싶어 하는 값이에요.',
  '실제로 팔린 값이 아니에요. 최근 실거래가와 비교해 보세요.',0,['deal','kb']],
 ['deal','실거래가','실거래 거래 신고',
  '실제로 계약하고 나라에 신고한 값이에요.',
  '계약 뒤 30일 안에 신고해서, 가장 최근 거래는 아직 안 보일 수 있어요.',0,['ask','direct']],
 ['kb','KB시세','케이비시세 국민은행 시세',
  'KB부동산이 조사해 내놓는 아파트 값이에요.',
  '은행이 대출할 집값을 정할 때 많이 써요. 살 값이 더 높아도 KB시세만큼만 봐 줘요.',0,['ltv','ask']],
 ['pub','공시가격','공시 가격 공동주택가격',
  '나라가 세금을 매기려고 해마다 정하는 집값이에요.',
  '시세보다 낮은 편이에요. 재산세와 대출 자격, 전세 보증을 따질 때 써요.',0,['hold','kb']],
 ['direct','직거래','직접 거래',
  '중개사 없이 직접 사고판 거래예요.',
  '가족끼리 싸게 넘긴 경우도 있어서 시세로 보기 어려워요.',0,['deal']],
 ['excl','전용면적과 공급면적','전용 면적 공급 평형 평수',
  '전용면적은 현관문 안의 넓이, 공급면적은 계단과 복도까지 더한 넓이예요.',
  '흔히 말하는 "34평"은 공급면적이고, 전용으로는 84㎡ 정도예요.',0,['far']],
 ['far','용적률과 건폐율','용적률 건폐율',
  '용적률은 땅 넓이에 견준 건물 전체 바닥 넓이의 비율이에요.',
  '용적률이 낮으면 재건축할 때 더 지을 여지가 커요. 건폐율은 땅을 건물이 얼마나 덮었는지예요.',0,['rebuild']],
 ['rebuild','재건축과 재개발','재건축 재개발 조합원',
  '낡은 집을 헐고 새로 짓는 일이에요. 재개발은 동네 길까지 함께 고쳐요.',
  '오래 걸리고 돈을 더 낼 수 있어요. 새 집을 받을 자격이 이어지는지 꼭 확인하세요.',0,['far']],
 ['gap','갭과 갭투자','갭투자 전세 끼고 매매',
  '갭은 매매가에서 전세금을 뺀 차이예요.',
  '전세를 끼고 사면 이만큼만 있으면 되지만, 세입자가 나갈 때 전세금을 돌려줘야 해요.',0,['jr']],
 ['reg','규제지역','투기과열지구 조정대상지역 규제 지역',
  '집값이 많이 올라 대출과 세금, 청약을 더 엄하게 하는 곳이에요.',
  '같은 집값이라도 빌릴 수 있는 돈이 줄어요. 지정은 바뀔 수 있어요.',0,['permit','ltv']],
 ['permit','토지거래허가구역','토지거래허가 토허제 허가구역',
  '구청 허가를 받아야 집을 살 수 있는 곳이에요.',
  '허가 전에 한 계약은 효력이 없어요. 사면 정해진 기간 동안 직접 살아야 해요.',0,['reg','fund']]]],
['계약과 잔금',[
 ['pre','가계약금','가계약',
  '정식 계약 전에 집을 잡아 두려고 먼저 보내는 돈이에요.',
  '마음이 바뀌면 못 돌려받을 수 있어요. 돌려받는 조건을 문자로 남긴 뒤 보내세요.',0,['down','special']],
 ['down','계약금','배액배상 해약금',
  '계약할 때 먼저 내는 돈이에요. 보통 집값의 10% 정도예요.',
  '중도금을 내기 전에 사는 사람이 그만두면 계약금을 잃고, 파는 사람이 그만두면 두 배를 돌려줘요.',0,['mid','special']],
 ['mid','중도금','',
  '계약금과 잔금 사이에 나눠 내는 돈이에요.',
  '중도금을 내면 한쪽 마음대로 계약을 그만두기 어려워요.',0,['down','bal']],
 ['bal','잔금','잔금일',
  '마지막으로 내는 남은 돈이에요.',
  '이날 열쇠를 받고 집주인을 바꾸는 등기를 신청해요. 대출금도 보통 이날 나와요.',0,['transfer','mid']],
 ['special','특약','특약 사항',
  '계약서에 따로 적어 넣는 두 사람만의 약속이에요.',
  '말로 한 약속은 지키게 하기 어려워요. 대출이 안 되면 계약금을 돌려받는다는 약속도 여기에 적어요.',0,['down']],
 ['fee','중개보수','복비 중개 수수료 중개수수료',
  '중개사에게 내는 수수료예요. 흔히 복비라고 해요.',
  '법으로 가장 많이 받을 수 있는 비율이 정해져 있고, 그 안에서 깎아 달라고 할 수 있어요.',0,['acq']],
 ['fund','자금조달계획서','자금 조달 계획서',
  '집 살 돈을 어디서 마련했는지 적어 내는 서류예요.',
  '부모님께 받은 돈이나 빌린 돈도 적어요. 통장 기록과 맞아야 해요.',0,['reg']],
 ['transfer','소유권 이전 등기','이전등기 소유권이전 등기',
  '집주인 이름을 내 이름으로 바꾸는 일이에요.',
  '잔금을 냈어도 등기를 마쳐야 법으로 내 집이 돼요. 보통 법무사에게 맡겨요.',0,['bal','deed']]]],
['등기와 위험',[
 ['deed','등기부등본','등기부 등기사항증명서 갑구 을구',
  '집의 주인과 빚이 적힌 서류예요.',
  '갑구에는 주인과 압류, 을구에는 빚이 나와요. 계약할 때와 잔금 직전에 새로 떼어 보세요.',0,['mort','seize']],
 ['mort','근저당','근저당권 채권최고액 저당 앞선 빚',
  '집을 담보로 빌린 돈이 있다는 표시예요.',
  '채권최고액은 실제 빚보다 조금 크게 적혀요. 집이 경매로 넘어가면 이 빚을 먼저 갚아요.',0,['off','deed']],
 ['off','말소','말소등기 근저당 말소',
  '등기부에 적힌 빚이나 권리를 지우는 일이에요.',
  '빚을 갚아도 저절로 지워지지 않아요. 잔금 날 말소 서류까지 냈는지 확인하세요.',0,['mort']],
 ['seize','압류와 가압류','압류 가압류',
  '돈을 못 받은 사람이나 나라가 집을 마음대로 팔지 못하게 묶어 둔 거예요.',
  '풀리기 전에 계약하면 위험해요. 멈추고 먼저 해결하는지 확인하세요.',0,['auction','deed']],
 ['inject','가처분과 가등기','가처분 가등기',
  '집의 주인이 바뀔 수 있다는 경고예요.',
  '내가 산 뒤에도 집을 잃을 수 있어요. 지워지기 전에는 계약하지 마세요.',0,['deed']],
 ['trust','신탁','신탁등기 신탁원부',
  '집주인이 집을 신탁회사에 맡겨 둔 거예요. 서류의 주인은 신탁회사예요.',
  '신탁회사 동의 없이 계약하면 보증금을 지키기 어려워요.',0,['deed']],
 ['auction','경매','공매 경매개시결정',
  '빚을 갚지 못한 집을 법원이 파는 일이에요.',
  '판 돈은 순서대로 나눠 가져요. 순서가 늦으면 보증금을 다 못 받을 수 있어요.',0,['mort','prior']],
 ['violate','위반건축물','건축물대장 불법 건축물 위반 건축물',
  '허가 없이 넓히거나 고친 건물이에요. 건축물대장에 나와요.',
  '대출이나 전세 보증이 안 될 수 있고, 고칠 때까지 해마다 돈을 물 수 있어요.',0,['guard']]]],
['전세와 월세',[
 ['jr','전세가율과 깡통전세','전세가율 깡통전세 깡통',
  '전세가율은 전세금이 매매가의 몇 %인지예요.',
  '너무 높으면 집을 팔아도 전세금을 다 못 돌려줄 수 있어요. 이런 집을 깡통전세라고 해요.',0,['guard','mort']],
 ['movein','전입신고','전입 신고',
  '이사한 집으로 주소를 옮기는 신고예요.',
  '보증금을 지키는 첫걸음이에요. 이사한 날 바로 하세요.',0,['fixdate','oppose']],
 ['fixdate','확정일자','확정 일자',
  '계약서가 그날 있었다는 것을 증명하는 도장이에요.',
  '집이 경매로 넘어갔을 때 보증금을 받을 순서를 정해 줘요. 늦어도 전입신고하는 날까지 받으세요.',0,['movein','prior']],
 ['oppose','대항력','대항 력',
  '집주인이 바뀌어도 계약 기간까지 살고 보증금을 돌려받을 수 있는 힘이에요.',
  '이사하고 전입신고를 마친 다음 날 0시부터 생겨요.',0,['movein','prior']],
 ['prior','우선변제권','우선변제 최우선변제',
  '집이 경매로 넘어갔을 때 뒤에 온 사람보다 먼저 보증금을 받는 권리예요.',
  '이사, 전입신고, 확정일자를 모두 갖춰야 생겨요.',0,['fixdate','auction']],
 ['guard','전세보증보험','보증보험 전세보증금반환보증 hug 허그 반환보증',
  '집주인이 전세금을 못 돌려주면 대신 돌려주는 보증이에요.',
  '빚이 많은 집은 가입할 수 없어요. 계약하기 전에 되는 집인지 확인하세요.',0,['jr','mort']],
 ['lien','임차권등기','임차권 등기명령 임차권등기명령',
  '보증금을 못 받고 이사할 때, 받을 권리를 등기부에 남기는 일이에요.',
  '등기부에 올라간 것을 확인한 뒤에 짐과 주소를 옮기세요.',0,['oppose']],
 ['renew','계약갱신요구권','계약 갱신 갱신청구권 묵시적 갱신',
  '세입자가 한 번 더 살겠다고 요구할 수 있는 권리예요.',
  '끝나기 6개월 전부터 2개월 전 사이에 말해요. 보증금과 월세는 5%까지만 올릴 수 있어요.',0,['report']],
 ['report','전월세 신고','임대차 신고 전월세신고제',
  '전세나 월세 계약을 나라에 알리는 신고예요.',
  '정해진 금액이 넘으면 계약하고 30일 안에 해요. 계약서를 함께 내면 확정일자도 받아요.',0,['fixdate']]]],
['세금',[
 ['acq','취득세','취득 세금',
  '집을 살 때 한 번 내는 세금이에요.',
  '집값과 넓이, 가진 집 수에 따라 달라요. 잔금을 치른 날부터 60일 안에 내요.',0,['firsthome','hold']],
 ['hold','재산세와 종합부동산세','재산세 종합부동산세 종부세 보유세',
  '집을 가지고 있으면 해마다 내는 세금이에요.',
  '6월 1일에 집을 가진 사람이 내요. 종합부동산세는 공시가격이 높을 때만 더 내요.',0,['pub']],
 ['gain','양도소득세','양도세 비과세',
  '집을 팔아서 남은 돈에 내는 세금이에요.',
  '집이 한 채이고 정해진 기간을 채우면 내지 않는 경우가 많아요.',0,['acq']]]],
['청약',[
 ['account','청약통장','주택청약종합저축 청약 통장',
  '새 아파트를 신청할 때 필요한 통장이에요.',
  '오래 넣을수록 유리해요. 지역과 넓이마다 필요한 금액이 달라요.',0,['score','rank1']],
 ['homeless','무주택 세대구성원','무주택 무주택자 세대주',
  '같은 세대에 사는 가족 모두 집이 없는 사람을 말해요.',
  '부모님과 주소가 같고 부모님이 집을 가졌다면 달라질 수 있어요. 공고문에서 확인하세요.',0,['firsthome']],
 ['rank1','1순위와 2순위','1순위 2순위 청약 순위',
  '먼저 뽑힐 자격을 갖춘 사람이 1순위예요.',
  '통장을 넣은 기간과 금액, 사는 곳으로 정해요.',0,['account','score']],
 ['score','가점제와 추첨제','가점 추첨제 청약 가점',
  '가점제는 점수가 높은 순서, 추첨제는 뽑기로 정해요.',
  '점수는 집이 없던 기간, 부양가족 수, 통장 기간으로 매겨요. 사회초년생은 추첨 물량을 먼저 보세요.',0,['special2','rank1']],
 ['special2','특별공급','특공 신혼부부 특별공급',
  '신혼부부, 생애최초처럼 조건이 맞는 사람끼리만 경쟁하는 몫이에요.',
  '일반 신청보다 경쟁이 덜한 곳도 있어요. 소득과 자산 기준을 봐요.',0,['firsthome','score']],
 ['leftover','무순위 (줍줍)','무순위 줍줍 임의공급 사후접수',
  '당첨된 사람이 계약하지 않아 남은 집을 다시 뽑는 거예요.',
  '통장이나 점수가 없어도 신청할 수 있는 곳이 많아요. 집이 없어야 하는지, 사는 곳을 보는지는 공고마다 달라요.',0,['score']],
 ['cap','분양가상한제','분양가 상한제 분상제',
  '새 아파트 값을 정해진 금액보다 비싸게 못 받게 하는 제도예요.',
  '주변보다 싼 대신, 한동안 팔지 못하거나 직접 살아야 할 수 있어요.',0,['resale']],
 ['resale','전매제한과 실거주 의무','전매 실거주 거주의무 재당첨 제한',
  '당첨된 집을 한동안 팔지 못하거나, 꼭 들어가 살아야 하는 규칙이에요.',
  '기간은 집마다 달라요. 신청하기 전에 공고문에서 확인하세요.',0,['cap']]]]
];
const L=T.flatMap(([g,x])=>x.map(([k,n,a,s,m,ex,see])=>({k,g,n,a,s,m,ex:ex||null,see:see||[]}))),BY=new Map(L.map(t=>[t.k,t]));
const flat=s=>String(s||'').toLowerCase().replace(/[\s()·,.]/g,'');
// 이름, 다른 이름, 풀이에서 찾는다. 이름이 맞는 것이 먼저다.
function find(q){
  q=flat(q);if(!q)return L.slice();
  const at=t=>flat(t.n).includes(q)?0:flat(t.a).includes(q)?1:flat(t.s+t.m).includes(q)?2:9;
  return L.map((t,i)=>({t,i,r:at(t)})).filter(x=>x.r<9).sort((a,b)=>a.r-b.r||a.i-b.i).map(x=>x.t)
}
// 할 일이나 등기 이름처럼 이미 있는 제목에서 설명할 말을 고른다. 앞에 있는 규칙이 먼저다.
const PICK=[[/토지거래허가/,'permit'],[/자금조달/,'fund'],[/임차권/,'lien'],[/말소/,'off'],[/근저당|저당권|앞선 빚|빚과 압류/,'mort'],[/압류/,'seize'],[/가처분|가등기/,'inject'],[/신탁/,'trust'],[/경매|공매/,'auction'],[/건축물대장/,'violate'],
 [/보증보험|가입되는 집/,'guard'],[/확정일자/,'fixdate'],[/전입신고/,'movein'],[/갱신/,'renew'],[/임대차 신고/,'report'],[/이전 ?등기/,'transfer'],[/등기부/,'deed'],[/특약/,'special'],[/가계약/,'pre'],[/KB시세/,'kb'],[/취득세/,'acq'],[/생애최초/,'firsthome'],[/계약금/,'down'],[/매매와 비교하기/,'jr']];
const pick=s=>PICK.find(([r])=>r.test(String(s||'')))?.[1]||'';
const api={LIST:L,GROUPS:T.map(x=>x[0]),get:k=>BY.get(k)||null,find,pick};
if(typeof module==='object'&&module.exports){module.exports=api;return}
root.HMTerms=api;

const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const short=t=>t.n.replace(/\s*\(.*\)$/,'');
root.X_q=k=>{const t=BY.get(k);return t?'\u2060<button type="button" class="tq" style="min-width:26px!important;min-height:26px!important" data-tq="'+k+'" aria-label="'+esc(short(t))+' 뜻 보기"><i aria-hidden="true">?</i></button>':''};
root.X_qFor=s=>root.X_q(pick(s));
// 글 끝에 붙일 때. 물음표만 다음 줄로 떨어지지 않게 마지막 낱말과 묶는다.
root.X_tail=(s,k)=>{const q=root.X_q(k);return q?String(s).replace(/(\S+)$/,'<span class="tqN">$1'+q+'</span>'):s};

const css=document.createElement('style');css.textContent=`
html body button.tq.tq.tq{position:relative;display:inline-flex!important;align-items:center;justify-content:center;flex:none;width:26px!important;height:26px!important;min-width:26px!important;min-height:26px!important;margin:-3px 0 -3px 6px!important;padding:0!important;border:0!important;border-radius:50%!important;background:#E1E5EB!important;color:#716B67!important;box-shadow:none!important;vertical-align:middle;cursor:pointer;transition:background .18s}
html body button.tq.tq.tq::after{content:"";position:absolute;inset:-9px;width:auto;height:auto;border:0;background:none;transform:none;margin:0}
html body button.tq.tq.tq i{all:unset;font:700 15px/26px inherit;font-size:15px;font-weight:700;line-height:26px;color:inherit}
.tqList{margin:12px 0 0;padding:0;list-style:none}.tqList li{position:relative;margin:0;padding:9px 0 9px 14px;border-top:1px solid #EFEBE8;font-size:15px;line-height:1.55;color:#1D1B1A;word-break:keep-all}.tqList li:before{content:"";position:absolute;left:0;top:19px;width:5px;height:5px;border-radius:50%;background:#CF3419}.tqBox p.src{font-size:13px;color:#716B67}.tqCut{display:inline}
html body button.tq.tq.tq:active{background:#EFEBE8!important}
html body button.tq.tq.tq:focus-visible{outline:2px solid #CF3419;outline-offset:2px}
.tqN{white-space:nowrap}.mixGrid small:has(.tq){white-space:nowrap}.mixGrid small button.tq.tq.tq{margin-left:3px!important}
html body dialog.tqBox{position:fixed;inset:auto 0 0;width:min(100%,560px);max-width:100%;max-height:86dvh;margin:0 auto;box-sizing:border-box;padding:26px 20px calc(18px + env(safe-area-inset-bottom));border:0;border-radius:24px 24px 0 0;background:#fff;color:#1D1B1A;overflow-y:auto;overscroll-behavior:contain;text-align:left;word-break:keep-all;overflow-wrap:anywhere}
.tqBox::backdrop{background:rgba(25,31,40,.42)}
.tqBox h2{margin:0;font-size:20px;line-height:1.4;font-weight:700;color:#1D1B1A;outline:0}
.tqBox p,.tqWords .tw p{margin:10px 0 0;font-size:16px;line-height:1.6;color:#716B67}
.tqBox p.s{color:#1D1B1A;font-weight:500}
.tqEx{width:100%;margin:16px 0 0;border-collapse:collapse;font-size:15px;line-height:1.4;font-variant-numeric:tabular-nums}
.tqEx caption{padding:0 0 6px;text-align:left;font-size:14px;color:#716B67}
.tqEx th,.tqEx td{padding:9px 0;border-bottom:1px solid #EFEBE8;text-align:right;font-weight:500;color:#1D1B1A;white-space:nowrap}
.tqEx th{font-weight:500;color:#716B67}.tqEx tr>:first-child{text-align:left}
.tqSee{display:flex;flex-wrap:wrap;gap:8px;margin:18px 0 0}
html body .tqSee button{min-height:44px;margin:0;padding:0 14px;border:1px solid #EFEBE8;border-radius:14px;background:#fff;color:#1D1B1A;font:inherit;font-size:15px;font-weight:500}
html body .tqBox button.ok{display:block;width:100%;min-height:52px;margin:20px 0 0;border:0;border-radius:16px;background:var(--btn,#CF3419);color:#fff;font:inherit;font-size:16px;font-weight:700}
html body .tqBox button.all{display:block;width:100%;min-height:44px;margin:4px 0 0;border:0;background:none;color:#716B67;font:inherit;font-size:15px;font-weight:500}
.tqWords .tf{position:sticky;top:calc(54px + env(safe-area-inset-top));z-index:1;padding:12px 20px;background:#fff}
html body dialog.tqWords.minePage{background:#fff!important}
html body .tqWords .tf input{display:block;width:100%;height:50px;box-sizing:border-box;margin:0;padding:0 16px;border:1px solid #EFEBE8;border-radius:14px;background:#fff;color:#1D1B1A;font:inherit;font-size:16px}
html body .tqWords .tf input:focus{outline:2px solid #CF3419;outline-offset:-1px}
.tqWords details.tw{margin:0 20px;padding:0;border:0;border-bottom:1px solid #EFEBE8;border-radius:0;background:none}
.tqWords .tw summary{display:flex;align-items:center;gap:12px;min-height:56px;padding:6px 0;list-style:none;font-size:16px;font-weight:500;color:#1D1B1A;cursor:pointer}
.tqWords .tw summary::-webkit-details-marker{display:none}
.tqWords .tw summary::before{content:none}
.tqWords .tw summary::after{content:"";flex:none;width:8px;height:8px;margin:0 5px 4px auto;border:solid #77858c;border-width:0 1.5px 1.5px 0;transform:rotate(45deg);transition:transform .18s}
.tqWords .tw[open] summary::after{transform:translateY(3px) rotate(225deg)}
.tqWords .tw div{padding:0 0 18px}.tqWords .tw p{margin:0}.tqWords .tw p+p{margin-top:8px}.tqWords .tw p.s{color:#1D1B1A}
.tqWords .none{padding:22px 20px}.tqWords .none p{margin:0 0 14px;font-size:16px;line-height:1.6;color:#716B67}
html body .tqWords .none button{width:100%;min-height:52px;border:1px solid #EFEBE8;border-radius:16px;background:#fff;color:#1D1B1A;font:inherit;font-weight:700}
.tqWords .base{margin:0;padding:20px;font-size:14px;line-height:1.55;color:#716B67}
@media(prefers-reduced-motion:no-preference){dialog.tqBox[open]{animation:tqUp .3s cubic-bezier(.2,.8,.2,1)}@keyframes tqUp{from{transform:translateY(40px);opacity:0}}}
@media(prefers-reduced-motion:reduce){.tq,.tqWords .tw summary::after{transition:none!important}}
`;document.head.append(css);

const exHTML=e=>e?'<table class="tqEx"><caption>'+esc(e.cap)+'</caption><thead><tr>'+e.head.map(h=>h?'<th scope="col">'+esc(h)+'</th>':'<td></td>').join('')+'</tr></thead><tbody>'+e.rows.map(r=>'<tr><th scope="row">'+esc(r[0])+'</th>'+r.slice(1).map(v=>'<td>'+esc(v)+'</td>').join('')+'</tr>').join('')+'</tbody></table>':'';
// 풀이마다 법령 기준표(rules.js)의 기준일과 근거를 한 줄 붙인다.
const RULEOF={room:'room',ltv:'bankLtv',dsr:'bankLtv',stress:'stress',didim:'didimTerm',bogeum:'bogeumTerm',firsthome:'firstCut',fee:'broker',acq:'acquire'};
const ruleLine=k=>{const R=root.HMRules,r=R?.T[k];return r?'<p class="src">'+esc(R.line(k))+'</p>'+(r.wait?'<p class="src">확인 전 · '+esc(r.wait)+'</p>':''):''};
const day=d=>String(d||'').slice(0,10).replace(/-/g,'.');
const ruleRow=r=>'<details class="tw" name="tw"><summary>'+esc(r.name)+'</summary><div><p class="s">'+esc(r.say)+'</p><ul class="tqList"><li><b>'+(r.daily?'기준':'시행')+'</b> '+esc(day(r.live?.asof||r.from))+'</li><li><b>근거</b> '+esc(r.law)+'</li><li><b>원문을 확인한 날</b> '+esc(day(r.seen))+'</li>'+
  (r.live?.ok?'<li><b>자동으로 받은 때</b> '+esc(day(r.live.ok))+'</li>':'')+(r.wait?'<li><b>확인 전</b> '+esc(r.wait)+'</li>':'')+'</ul><p class="src"><a href="'+esc(/^https:/.test(r.live?.url||'')?r.live.url:r.src)+'" target="_blank" rel="noopener">출처 열기</a></p></div></details>';
const rulesHTML=()=>root.HMRules?'<h3>법령과 대출 기준표</h3>'+root.HMRules.list().map(ruleRow).join(''):'';
const says=t=>'<p class="s">'+esc(t.s)+'</p><p>'+esc(t.m)+'</p>'+exHTML(t.ex)+ruleLine(RULEOF[t.k]);
// 뒤로 가기를 누르면 이 창만 닫힌다.
const trail=(d,again)=>root.XBG?.browseTrail?.modal(d,again);
let box=null,words=null,redraw=null;
function term(k){
  const first=BY.get(k);if(!first)return;
  if(box)return redraw(first);
  const was=document.activeElement,d=box=document.createElement('dialog');let last=k;
  d.className='tqBox';d.setAttribute('aria-labelledby','tqName');
  function paint(t){
    last=t.k;
    d.innerHTML='<h2 id="tqName" tabindex="-1">'+esc(t.n)+'</h2>'+says(t)+(t.see.length?'<div class="tqSee" role="group" aria-label="함께 볼 말">'+t.see.map(x=>'<button type="button" data-see="'+x+'">'+esc(short(BY.get(x)))+'</button>').join('')+'</div>':'')+
     '<button type="button" class="ok">확인</button>'+(words?'':'<button type="button" class="all">용어 모음 보기</button>');
    d.scrollTop=0;d.querySelector('h2').focus({preventScroll:true})
  }
  d.addEventListener('click',e=>{
    e.stopPropagation();const b=e.target.closest('button');
    if(e.target===d||b?.classList.contains('ok'))d.close();
    else if(b?.classList.contains('all')){d.close();setTimeout(openWords,80)}
    else if(b?.dataset.see)paint(BY.get(b.dataset.see))
  });
  d.addEventListener('close',e=>{e.stopPropagation();d.remove();box=null;if(was?.isConnected)was.focus({preventScroll:true})});
  redraw=paint;document.body.append(d);d.showModal();paint(first);trail(d,()=>term(last))
}
function openWords(){
  if(words)return;
  const d=words=document.createElement('dialog');d.className='minePage tqWords';d.setAttribute('aria-labelledby','tqWords');
  d.innerHTML='<header><button type="button" data-shut aria-label="뒤로">'+(root.homeIcon?.('back')||'‹')+'</button><h2 id="tqWords">부동산 용어 모음</h2></header><div class="tf"><input type="search" enterkeyhint="search" autocomplete="off" placeholder="모르는 말 찾기" aria-label="모르는 말 찾기"></div><div class="list"></div><p class="base">2026.12.23 기준이에요. 제도는 바뀔 수 있으니 계약하기 전에 은행이나 중개사에게 확인하세요.</p>';
  const list=d.querySelector('.list'),input=d.querySelector('input'),row=t=>'<details class="tw" name="tw"><summary>'+esc(t.n)+'</summary><div>'+says(t)+'</div></details>';
  const draw=()=>{
    const q=input.value.trim(),R=find(q);
    list.innerHTML=!q?api.GROUPS.map(g=>'<h3>'+g+'</h3>'+R.filter(t=>t.g===g).map(row).join('')).join('')+rulesHTML():R.length?R.map(row).join(''):'<div class="none"><p role="status">찾는 말이 아직 없어요. 알려 주시면 더할게요.</p><button type="button" data-tell>문의 작성</button></div>';
    if(q&&R.length&&flat(R[0].n+R[0].a).includes(flat(q)))list.querySelector('details').open=true
  };
  input.addEventListener('input',()=>{draw();d.scrollTop=0});
  d.addEventListener('click',e=>{
    if(e.target.closest('[data-shut]'))d.close();
    else if(e.target.closest('[data-tell]')){for(const x of document.querySelectorAll('dialog[open]'))x.close();setTimeout(()=>root.openSupport?.(),80)}
  });
  d.addEventListener('close',()=>{d.remove();words=null});
  draw();document.body.append(d);d.showModal();d.scrollTop=0;d.querySelector('[data-shut]').focus({preventScroll:true});trail(d,openWords)
}
root.X_term=term;root.X_terms=openWords;
/* 긴 설명은 화면에 핵심 한 줄만 두고 물음표 안에 정리해 둔다.
   X_more(제목, 한 줄 결론, [항목…], 출처)  물음표 단추. 항목과 결론은 이미 안전하게 만든 HTML
   X_cut(글, 제목, 출처)                    글의 첫 문장만 남기고 나머지 문장은 물음표 안의 항목으로 옮긴다. 한 문장뿐이면 그대로 둔다 */
const NOTES=new Map(),noteKey=t=>{let h=5381;for(let i=0;i<t.length;i++)h=(h*33^t.charCodeAt(i))>>>0;return 'n'+h.toString(36)};
root.X_more=(title,lead,items,src)=>{
  items=(items||[]).filter(Boolean);const k=noteKey([title,lead,items.join('|'),src||''].join('~'));NOTES.set(k,{title,lead,items,src:src||''});
  return '\u2060<button type="button" class="tq" style="min-width:26px!important;min-height:26px!important" data-tqn="'+k+'" aria-label="'+esc(String(title).replace(/<[^>]+>/g,''))+' 자세히 보기"><i aria-hidden="true">?</i></button>'
};
root.X_cut=(html,title,src)=>{
  const P=String(html).replace(/([요다]\.)(?:\s+|<br>)(?![^<]*>)/g,'$1\u0001').split('\u0001').map(x=>x.trim()).filter(Boolean);
  if(P.length<2)return html;const q=root.X_more(title,P[0],P.slice(1),src);
  return /[>]$|<[^>]*$/.test(P[0].match(/(\S+)$/)?.[1]||'>')?P[0]+q:P[0].replace(/(\S+)$/,m=>'<span class="tqN">'+m+q+'</span>')
};
function note(k){
  const n=NOTES.get(k);if(!n||box)return;
  const was=document.activeElement,d=box=document.createElement('dialog');d.className='tqBox';d.setAttribute('aria-labelledby','tqName');
  d.innerHTML='<h2 id="tqName" tabindex="-1">'+n.title+'</h2><p class="s">'+n.lead+'</p>'+(n.items.length?'<ul class="tqList">'+n.items.map(x=>'<li>'+x+'</li>').join('')+'</ul>':'')+(n.src?'<p class="src">'+n.src+'</p>':'')+'<button type="button" class="ok">확인</button>';
  d.addEventListener('click',e=>{const b=e.target.closest('button,a');if(e.target===d||b)d.close()});
  d.addEventListener('close',e=>{e.stopPropagation();d.remove();box=null;if(was?.isConnected)was.focus({preventScroll:true})});
  document.body.append(d);d.showModal();d.scrollTop=0;d.querySelector('h2').focus({preventScroll:true});trail(d,()=>note(k))
}
root.addEventListener('click',e=>{const q=e.target.closest?.('[data-tqn]');if(!q)return;e.preventDefault();e.stopImmediatePropagation();note(q.dataset.tqn)},true);
// 물음표가 접는 줄이나 입력 칸 이름 안에 있어도 그 줄은 움직이지 않는다.
root.addEventListener('click',e=>{
  const q=e.target.closest?.('[data-tq]'),w=!q&&e.target.closest?.('[data-words]');if(!q&&!w)return;
  e.preventDefault();e.stopImmediatePropagation();q?term(q.dataset.tq):openWords()
},true);
})(typeof window==='object'?window:globalThis);
