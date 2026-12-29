/* 집을 사는 순서를 작은 할 일로 나눈 목록과 기한 계산. 화면은 index.html의 gView가 그린다.
   단계 {k,t,subs}, 할 일 {k,t,d,b,go,due,only,src}
   more: 자세히 창에만 보이는 덧붙임 글. list 준비할 것, tail 그 아래 한 줄(없으면 은행 서류 안내)
   due [기준일, 날수, 종류]: 기준일은 sign 계약일, bal 잔금일, move 이사일. 날수가 음수면 그 전, '1m'은 한 달 뒤.
       종류 law는 법이나 대출 약속으로 정해진 기한, tip은 미리 해 두기를 권하는 날.
   only: 그 조건이 아니라고 확인된 사람에게는 숨긴다(모르면 보인다). reg 규제지역, first 생애최초, rent 세 들어 사는 집, two 둘이 쓰는 사람, old 정한 집이 지은 지 30년 넘은 아파트(집을 모르면 숨긴다), sell 지금 집을 팔고 살 사람(그렇게 답한 때만 보인다), gift 가족 지원금을 입력한 사람
   체크 열쇠는 '단계.할일'이고, 단계 열쇠만 있는 옛 체크는 그 단계를 모두 확인한 것으로 읽는다.
   기준(2026-12-23 확인)
     거래 신고와 해제 신고 30일: 찾기쉬운 생활법령정보(부동산 거래 신고하기)
     자금조달계획서: 규제지역은 금액과 상관없이, 그 밖은 6억 이상. 계약금 보낸 증빙은 2026-02-10 이후 계약부터
     토지거래허가 15일: 서울부동산정보광장, 구리시(쉬는 날 빼고). 서울 전역과 경기 12곳은 2027-06-30까지
     소유권이전등기 60일: 찾기쉬운 생활법령정보, 경기부동산포털. 전입신고 14일: 주민등록법
     생애최초 취득세 감면: 2026-01-01부터 석 달 안 전입 조건이 없어지고 3년 안에 팔거나 세를 주면 다시 낸다(금천구청)
     수도권과 규제지역 주담대는 6개월 안 전입: 금융위원회 2025-06-27
     디딤돌 신청 때와 1개월 안 전입: KB국민은행 디딤돌 안내(주택도시기금 취급 은행)
     세 든 집 해지는 알린 날부터 3개월: 찾기쉬운 생활법령정보(묵시의 갱신)
     세 든 집을 이어 갈지 알리는 때: 2020-12-10 이후 맺거나 갱신한 계약은 끝나기 6개월 전부터 2개월 전까지(주택임대차보호법 6조).
     산 사람도 직접 살 거라며 갱신을 거절할 수 있다. 단, 위의 거절 기간 안에 알려야 한다(대법원 2021다266631)
     계약금 해제: 민법 565조. 숨은 하자는 안 날부터 6개월: 민법 580조, 582조(찾기쉬운 생활법령정보)
     가족에게 받는 돈: 정책브리핑 2026-06-05(증여 공제, 차용, 축의금). 자금조달계획서 증빙: 부동산거래신고법 시행규칙 서식(2026-02-06 개정)
     지금 집 파는 기한(2026-12-24 확인): 대출은 수도권과 규제지역에서 대출받은 날부터 6개월 안에 명의 이전까지(금융위원회 2025-06-27).
       양도세와 종부세는 3년, 두 집이 모두 조정대상지역이면 2년(2026-10-01 시행, 2026-08-03까지 샀거나 계약금을 냈으면 3년, 정책브리핑).
       취득세도 같고 앞선 계약의 기준일만 2026-08-26이다(지방세법 시행령 28조의5, 용인시 안내 보도)
     재건축 조합원 자격: 투기과열지구에서는 조합설립인가 뒤에 사면 원칙적으로 조합원이 될 수 없다(도시정비법 39조 2항, 법제처 21-0888)
       국토교통부 설명은 2022-12-10에 끝나는 계약이면 2022-10-10 0시 전에 닿아야 한다고 하므로 마지막 날은 하루 앞선 10월 9일이다. */
(function(root){
'use strict';
const LAW={
  report:['찾기쉬운 생활법령정보','https://www.easylaw.go.kr/CSA/template/hwp/csm/666/2-2-2-14/parsed/content.view.html'],
  fund:['KB부동산 안내','https://kbthink.com/realestate/issue/hosing-260504.html'],
  permit:['서울부동산정보광장','https://land.seoul.go.kr/land/other/contractGuide.do'],
  deed:['경기부동산포털','https://gris.gg.go.kr/reb/tradeStepGuide.do'],
  first:['금천구청','https://www.geumcheon.go.kr/portal/contents.do?key=4561'],
  fsc:['금융위원회','https://www.fsc.go.kr/no010101/84824'],
  didim:['KB국민은행 디딤돌 안내','https://kbthink.com/loan-guide/didimdol.html'],
  lease:['찾기쉬운 생활법령정보','https://www.easylaw.go.kr/CSA/template/hwp/csm/629/4-4-1-11/parsed/content.view.html'],
  check:['찾기쉬운 생활법령정보','https://www.easylaw.go.kr/CSA/template/hwp/csm/1704/2-1-1-3/parsed/content.view.html'],
  defer:['정책브리핑','https://www.korea.kr/news/customizedNewsView.do?newsId=148972092','2026년 12월 24일'],
  part:['대법원 판결','https://law.go.kr/LSW/precInfoP.do?precSeq=178017','2026년 12월 24일'],
  renew:['대법원 판결','https://scourt.go.kr/sjudge/1670832383259_170623.pdf'],
  cancel:['찾기쉬운 생활법령정보','https://www.easylaw.go.kr/CSA/template/hwp/csm/1171/4-2-1-3/parsed/content.view.html'],
  flaw:['찾기쉬운 생활법령정보','https://easylaw.go.kr/CSP/CnpClsMain.laf?popMenu=ov&csmSeq=649&ccfNo=5&cciNo=2&cnpClsNo=1'],
  cost:['KB부동산 안내','https://kbthink.com/house/costs.html'],
  union:['법제처 법령해석','https://law.go.kr/LSW/expcInfoP.do?expcSeq=333271'],
  debt:['금융위원회','https://fsc.go.kr/po020201/85518'],
  sell:['정책브리핑','https://m.korea.kr/news/policyNewsView.do?newsId=148972943','2026년 12월 24일'],
  gift:['정책브리핑','https://www.korea.kr/news/policyNewsView.do?newsId=148965947','2026년 12월 24일'],
  form:['국토교통부 서식','https://www.law.go.kr/flDownload.do?flSeq=161498947','2026년 12월 24일'],
  nts:['국세청','https://www.nts.go.kr/nts/cm/cntnts/cntntsView.do?cntntsId=239033','2026년 12월 24일']
};
const IROS='https://www.iros.go.kr/',GOV='https://www.gov.kr/';
const BUY=[
 {k:'money',t:'돈 확인',subs:[
  {k:'limit',t:'예산 확인',d:'대출 한도와 매달 갚을 돈부터 확인해요.',b:'매달 갚을 돈 계산하기',go:'data-gdcalc'},
  {k:'debt',t:'갚고 있는 대출 정리',d:'신용대출과 할부가 있으면 한도가 줄어요.',b:'대출 입력하기',go:'data-debtopen',src:LAW.debt,
   more:['한 사람의 신용대출이 모두 합쳐 1억 원을 넘으면 받은 날부터 1년 동안 규제지역 집을 살 수 없어요. 마이너스통장은 쓴 돈이 아니라 한도로 세요. 일부를 갚아도 풀리지 않을 수 있으니 은행에 먼저 확인하세요.','전세대출이 있는데 본인이나 배우자가 규제지역의 3억 원 넘는 아파트를 사면, 등기를 마칠 때 전세대출을 갚아야 해요. 산 집에 세입자가 있으면 미뤄질 수 있으니 은행에 확인하세요.']},
  {k:'bank',t:'은행 두 곳 이상 상담',d:'같은 사람도 은행마다 한도와 금리가 달라요.',b:'상담 내용 입력하기',go:'data-gdbank'},
  {k:'gift',t:'가족에게 받는 돈 정하기',d:'그냥 받는 돈인지, 빌리는 돈인지 먼저 정해요.',b:'증여세 계산하기',go:'data-tax="{&quot;kind&quot;:&quot;gift&quot;}"',only:'gift',src:LAW.gift,
   more:['<b>받는 돈</b> 부모에게 10년 동안 받은 돈을 모두 더해 5천만 원까지는 증여세가 없어요. 혼인신고 전후 2년 안에 받으면 1억 원을 더 빼요. 세금이 없어도 받은 달 말일부터 3개월 안에 신고해 두면 나중에 설명하기 쉬워요.','<b>빌리는 돈</b> 차용증만으로는 부족해요. 갚을 소득이 있어야 하고, 이자와 원금을 보낸 기록을 남겨야 해요. 연 4.6%로 계산한 이자보다 1년에 1천만 원 이상 적게 내면 증여세가 나올 수 있어요.','<b>축의금</b> 부모님 손님이 낸 돈은 부모님 돈으로 볼 수 있어요. 누구에게 받았는지 알 수 있게 방명록을 보관하세요.']},
  {k:'order',t:'지금 집을 먼저 팔지 정하기',d:'새 집을 먼저 사면 지금 집이 안 팔릴 때 잔금이 부족할 수 있어요.',only:'sell',
   more:['먼저 팔면 이사할 집을 구할 시간이 짧아요. 비슷한 집이 얼마나 빨리 팔리는지 중개사무소에 물어보세요.','지금 집의 매수인과 계약한 뒤에 새 집을 계약하면 잔금이 부족할 위험이 줄어요.']},
  {k:'home',t:'지금 집 계약 종료일',d:'자동 연장된 계약은 해지를 알리고 3개월 뒤에 끝나요.',b:'종료일 입력하기',go:'data-lease',only:'rent',src:LAW.lease}]},
 {k:'visit',t:'집 방문',subs:[
  {k:'see',t:'집 안 상태 확인',d:'누수, 수압, 채광, 소음을 확인해요.',b:'방문 체크하기',go:'data-gdvisit'},
  {k:'time',t:'다른 시간대에 재방문',d:'낮과 밤, 출근 시간의 분위기가 달라요.',b:'방문 순서 짜기',go:'data-avw="route"'},
  {k:'fee',t:'관리비와 주차',d:'겨울철 관리비와 저녁 주차 여유를 물어봐요.'},
  {k:'who',t:'현재 거주자',d:'세입자가 있으면 나가는 날과 갱신을 요구했는지 문서로 확인해요.',src:LAW.renew,
   more:['세입자가 계약을 갱신하면 바로 들어갈 수 없어요. 직접 살 거라면 새 집주인도 거절할 수 있지만, 계약이 끝나기 6개월 전부터 2개월 전 사이에 알려야 해요. 잔금일이 늦으면 이때를 놓칠 수 있어요.','수도권과 규제지역은 대출받고 6개월 안에 전입해야 해요. 세입자가 그 안에 나가는지 함께 확인하세요.','세입자가 6개월 넘게 남아 있으면 대출을 받을 수 있는지 은행에 먼저 물어보세요.','보증금을 이어받으면 잔금 때 매매가에서 보증금을 뺀 돈을 내고, 세입자가 나갈 때 보증금을 내가 돌려줘요. 보증금 액수는 계약서 원본으로 확인하고 세입자에게도 직접 확인하세요.','국토교통부가 2026년 9월에 발표한 내용이에요. 토지거래허가구역에서도 2026년 5월 12일부터 계속 무주택이면 세입자의 남은 계약 기간만큼 입주를 미룰 수 있고, 신청은 2027년 12월 31일까지예요. 조건은 구청에 꼭 확인하세요. <a class="nb" target="_blank" rel="noopener noreferrer" href="'+LAW.defer[1]+'">정책브리핑 보기</a>']},
  {k:'kb',t:'KB시세 확인',d:'대출 한도는 호가보다 KB시세로 정해지는 경우가 많아요.',b:'KB시세 확인하기',go:'https://kbland.kr/'}]},
 {k:'reg',t:'등기부등본 확인',subs:[
  {k:'own',t:'소유자',d:'등기부등본의 소유자와 매도인이 같은지 확인해요.',b:'등기부등본 확인하기',go:'deed',src:LAW.check},
  {k:'debt',t:'빚과 압류',d:'근저당, 압류, 신탁이 있으면 언제 말소하는지 확인해요.',b:'등기부등본 확인하기',go:'deed',
   more:['대지권 표시가 없거나 "토지 별도등기"가 적혀 있으면 대출이 막히거나 땅에 빚이 남아 있을 수 있어요. 이유와 말소 여부를 은행과 법무사에게 확인하세요.']},
  {k:'bld',t:'건축물대장',d:'위반 건축물이면 대출이 안 될 수 있어요.',b:'정부24 열기',go:GOV,src:LAW.check},
  {k:'union',t:'재건축 조합 여부',d:'조합이 세워진 단지는 사도 조합원이 못 될 수 있어요.',only:'old',src:LAW.union,
   more:['투기과열지구에서 조합설립인가가 난 뒤에 사면 원칙적으로 조합원이 될 수 없어요. 매도인의 사정에 따라 예외가 있어요.','조합설립인가 여부, 매도인이 조합원인지, 예외에 해당하는지, 추가 분담금을 구청과 조합에서 문서로 확인하세요.']},
  {k:'permit',t:'토지거래허가구역 여부',d:'허가구역이면 계약 전에 허가를 받아야 해요.',b:'토지이음에서 확인하기',go:'https://www.eum.go.kr/',only:'reg',src:LAW.permit,
   more:['허가를 받으면 들어가 2년을 살아야 해요.','세입자가 사는 집은 계속 무주택이면 입주를 미룰 수 있다고 국토교통부가 발표했어요. 신청은 2027년 12월 31일까지이고, 조건은 구청에 확인하세요. <a class="nb" target="_blank" rel="noopener noreferrer" href="'+LAW.defer[1]+'">정책브리핑 보기</a>']}]},
 {k:'pre',t:'가계약',subs:[
  {k:'term',t:'조건을 문자로 저장',d:'금액, 잔금일, 대출이 안 될 때의 반환 조건을 남겨요.',
   more:['마음이 바뀌었을 때 가계약금을 돌려받는지도 함께 정해 두세요.','집과 금액, 잔금 시기를 정하고 돈을 보냈다면 계약이 맺어진 것으로 볼 수 있어요.','가계약금만 보냈어도 해제할 때는 약속한 계약금 전체가 기준이 될 수 있어요. 매도인이 해제할 때도 같아요. <a class="nb" target="_blank" rel="noopener noreferrer" href="'+LAW.part[1]+'">대법원 판결 보기</a>','해제하면 얼마를 돌려받는지 문자에 꼭 남기세요.']},
  {k:'acct',t:'입금 계좌',d:'예금주가 등기부등본의 소유자와 같은지 확인해요.'},
  {k:'permit',t:'토지거래허가',d:'휴일을 빼고 최대 15일 걸려요. 허가 전 계약은 효력이 없어요.',only:'reg',src:LAW.permit}]},
 {k:'sign',t:'계약',subs:[
  {k:'name',t:'명의 정하기',d:'누구 이름으로 사는지에 따라 대출, 생애최초 감면, 나중에 낼 세금이 달라요.',b:'이름별 한도 비교하기',go:'data-gdname',only:'two',due:['sign',-7,'tip'],
   more:['어느 쪽이 나은지는 소득과 집을 가진 적이 있는지에 따라 달라요. 대출은 은행에, 감면은 구청에 확인하세요.','대출받는 사람과 집 명의가 같아야 연말정산에서 이자 공제를 받아요.','함께 돈을 내면 각자 낸 금액과 이체 기록을 남기세요. 낸 돈과 명의의 비율이 다르면 증여로 볼 수 있어요.','혼인신고 전이면 배우자 증여 공제를 받을 수 있는지 국세청(126)에 먼저 확인하세요.']},
  {k:'reg',t:'등기부등본 재확인',d:'계약 당일에 새로 발급받아요.',b:'인터넷등기소에서 발급하기',go:IROS,due:['sign',0,'tip']},
  {k:'id',t:'매도인 신분증',d:'대리인이면 위임장과 인감증명서도 확인해요.',due:['sign',0,'tip']},
  {k:'loan',t:'특약: 대출이 거절될 때',d:'계약을 해제하고 계약금을 돌려받는다는 조건이에요.',due:['sign',0,'tip'],
   more:['이 특약을 계약서에 적지 않으면 대출이 나오지 않아도 계약금을 돌려받기 어려워요.','계약 전에 은행 상담으로 한도를 먼저 확인하세요.']},
  {k:'fix',t:'특약: 수리와 근저당',d:'수리할 사람과 근저당 말소일을 정해요.',due:['sign',0,'tip']},
  {k:'tenant',t:'특약: 세입자가 있을 때',d:'나가는 날과, 그날 못 나가면 어떻게 할지 정해요.',src:LAW.renew,due:['sign',0,'tip']},
  {k:'cancel',t:'계약 해제 조건',d:'계약금만 냈다면 매수인은 포기하고, 매도인은 두 배를 돌려주고 해제할 수 있어요.',src:LAW.cancel,due:['sign',0,'tip'],
   more:['한쪽이 중도금을 내는 것처럼 계약을 이행하기 시작하면 이 방법으로는 해제할 수 없어요. 계약서에 다르게 정한 내용이 있는지도 확인하세요.','잔금을 내지 못할 때를 대비해 계약서에 위약금 조항이 있는지, 얼마인지 확인하세요.']},
  {k:'date',t:'잔금일 정하기',d:'대출 심사 기간과 지금 집 보증금 받는 날에 맞춰요.',b:'날짜 입력하기',go:'data-gddate',
   more:['전세대출이 있으면 등기를 마칠 때 갚아야 할 수 있어요. 보증금을 돌려받는 날과 잔금일을 맞추세요.','재산세는 6월 1일에 집을 가진 사람이 내요. 잔금일이 6월 1일이나 그 앞이면 그해 재산세를 내가 내요.']},
  {k:'match',t:'두 집 잔금일 맞추기',d:'새 집 잔금일이 더 빠르면 그 사이 쓸 돈이 필요해요.',only:'sell',
   more:['지금 집 잔금을 받는 날과 새 집 잔금일을 같은 날이나 하루 이틀 차이로 맞추세요.','같은 날이면 돈을 받는 시각과 보내는 시각도 두 중개사무소와 미리 정하세요.']},
  {k:'keep',t:'계약금 이체 기록 보관',d:'거래 신고 때 증빙으로 제출해요.',src:LAW.fund,
   more:['가족에게 받은 돈이나 예금을 옮긴 돈이 있으면 어디서 온 돈인지 알 수 있게 이체 메모와 서류를 함께 보관하세요.']}]},
 {k:'report',t:'거래 신고',subs:[
  {k:'file',t:'부동산 거래 신고',d:'계약 후 30일 안에 해요. 중개사가 있으면 중개사가 신고해요.',b:'거래 신고하기',go:'https://rtms.molit.go.kr/',due:['sign',30,'law'],src:LAW.report},
  {k:'fund',t:'자금조달계획서',d:'규제지역은 모든 집, 그 외 지역은 6억 이상이면 제출해요.',b:'거래 신고하기',go:'https://rtms.molit.go.kr/',due:['sign',30,'law'],src:LAW.fund,
   list:['예금: 예금잔액증명서','주식: 거래내역서','받은 돈: 증여세 신고서나 납세증명서','모은 소득: 소득금액증명원이나 원천징수영수증','집을 판 돈과 보증금: 매매나 임대차 계약서','은행 대출: 대출신청서나 금융거래확인서','빌린 돈: 빌린 사실과 금액을 알 수 있는 서류'],tail:'규제지역이나 토지거래허가구역의 집은 해당하는 서류를 함께 내요.',
   more:['아직 대출을 받지 않았거나 지금 집을 팔지 않아 서류가 없으면 사유서를 내요.','둘이 함께 사면 계획서를 각자 한 장씩 써요. <a class="nb" target="_blank" rel="noopener noreferrer" href="'+LAW.form[1]+'">국토교통부 서식 내려받기</a>']}]},
 {k:'loan',t:'대출 신청',subs:[
  {k:'pick',t:'은행 선택',d:'한도와 금리, 우대 조건을 비교해요.',b:'상담 비교하기',go:'data-gdbank',due:['bal',-60,'tip'],
   more:['연말에는 대출 접수를 줄이거나 멈추는 은행이 있어요. 두 곳 이상에서 잔금일에 받을 수 있는지 확인하세요.','중도상환수수료는 대출받은 날부터 3년 안에 갚을 때만 낼 수 있어요.','보금자리론은 만 40세 미만이면 40년, 만 35세 미만이면 50년도 고를 수 있어요. 신혼은 만 50세, 만 40세 미만까지예요. 매달 갚을 돈은 줄고 이자 합계는 늘어요.','갚는 기간이 퇴직 뒤까지 이어지면 기간과 퇴직 뒤 소득을 은행에 먼저 물어보세요.']},
  {k:'doc',t:'서류 준비',d:'최근 한 달 안에 발급한 서류만 받는 경우가 많아요.',b:'정부24 열기',go:GOV,due:['bal',-55,'tip'],src:LAW.didim,
   list:['신분증','매매계약서','주민등록등본','가족관계증명서','재직·소득 증빙 서류','건강보험 자격득실 확인서','인감증명서와 인감도장','등기부등본']},
  {k:'apply',t:'대출 신청하기',v:['https://www.youtube.com/watch?v=0ZAW8Vfdk4Q','보금자리론 신청하는 법','한국주택금융공사','12분 4초','2024.11.13'],d:'디딤돌 방문 신청은 잔금 50일 전까지예요. 다른 대출은 은행에 확인하세요.',due:['bal',-50,'tip'],src:LAW.didim},
  {k:'wait',t:'대출 심사',d:'결과 예정일을 입력하면 앱에서 알려 드려요.'},
  {k:'ok',t:'승인 내용 확인',d:'금액과 금리가 상담 때와 같은지 확인해요.',b:'상담 비교하기',go:'data-gdbank',due:['bal',-14,'tip'],
   more:['잔금 전까지 신용대출이나 카드론을 새로 받거나 직장을 옮기면 다시 심사할 수 있어요. 꼭 필요하면 은행에 먼저 물어보세요.']},
  {k:'day',t:'대출금 입금 시각',d:'잔금 시각에 맞는지 은행과 법무사에게 확인해요.',due:['bal',-3,'tip']}]},
 {k:'tax',t:'잔금과 등기',subs:[
  {k:'cap',t:'이체 한도 올리기',d:'하루 이체 한도가 잔금보다 커야 해요.',due:['bal',-3,'tip']},
  {k:'reg',t:'등기부등본 최종 확인',d:'잔금을 보내기 직전에 새로 발급받아요.',b:'인터넷등기소에서 발급하기',go:IROS,due:['bal',0,'tip']},
  {k:'off',t:'근저당 말소',d:'매도인이 대출을 갚고 말소 서류를 냈는지 확인해요.',due:['bal',0,'tip']},
  {k:'bill',t:'관리비와 공과금 정산',d:'잔금일까지 사용한 금액은 매도인이 내요.',more:['매도인에게 선수관리비를 따로 돌려줘야 할 수 있어요. 금액은 관리사무소에 확인하세요.','세입자가 사는 집이면 세입자가 나갈 때 장기수선충당금을 집주인이 돌려줘요. 앞 주인 때 쌓인 몫을 누가 낼지 잔금 때 정하세요.'],due:['bal',0,'tip']},
  {k:'cost',t:'등기 비용 견적 받기',d:'법무사 보수, 인지세, 채권 할인 비용이 집값과 따로 들어요.',more:['법무사 두 곳에서 항목별 견적을 받아 비교하세요. 채권 할인 비용은 날마다 달라요.','복비에 부가세가 붙는지도 중개사무소에 미리 물어보세요.'],due:['bal',-7,'tip'],src:LAW.cost},
  {k:'key',t:'잔금 지급과 열쇠 받기',d:'집 상태를 사진으로 남기고 현관 비밀번호를 바꿔요.',due:['bal',0,'tip']},
  {k:'tax',t:'취득세 납부',d:'잔금일부터 60일 안에 내요. 등기하려면 먼저 내야 해요.',b:'취득세 계산하기',go:'tax',due:['bal',60,'law'],src:LAW.deed},
  {k:'first',t:'생애최초 감면 신청',d:'최대 200만 원, 인구감소지역 집은 300만 원이에요. 3년 안에 팔거나 임대하면 다시 내야 해요.',only:'first',due:['bal',60,'law'],src:LAW.first,
   more:['60㎡ 이하이고 6억(수도권 밖은 3억) 이하인 빌라는 최대 300만 원이에요.','2026년부터 3개월 안에 전입해야 하는 조건은 없어졌어요.','세입자가 있는 집을 샀다면 3년은 그 계약이 끝나는 날부터 세요. 남은 계약이 1년 안일 때만 감면돼요.']},
  {k:'deed',t:'소유권 이전 등기',d:'잔금일부터 60일 안에 해요. 맡겼다면 완료됐는지 확인해요.',b:'인터넷등기소에서 발급하기',go:IROS,due:['bal',60,'law'],src:LAW.deed,
   more:['등기가 끝나면 등기권리증(등기필정보)을 받아 보관하세요. 잃어버리면 다시 발급되지 않아요.']}]},
 {k:'move',t:'이사와 전입신고',subs:[
  {k:'book',t:'이사 예약',d:'엘리베이터 사용 시간도 관리사무소에 예약해요.',due:['move',-30,'tip']},
  {k:'dep',t:'기존 집 보증금 받기',d:'잔금일보다 늦게 받으면 그 사이 자금이 필요해요.',only:'rent',due:['move',0,'tip']},
  {k:'in',t:'전입신고',d:'이사 후 14일 안에 해요.',b:'정부24 열기',go:GOV,due:['move',14,'law']},
  {k:'flaw',t:'숨은 하자 확인',d:'누수 같은 하자는 알게 된 날부터 6개월 안에 매도인에게 책임을 물을 수 있어요.',src:LAW.flaw,
   more:['계약할 때 알았거나 조금만 살펴도 알 수 있던 하자는 어려워요. 책임을 줄이는 특약이 있는지도 확인하세요.','발견하면 날짜가 나오게 사진을 찍고 매도인에게 문자로 바로 알리세요.']},
  {k:'stay',t:'대출 전입 의무',d:'전입 기한은 대출마다 달라요. 은행에 확인하세요.'},
  {k:'sell',t:'지금 집 파는 기한',d:'대출과 세금의 기한이 달라요. 더 빠른 날에 맞추세요.',only:'sell',src:LAW.sell,
   more:['<b>대출</b> 수도권과 규제지역은 대출받은 날부터 6개월 안에 명의를 넘겨야 해요. 넘기지 못하면 대출을 바로 갚아야 하고 3년 동안 주택 대출이 막혀요. 다른 지역은 은행에 확인하세요.','<b>양도세</b> 새 집을 산 날부터 3년, 두 집이 모두 조정대상지역이면 2년 안에 팔아야 비과세를 받을 수 있어요. 지금 집을 사고 1년이 지나 새 집을 샀는지, 2년 이상 갖고 있었는지도 봐요. 살 때 조정대상지역이었다면 2년 살았는지도 봐요. 국세상담센터(126)에 먼저 확인하세요.','<b>취득세</b> 새 집이 조정대상지역이면 3년, 지금 집도 조정대상지역이면 2년 안에 팔아야 해요. 넘기면 8%로 다시 계산해 차액을 내요. 구청에 확인하세요.','새 집을 계약하고 계약금을 낸 날이 양도세는 2026년 8월 3일, 취득세는 8월 26일까지면 3년이에요.']},
  {k:'name',t:'가스·전기·수도 명의 변경',d:'가스 연결은 이사 며칠 전에 예약해요.',due:['move',-3,'tip']},
  {k:'ded',t:'연말정산 준비',d:'취득 당시 공시가격이 6억 이하면 대출 이자를 공제받을 수 있어요.',b:'홈택스 열기',go:'https://www.hometax.go.kr/',src:LAW.nts,
   more:['등기한 날부터 3개월 안에 받은 대출이어야 해요.','대출받은 사람과 집주인이 같아야 해요. 집은 내 이름인데 배우자가 빌리면 공제받지 못해요.','연말에 세대가 가진 집이 한 채 이하인 세대주가 받아요.','갚는 기간이 15년 이상이어야 해요. 고정금리이거나 나눠 갚으면 10년 이상도 돼요.','한도는 갚는 방식에 따라 한 해 600만~2,000만 원이에요.']}]}
];
const WARN=['토지거래허가구역이면 계약 전에 허가를 받아야 해요.','실거래가보다 많이 싸면 이유를 먼저 확인하세요.'];
// 은행에서 물어볼 것. 공개된 기준이 없어 상담에서만 알 수 있는 것들이다.
const ASK=['집값은 KB시세와 감정가 중 무엇으로 보나요?','방 공제 금액은 얼마인가요?','갚고 있는 대출과 카드가 한도에 얼마나 영향을 주나요?','배우자와 소득을 합치면 한도가 얼마나 달라지나요?','금리는 고정인가요, 변동인가요? 우대 조건은요?','중도 상환 수수료는 얼마인가요?','대출 인지세와 국민주택채권 비용은 얼마인가요? 인지세는 은행과 반씩 내서, 대출이 1억 넘고 10억까지면 7만 5천 원이에요.','심사는 며칠 걸리고 언제까지 신청하나요?','잔금일 오전에 대출금이 입금되나요?','갚는 기간을 몇 년까지 할 수 있나요?','화재보험을 들어야 하나요?'];
const KIND=['은행 대출','디딤돌','보금자리론','다른 대출'];
const STATE=['상담함','신청함','심사 중','승인','안 됨'];

const day=s=>/^\d{4}-\d\d-\d\d$/.test(String(s||''))&&new Date(s+'T00:00:00Z').toISOString().slice(0,10)===s;
const real=s=>{try{return day(s)}catch{return false}};
function plus(s,n){
  const d=new Date(s+'T00:00:00Z'),m=/^(-?\d+)m$/.exec(n);
  if(!m){d.setUTCDate(d.getUTCDate()+Number(n));return d.toISOString().slice(0,10)}
  // 달로 세는 기한은 같은 날짜, 그 달에 없는 날이면 그 달 마지막 날
  const at=d.getUTCDate();d.setUTCDate(1);d.setUTCMonth(d.getUTCMonth()+Number(m[1]));
  d.setUTCDate(Math.min(at,new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,0)).getUTCDate()));
  return d.toISOString().slice(0,10)
}
// 지금 사는 집 계약이 e에 끝날 때 알리는 기간. st: wait 아직, now 알릴 때, late 지남, end 계약이 끝남
function lease(e,today){
  if(!real(e))return null;
  const from=plus(e,'-6m'),by=plus(plus(e,'-2m'),-1);
  return {end:e,from,by,st:today>e?'end':today>by?'late':today>=from?'now':'wait'}
}
const left=(s,today)=>Math.round((Date.parse(s+'T00:00:00Z')-Date.parse(today+'T00:00:00Z'))/864e5);
const has=(c,k,s)=>!!(c&&(c[k]||c[k+'.'+s]));

// 고른 대출에 맞는 전입 기한 하나만 앞세운다. 확인한 규정이 없는 대출은 날짜를 만들지 않는다.
function stay(kind,zone){
  if(kind==='디딤돌')return {d:'디딤돌은 대출받고 한 달 안에 전입해야 해요.',due:['bal','1m','law'],src:LAW.didim};
  if(kind==='은행 대출'&&(zone==='cap'||zone==='reg'))return {d:'수도권과 규제지역은 대출받고 6개월 안에 전입해야 해요.',due:['bal','6m','law'],src:LAW.fsc};
  return null
}
// 은행 주담대로 살 때만 6개월을 날짜로 센다. 세금 기한은 지금 집이 어디인지 몰라 날짜를 만들지 않는다.
function sellBy(kind,zone,loan){
  if(loan===false||kind&&kind!=='은행 대출'||zone!=='cap'&&zone!=='reg')return null;
  return {d:'대출받고 6개월 안에 명의까지 넘겨야 해요. 세금 기한은 따로 있어요.',due:['bal','6m','law']}
}
// ctx {reg,first,rent,two,old,sell,gift}: true, false, 모르면 null. loan false는 대출 없이 사는 사람
function plan(steps,ctx={}){
  return steps.map(s=>({...s,subs:(s.subs||[{k:'all',t:s.t,d:s.d,b:s.b,go:s.go}]).filter(x=>!x.only||ctx[x.only]!==false).map(x=>s.k==='move'&&x.k==='stay'?{...x,...stay(ctx.kind,ctx.zone)}:s.k==='move'&&x.k==='sell'?{...x,...sellBy(ctx.kind,ctx.zone,ctx.loan)}:x)}))
}
// 두 사람이 적은 것은 칸마다 나중에 적은 쪽을 쓴다. x는 지운 표시.
function merge(a,b){
  const out={};
  for(const f of ['m','d','b']){
    out[f]={};
    for(const src of [a,b])for(const [id,v] of Object.entries(src?.[f]||{}))if(v&&(!out[f][id]||(v.at||0)>(out[f][id].at||0)))out[f][id]=v;
    for(const id of Object.keys(out[f]))if(out[f][id].x)delete out[f][id]
  }
  return out
}
// 할 일의 기한. 사람이 적은 날이 먼저다.
function dueOf(x,id,info){
  const own=info?.m?.[id]?.d;if(real(own))return {day:own,law:false,own:true};
  const at=x.due&&info?.d?.[x.due[0]]?.v;
  return real(at)?{day:plus(at,x.due[1]),law:x.due[2]==='law',own:false}:null
}
// 체크 합친 것(c)과 적은 것(info)으로 할 일을 한 줄로 편다.
function flat(steps,c,info,today){
  return steps.flatMap((s,i)=>s.subs.map(x=>{
    const id=s.k+'.'+x.k,due=dueOf(x,id,info);
    return {i,s,x,id,done:has(c,s.k,x.k),due,n:due?left(due.day,today):null,ing:!!info?.m?.[id]?.s,m:info?.m?.[id]||{}}
  }))
}
// 지금 할 일: 늦은 것(정해진 기한 먼저), 이레 안에 올 것, 하고 있는 것, 그다음 순서.
function todo(rows,max=3){
  const L=rows.filter(r=>!r.done),rank=r=>r.n!=null&&r.n<0?(r.due.law||r.due.own?0:1):r.n!=null&&r.n<=7?2:r.ing?3:4;
  return L.map((r,j)=>({r,j,g:rank(r)})).sort((a,b)=>a.g-b.g||(a.g<3?a.r.n-b.r.n:0)||a.j-b.j).slice(0,max).map(x=>x.r)
}
function when(r){
  if(r.n==null)return r.ing?'하는 중':'';
  if(r.n<0)return r.due.law||r.due.own?-r.n+'일 지났어요':'권장일이 지났어요';
  return r.n?r.n+'일 남았어요':'오늘이에요'
}
// 옛 "집 사는 순서" 여덟 칸의 체크를 지금 단계로 옮긴다. 후보 고르기는 여기에 없는 단계라 뺀다.
const OLD=[['money'],[],['visit'],['reg'],['pre','sign'],['loan'],['tax'],['move']];
const fromOld=d=>Object.fromEntries(OLD.flatMap((L,i)=>d?.[i]?L.map(k=>[k,1]):[]));
// 단계째 해 둔 옛 체크에서 한 칸만 풀면 나머지는 그대로 남긴다.
function flip(c,step,k,on){
  const out={...c},id=step.k+'.'+k;
  if(on){out[id]=on;return out}
  if(out[step.k]){const at=out[step.k];delete out[step.k];for(const x of step.subs)out[step.k+'.'+x.k]??=at}
  delete out[id];return out
}
const api={LAW,lease,BUY,WARN,ASK,KIND,STATE,plan,merge,flat,todo,when,plus,left,real,has,flip,fromOld,stay};
if(typeof module==='object'&&module.exports)module.exports=api;else root.HMDeal=api;
})(typeof window==='object'?window:globalThis);
