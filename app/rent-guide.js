/* 전세와 월세를 구하는 화면. 여는 법: window.openRent('find'|'look'|'terms')
   맞는 곳    신고된 전월세 계약(app/rent) 가운데 적은 예산 내 새 계약을 단지마다 모은다. 지금 나온 매물이 아니다.
   방문 체크  집마다 확인한 것과 고칠 곳을 적는다. 고칠 곳은 특약의 입주 전 수리 문구로 이어진다.
   특약       상황에 맞는 문구와 이유. 법무부 주택임대차표준계약서에 있는 것과 흔히 쓰는 예시를 나눠 적는다.
   금액과 지역은 이 기기(hc-rent)에만 둔다. 방문 체크와 찜, 고른 특약은 계정에도 저장한다(표시의 rent-h:집, rent-f:찜, rent-c). 계약 준비 화면의 전세와 월세 순서는 window.HMRent로 넘긴다.
   기준(2026-12-23 확인)
   표준계약서  담보권 설정 제한, 밀린 세금과 앞선 보증금, 입주 전 수리, 수리비 나누기, 철거와 재건축 계획
   보증        주택도시보증공사 전세보증금반환보증: 보증금과 앞선 빚이 집값의 90% 안, 수도권 7억 지방 5억, 계약 기간 절반 전 신청
   대항력      이사와 전입신고를 마친 다음 날부터. 당일로 바꾸는 법안은 2026-11-12 현재 국회에 있었다.
   빌라 보증   연립, 다세대 집값은 공시가격의 140%가 먼저, 감정평가가 있으면 그 값이 먼저. 그 90%(공시가격의 126%)에서 앞선 빚을 뺀 만큼(2026-12-23 확인)
   집주인 조회 계약 전에 동의 없이 보증 건수, 보증 금지, 3년 대위변제. 최대 7일, 한 달 3번(국토교통부 2025-05-26)
   신고        보증금 6천만 원이나 월세 30만 원을 넘으면 30일 안
   세금 열람   국세징수법 109조, 지방세징수법 6조: 계약한 뒤 보증금 1천만 원을 넘으면 시작일까지 동의 없이 */
(()=>{
'use strict';
const FORM_URL='https://www.immigration.go.kr/sites/moj/download/20231006_01.pdf',HUG='https://www.khug.or.kr/hug/web/ig/dr/igdr000001.jsp',GOV='https://www.gov.kr/',IROS='https://www.iros.go.kr/',RTMS='https://rtms.molit.go.kr/',LAW='https://www.easylaw.go.kr/';
const SF=['주택임대차표준계약서',FORM_URL],SH=['주택도시보증공사',HUG],SL=['찾기쉬운 생활법령',LAW],SP=['정책브리핑','https://m.korea.kr/news/policyNewsView.do?newsId=148943643'],SI=['찾기쉬운 생활법령','https://www.easylaw.go.kr/CSA/template/hwp/csm/1972/3-1-2-3/parsed/content.view.html'],SR=['찾기쉬운 생활법령','https://easylaw.go.kr/CSP/CnpClsMain.laf?popMenu=ov&csmSeq=629&ccfNo=4&cciNo=4&cnpClsNo=1'],SQ=['주택도시보증공사','https://www.khug.or.kr/hug/web/ge/er/geer000101.jsp?gotoPage=4'];
const go=k=>'data-rentgo="'+k+'"';

/* ── 할 일에 붙이는 공공기관 영상 [주소, 제목, 올린 곳, 길이, 올린 날]. 2026-12-27에 올린 곳과 재생되는 것을 확인했다 ── */
const VR=['https://www.youtube.com/watch?v=qMuEFKmmlEE','위험한 집 알아보는 법','국토교통부','15분 53초','2025.8.11'],VS=['https://www.youtube.com/shorts/aPYWWv8jx-4','전세사기 막는 법','국토교통부','57초','2025.10.27'],
 VG=['https://www.youtube.com/watch?v=6fZ9UFtKErU','전세보증 가입하는 법','국토교통부','1분 49초','2025.3.4'],VO=['https://www.youtube.com/shorts/eWQiqtaZoS4','집주인 정보 확인하는 법','주택도시보증공사','2분 29초','2026.2.20'];
/* ── 계약 준비 화면에 넘기는 순서 ── */
const REG=[
 {k:'own',t:'소유자 확인',d:'등기부 갑구의 이름이 집주인 신분증과 같은지 봐요.',b:'인터넷등기소 열기',go:IROS},
 {k:'debt',t:'앞선 빚 확인',v:VR,d:'을구의 근저당과 내 보증금을 더해 집값과 비교해요.',b:'등기부 입력하기',go:'data-deed="{}"'},
 {k:'seize',t:'압류와 신탁 확인',d:'압류, 가압류, 가등기, 임차권등기, 신탁이 있으면 멈추고 물어봐요.'},
 {k:'build',t:'건축물대장 확인',d:'위반건축물인지, 계약할 호수가 실제로 있는지 봐요.',b:'정부24 열기',go:GOV},
 {k:'multi',t:'다른 세입자 보증금',d:'한 집주인의 다가구라면 먼저 들어온 보증금이 모두 얼마인지 물어봐요.',src:SF},
 {k:'paper',t:'집주인에게 받을 서류',d:'확정일자 부여현황과 납세증명서를 보여 달라고 해요.',src:SI,more:['계약할 때 집주인은 두 서류를 보여 주거나, 내가 직접 볼 수 있게 동의해야 해요.']},
 {k:'house',t:'전입세대확인서',d:'먼저 전입한 사람이 있는지 집주인에게 떼어 달라고 해요.',src:SI}];
const PAST={k:'past',t:'집주인 보증 사고 조회',v:VO,d:'보증공사가 대신 갚아 준 적이 있는지 봐요. 최대 7일 걸려요.',b:'신청 방법 보기',go:SP[1],due:['sign',-7,'tip'],src:SP,more:['집주인 동의 없이 볼 수 있어요. 보증에 든 집의 수, 보증이 막힌 사람인지, 최근 3년 동안 대신 갚아 준 횟수가 나와요.','공인중개사에게 계약할 뜻을 확인받고 안심전세 앱이나 주택도시보증공사 지사에서 신청해요. 한 달에 3번까지 되고, 집주인에게 문자가 가요.']};
const SEE=[
 {k:'look',t:'집 안 확인',d:'벽지, 물, 전기, 가스, 보일러를 하나씩 확인해요.',b:'방문 체크하기',go:go('look')},
 {k:'time',t:'다른 시간에 다시 방문',d:'밤길, 주차, 소음은 낮에 알기 어려워요.'}];
const SIGN=[
 {k:'who',t:'집주인 본인 확인',d:'대리인이 나오면 위임장과 인감증명서를 보고 집주인과 통화해요.'},
 {k:'again',t:'등기부 다시 확인',v:VS,d:'계약하는 날 새로 떼어 바뀐 것이 없는지 봐요.',b:'인터넷등기소 열기',go:IROS,due:['sign',0,'tip']},
 {k:'terms',t:'특약 정하기',d:'말로 한 약속은 계약서에 있어야 지켜져요.',b:'특약 선택',go:go('terms'),src:SF},
 {k:'acct',t:'집주인 계좌로 보내기',d:'계약금과 잔금은 등기부 소유자 이름의 계좌로만 보내요.'}];
const REPORT={k:'report',t:'임대차 신고',subs:[
 {k:'file',t:'30일 안에 신고',d:'보증금 6천만 원이나 월세 30만 원을 넘으면 해요. 신고가 필요 없는 군 지역도 있어요.',b:'신고 홈페이지 열기',go:RTMS,due:['sign',30,'law'],src:SF}]};
const MOVE=[
 {k:'before',t:'잔금 보내기 전 등기부',d:'그날 다시 떼어 새 빚이 없을 때만 잔금을 보내요.',b:'인터넷등기소 열기',go:IROS,due:['bal',0,'tip']},
 {k:'photo',t:'들어간 날 사진 저장',d:'흠이 있는 곳과 계량기 숫자를 찍어 집주인에게 보내요.',b:'방문 체크하기',go:go('look'),due:['move',0,'tip']},
 {k:'live',t:'전입신고와 확정일자',d:'같은 날 해요. 보증금을 지키는 힘은 다음 날부터 생겨요.',b:'정부24 열기',go:GOV,due:['move',0,'tip'],src:SF},
 {k:'late',t:'전입신고 기한',d:'이사하고 14일 안에 하지 않으면 과태료가 나올 수 있어요.',due:['move',14,'law']},
 {k:'bill',t:'공과금 나누기',d:'이사한 날을 기준으로 전기, 가스, 수도, 관리비를 정산해요.',due:['move',0,'tip']}];
const END={k:'end',t:'사는 동안과 끝날 때',subs:[
 {k:'owner',t:'집주인이 바뀌면',d:'전입신고를 하고 살고 있으면 새 집주인이 보증금 돌려줄 의무를 이어받아요.',src:SQ,more:['보증보험에 들었다면 신청한 지사나 은행에 임대인 변경을 신청해요.']},
 {k:'tell',t:'나갈지 미리 알리기',d:'끝나기 6개월 전부터 2개월 전 사이에 문자로 남겨요.',src:SF},
 {k:'renew',t:'계약 갱신',d:'한 번 요구할 수 있고, 보증금과 월세는 5%까지만 올라요.',src:SF},
 {k:'stop',t:'자동으로 이어졌다면',d:'언제든 끝낼 수 있어요. 집주인이 알림을 받은 날부터 3개월 뒤에 끝나요.',src:SR,more:['계약 갱신을 요구해서 이어진 계약도 같아요.']},
 {k:'back',t:'보증금 받고 나가기',d:'못 받았으면 짐과 주소를 옮기기 전에 임차권등기부터 알아봐요.',src:SL}]};
window.HMRent={
 jeon:[
  {k:'price',t:'시세와 돈 확인',subs:[
   {k:'rent',t:'전세 시세 확인',d:'내 예산으로 실제 계약된 단지와 금액을 알 수 있어요.',b:'전세 시세 보기',go:go('find')},
   {k:'sale',t:'매매와 비교하기',d:'전세금이 집값에 가까울수록 돌려받기 어려워요.',b:'매매 실거래 보기',go:'data-avw="find"'},
   {k:'loan',t:'전세대출 확인',d:'집을 정하기 전에 은행에서 되는 금액과 금리를 물어봐요.'}]},
  {k:'visit',t:'방문',subs:SEE},
  {k:'reg',t:'서류 확인',subs:REG},
  {k:'owe',t:'집주인 확인',subs:[
   PAST,
   {k:'nat',t:'밀린 국세 확인',d:'계약 전에는 집주인 동의가 필요해요. 계약 뒤에는 보증금이 1천만 원을 넘으면 동의 없이 세무서에서 봐요.',due:['bal',-1,'tip']},
   {k:'loc',t:'밀린 지방세 확인',d:'시군구청에서 같은 방법으로 봐요. 계약을 시작하는 날까지만 돼요.',due:['bal',-1,'tip']}]},
  {k:'guard',t:'보증보험 확인',subs:[
   {k:'can',t:'가입되는 집인지',v:VG,d:'보증금과 앞선 빚이 집값의 90% 안이어야 해요. 보증금은 수도권 7억, 그 밖은 5억까지예요.',b:'가입 조건 보기',go:HUG,src:SH,more:['빌라는 공시가격의 126%에서 앞선 빚을 뺀 금액까지 돼요. 감정평가를 받으면 그 값으로 봐요.']},
   {k:'ban',t:'막는 문구 확인',d:'보증금 받을 권리를 넘기지 못한다는 특약이 있으면 가입할 수 없어요.',src:SH}]},
  {k:'sign',t:'계약',subs:SIGN},
  REPORT,
  {k:'move',t:'잔금과 이사',subs:MOVE},
  {k:'ins',t:'보증보험 가입',subs:[
   {k:'join',t:'이사하고 바로 가입',v:VG,d:'계약 기간의 절반이 지나기 전까지 신청할 수 있어요.',b:'보증 홈페이지 열기',go:HUG,due:['move',14,'tip'],src:SH}]},
  END],
 wol:[
  {k:'price',t:'예산 확인',subs:[
   {k:'rent',t:'월세 시세 확인',d:'내 예산으로 실제 계약된 단지와 금액을 알 수 있어요.',b:'월세 시세 보기',go:go('find')},
   {k:'all',t:'한 달에 드는 돈',d:'월세에 관리비, 전기, 가스, 수도, 인터넷을 더해 봐요.'}]},
  {k:'visit',t:'방문',subs:SEE},
  {k:'reg',t:'서류 확인',subs:[...REG,PAST,{k:'tax',t:'집주인 세금',d:'계약 뒤에는 보증금이 1천만 원을 넘으면 동의 없이 밀린 세금을 볼 수 있어요.',due:['bal',-1,'tip']}]},
  {k:'fee',t:'관리비',subs:[
   {k:'in',t:'포함된 항목',d:'수도, 인터넷, 청소, 승강기 중 무엇이 포함되는지 물어봐요.'},
   {k:'winter',t:'겨울 금액',d:'지난겨울 고지서를 보여 달라고 해요.'},
   {k:'write',t:'계약서에 입력하기',d:'한 달 10만 원 이상이면 항목별 금액을 입력하는 칸이 있어요.',src:SF}]},
  {k:'sign',t:'계약',subs:SIGN},
  REPORT,
  {k:'move',t:'잔금과 이사',subs:MOVE},
  {k:'ded',t:'연말정산',subs:[
   {k:'keep',t:'낸 기록 모으기',d:'계좌 이체 내역과 계약서를 보관해요. 전입신고가 되어 있어야 해요.'},
   {k:'ask',t:'월세 세액공제',d:'총급여 8천만 원 이하 무주택자가 대상이에요. 2026년에 낸 월세는 1천만 원까지예요.',b:'홈택스 열기',go:'https://www.hometax.go.kr/'}]},
  END],
 warn:{
  jeon:['신탁 등기가 있으면 신탁회사 동의부터 확인해요.','돈은 집주인 이름의 계좌로만 보내요.'],
  wol:['돈은 집주인 이름의 계좌로만 보내요.','보증금이 크면 전세처럼 확인해요.']}};

// 전세 순서에서 열면 전세로, 월세 순서에서 열면 월세로 열린다.
for(const k of ['jeon','wol'])window.HMRent[k]=window.HMRent[k].map(s=>({...s,subs:s.subs.map(x=>x.go?.startsWith('data-rentgo')?{...x,go:x.go+' data-rentkind="'+k+'"'}:x)}));

/* ── 방문 때 확인할 것. 두 번째 칸은 직접 해 보는 방법 ── */
const FIX=['괜찮아요','고쳐야 해요'],ASK=['확인했어요','더 물어보기'];
const LOOK=[
 ['벽과 바닥',FIX,[
  ['paper','벽지','찢긴 곳, 얼룩, 들뜬 곳을 봐요. 새로 해 주는지도 물어봐요.'],
  ['floor','장판과 마루','찍힌 곳, 벌어진 곳, 밟으면 꺼지는 곳을 봐요.'],
  ['mold','곰팡이와 물 자국','천장 모서리, 창가, 옷장 뒤, 욕실 천장을 봐요.'],
  ['crack','금과 못 자국','벽에 금이나 구멍이 있으면 사진을 찍어요.'],
  ['door','방문과 문틀','열고 닫아 보고 손잡이와 잠금을 돌려 봐요.']]],
 ['물',FIX,[
  ['press','수압','부엌과 욕실 물을 함께 틀고 변기를 내려 봐요.'],
  ['hot','뜨거운 물','뜨거운 물이 얼마나 빨리, 끊기지 않고 나오는지 봐요.'],
  ['drain','물 빠짐과 냄새','세면대에 물을 받았다 빼 보고 하수구 냄새를 맡아요.'],
  ['toilet','변기','물이 잘 내려가는지, 흔들리지 않는지 봐요.'],
  ['leak','물 새는 곳','싱크대와 세면대 아래를 휴대전화 불빛으로 봐요.']]],
 ['전기, 가스, 난방',FIX,[
  ['plug','콘센트와 스위치','충전기를 꽂아 보고 스위치를 모두 눌러 봐요.'],
  ['light','조명','방마다 켜 봐요. 깜빡이는 등이 있는지 봐요.'],
  ['break','차단기','자주 내려가는지 물어보고 뚜껑을 열어 봐요.'],
  ['gas','가스','도시가스인지 엘피가스인지 묻고 밸브와 냄새를 확인해요.'],
  ['boiler','보일러','켜서 바닥이 따뜻해지는지 보고 제조 연도를 확인해요.']]],
 ['창문과 문',FIX,[
  ['window','창문','모두 열고 닫고 잠가 봐요. 바람이 새는지 손을 대 봐요.'],
  ['net','방충망','찢긴 곳과 빠지는 곳을 봐요.'],
  ['lock','현관문과 잠금장치','도어락을 눌러 보고 보조 잠금이 있는지 봐요.'],
  ['noise','소음','창을 닫고 1분 동안 조용히 들어 봐요.'],
  ['sun','햇빛과 바람','불을 끄고 밝은지 보고 창을 열어 바람이 통하는지 봐요.']]],
 ['딸린 가전',FIX,[
  ['aircon','에어컨','켜서 찬 바람과 냄새를 확인해요. 물이 새는지도 봐요.'],
  ['wash','세탁기와 냉장고','돌려 보고 고장 나면 누가 고치는지 물어봐요.'],
  ['cook','가스레인지와 후드','불이 붙는지, 후드가 빨아들이는지 봐요.'],
  ['sink','싱크대와 수납장','문과 서랍을 모두 열어 봐요. 벌레 흔적도 봐요.']]],
 ['관리비와 생활',ASK,[
  ['fee','관리비','한 달 금액과 포함된 항목, 겨울 금액을 물어봐요.'],
  ['meter','계량기','전기, 가스, 수도 계량기가 우리 집만 따로인지 봐요.'],
  ['net2','인터넷','건물에 정해진 회사가 있는지, 따로 내는지 물어봐요.'],
  ['park','주차','내 차 자리가 있는지, 밤에도 자리가 남는지 봐요.'],
  ['trash','쓰레기와 택배','버리는 곳과 택배 받는 곳을 봐요.'],
  ['safe','밤길과 공동 현관','공동 현관이 잠기는지, 골목이 밝은지 봐요.']]],
 ['집주인에게 물어볼 것',ASK,[
  ['repair','고장 나면 누가','보일러, 수도, 전기가 고장 나면 누가 고치는지 물어봐요.'],
  ['new','도배와 장판','들어가기 전에 새로 해 주는지, 언제 끝나는지 물어봐요.'],
  ['pet','반려동물과 못 박기','가능한지 묻고 특약으로 남겨요.'],
  ['date','들어가는 날','지금 사는 사람이 나가는 날과 맞는지 확인해요.'],
  ['plan','팔거나 새로 지을 계획','계약 기간에 팔거나 고치거나 허물 계획이 있는지 물어봐요.']]],
 ['입주하는 날',ASK,[
  ['shot','흠 사진과 동영상','방마다 네 벽, 바닥, 천장을 날짜가 나오게 찍어요.'],
  ['send','집주인에게 보내기','찍은 흠을 문자로 보내 두면 나갈 때 다툼이 줄어요.'],
  ['num','계량기 숫자','전기, 가스, 수도 숫자를 찍어요.'],
  ['key','열쇠와 비밀번호','받은 열쇠 수를 확인하고 비밀번호를 바꿔요.']]]];
const ITEMS=LOOK.flatMap(([g,l,L])=>L.map(([k,t,d])=>({k,t,d,g,fix:l===FIX})));

/* ── 특약. when이 있으면 그 상황을 고른 사람에게만 나온다. std는 표준계약서에 있는 내용 ── */
const CASES=[['loan','전세대출을 받아요'],['ins','보증보험에 들 거예요'],['debt','등기부에 빚이 있어요'],['agent','대리인이 나와요'],['trust','신탁 등기가 있어요'],['opt','가전이 딸려 있어요'],['pet','반려동물과 살아요']];
const TERMS=[
 {k:'keep',std:1,t:'새 빚을 내지 않기',why:'보증금을 지키는 힘은 이사와 전입신고를 한 다음 날부터 생겨요. 그 사이에 집주인이 빚을 내면 내 순서가 밀릴 수 있어요.',
  x:'임대인은 임차인이 전입신고와 확정일자를 받기로 한 ____년 __월 __일의 다음 날까지 저당권 등 담보권을 설정하지 않는다. 이를 어기면 임차인은 계약을 해제 또는 해지할 수 있고, 임대인은 손해를 배상한다.'},
 {k:'tax',std:1,t:'숨긴 빚과 밀린 세금',why:'밀린 세금이나 먼저 들어온 보증금은 내 보증금보다 먼저 빠져나갈 수 있어요.',
  x:'계약 전에 알리지 않은 선순위 임대차 정보가 있거나 임대인의 미납·체납 국세와 지방세가 ____원을 넘으면, 임차인은 임대차 시작일까지 위약금 없이 계약을 해제할 수 있고 임대인은 받은 돈을 모두 돌려준다.'},
 {k:'fix',std:1,t:'들어가기 전에 고칠 곳',why:'말로 한 약속은 잊기 쉬워요. 고칠 곳, 날짜, 비용 낼 사람을 정해 둬요.',
  x:c=>'임대인은 ____년 __월 __일까지 다음을 임대인 비용으로 수리한다: '+(c.fix.length?c.fix.join(', '):'________')+'. 그날까지 끝나지 않으면 임차인이 수리하고 그 비용을 보증금 또는 차임에서 뺄 수 있다.'},
 {k:'who',std:1,t:'살다가 고장 나면',why:'큰 설비는 집주인이, 전구처럼 작은 것은 세입자가 고치는 것이 보통이에요. 미리 정해 두면 다툼이 줄어요.',
  x:'난방, 상·하수도, 전기시설 등 주요 설비의 노후나 불량에 따른 수리는 임대인이 부담하고, 임차인의 고의·과실로 생긴 파손과 전구 등 소모품 교체는 임차인이 부담한다.'},
 {k:'plan',std:1,t:'허물거나 새로 지을 계획',why:'계약 기간에 공사가 시작되면 중간에 나가야 할 수 있어요.',
  x:'임대인은 계약 기간 안에 철거나 재건축 계획이 없음을 확인한다.'},
 {k:'loan',when:'loan',t:'대출이 안 나오면',why:'집이나 집주인 사정으로 대출이 거절되면 계약금을 잃을 수 있어요.',
  x:'임대인은 임차인의 전세자금대출에 협조한다. 임대인 또는 임차주택의 사정으로 대출이 승인되지 않으면 계약은 없던 것으로 하고, 임대인은 계약금을 바로 모두 돌려준다.'},
 {k:'ins',when:'ins',t:'보증보험이 안 되면',why:'가입할 수 없는 집이라는 것을 계약한 뒤에 아는 일이 많아요.',
  x:'임대인은 임차인의 전세보증금반환보증 가입에 필요한 절차에 협조한다. 임대인 또는 임차주택의 사정으로 가입이 거절되면 임차인은 위약금 없이 계약을 해제할 수 있고, 임대인은 받은 돈을 모두 돌려준다.'},
 {k:'debt',when:'debt',t:'있던 빚 갚고 지우기',why:'잔금으로 갚기만 하고 등기를 지우지 않으면 다시 빌려 쓸 수 있는 빚도 있어요.',
  x:'임대인은 잔금일에 받은 잔금으로 등기부 을구 순위번호 __번 근저당권의 채무를 모두 갚고, 그날 말소등기를 신청한다. 이를 어기면 임차인은 계약을 해제할 수 있고, 임대인은 받은 돈을 모두 돌려주고 손해를 배상한다.'},
 {k:'agent',when:'agent',t:'대리인과 계약할 때',why:'집주인 모르게 맺은 계약이면 보증금을 돌려받기 어려워요. 서류를 보고 집주인과 직접 통화도 해요.',
  x:'이 계약은 임대인의 대리인 ______이(가) 위임장과 임대인의 인감증명서를 제출하고 체결한다. 보증금과 차임은 임대인 명의의 계좌로만 보낸다.'},
 {k:'trust',when:'trust',t:'신탁회사 동의',why:'신탁된 집은 등기부의 주인이 신탁회사예요. 동의 없이 맺으면 집을 비워 줘야 할 수 있어요. 신탁원부를 먼저 떼어 봐요.',
  x:'임대인은 계약 전에 신탁회사와 우선수익자의 임대차 동의서를 임차인에게 준다. 동의가 없거나 사실과 다르면 계약은 없던 것으로 하고, 임대인은 받은 돈을 바로 모두 돌려준다.'},
 {k:'opt',when:'opt',t:'딸린 가전과 가구',why:'오래되어 고장 난 것까지 세입자가 물어 주는 일을 막아요.',
  x:'임대인이 두는 물건은 ________이며 입주일에 정상 작동을 함께 확인한다. 노후로 생긴 고장은 임대인이 수리하거나 바꿔 준다.'},
 {k:'pet',when:'pet',t:'반려동물',why:'나중에 안 된다고 하면 나가야 할 수도 있어요. 종류와 수까지 정해 둬요.',
  x:'임대인은 임차인이 반려동물(______, __마리)과 함께 사는 것에 동의한다. 반려동물로 생긴 파손은 임차인이 원래대로 고친다.'},
 {k:'back',t:'원래대로 돌려놓기',why:'살면서 자연스럽게 낡은 벽지와 장판까지 물어 주지 않게 해요. 입주한 날 사진이 기준이 돼요.',
  x:'임차인은 고의나 과실로 생긴 파손만 원래대로 고치며, 보통의 사용으로 벽지와 바닥 등이 낡은 것은 제외한다. 입주일에 찍어 서로 나눈 사진을 기준으로 한다.'},
 {k:'fee',t:'관리비',why:'월세 대신 관리비를 올리는 일을 막아요.',
  x:'관리비는 월 ____원이며 ________을(를) 포함한다. 여기에 없는 항목은 받지 않고, 금액을 바꾸려면 서로 합의한다.'},
 {k:'end',t:'끝나면 바로 돌려받기',why:'다음 세입자가 들어와야 준다는 말로 미루는 일이 많아요.',
  x:'임대인은 계약이 끝나고 임차인이 집을 넘겨주면 다음 임차인을 구했는지와 관계없이 보증금을 바로 돌려준다.'},
 {k:'bill',t:'이사 전 공과금',why:'앞사람이 밀린 요금을 떠안지 않게 해요.',
  x:'잔금일 전까지의 관리비와 공과금은 임대인이 정산한다.'}];

/* ── 화면 ── */
const css=`
dialog.rentPage{position:fixed;inset:0;margin:0 auto;width:min(100%,560px);max-width:100%;height:100dvh;max-height:100%;border:0;border-radius:0;padding:0 0 calc(24px + env(safe-area-inset-bottom));background:#fff;color:#1D1B1A;overflow-y:scroll;overscroll-behavior:contain;word-break:keep-all;overflow-wrap:anywhere}

.rentPage *{box-sizing:border-box}.rentPage [hidden]{display:none!important}
.rentPage>header{position:sticky;top:0;z-index:3;background:#fff;border-bottom:1px solid #EFEBE8;padding:calc(5px + env(safe-area-inset-top)) 10px 8px}
.rentPage .wonFix{min-height:44px;padding:0;border:0;background:none;font:inherit;font-weight:700;color:#B5401F;text-decoration:underline;text-underline-offset:3px}.rentPage .top .sendHome{margin-left:auto;display:grid;place-items:center}.rentPage .top{display:flex;align-items:center;gap:4px}.rentPage .top button{min-width:44px;min-height:44px;font-size:26px;line-height:1;color:#1D1B1A;background:none;border:0}
.rentPage h2{font-size:20px;line-height:1.5;margin:0;letter-spacing:-.02em}
.rentPage h3{font-size:18px;line-height:1.45;margin:22px 0 6px;letter-spacing:-.02em}
.rentPage .in{padding:14px 20px 0}
.onePage{padding-bottom:0!important}.onePage .in{padding:0 20px 20px}.onePage .oneMeta{margin:0;font-size:15px;line-height:1.5;color:#716B67}.onePage .oneTabs{display:flex;gap:20px;margin:12px -20px 0;padding:0 20px;overflow-x:auto;scrollbar-width:none}.onePage .oneTabs::-webkit-scrollbar{display:none}html[data-design] body .onePage .oneTabs button:not(#_):not(#__):not(#___){flex:none;height:44px;min-height:44px!important;padding:0!important;border:0!important;border-bottom:2px solid transparent!important;border-radius:0!important;background:none!important;color:#716B67!important;font-size:16px!important;font-weight:500!important}html[data-design] body .onePage .oneTabs button[aria-pressed=true]:not(#_):not(#__):not(#___){border-bottom-color:#1D1B1A!important;color:#1D1B1A!important;font-weight:700!important}
.onePage .oneTop{margin:20px 0 0}.onePage .oneTop small{display:block;font-size:14px;color:#716B67}html[data-design] body .onePage .oneTop b:not(#_):not(#__):not(#___){display:block;font-size:30px!important;line-height:40px;font-weight:700;letter-spacing:-.02em;color:#1D1B1A}.onePage .saleLine{margin:4px 0 0}html[data-design] body .onePage :is(.oneGo,.oneRow):not(#_):not(#__):not(#___){display:flex;align-items:center;justify-content:space-between;width:100%;min-height:54px!important;margin:16px 0 0;padding:0 16px!important;border:0!important;border-radius:12px!important;background:#F7F4F2!important;color:#1D1B1A!important;font-size:16px!important;font-weight:700!important;text-align:left}html[data-design] body .onePage .oneRow:not(#_):not(#__):not(#___){margin:0;padding:0!important;border-top:1px solid #EFEBE8!important;border-radius:0!important;background:none!important;font-size:17px!important}html[data-design] body .onePage h3:not(#_):not(#__):not(#___){margin:28px 0 4px;font-size:19px!important;font-weight:700}.onePage .deals{margin-top:0}.onePage .deals :is(td:first-child){padding-left:0}.onePage .deals td:last-child{padding-right:0}.onePage .oneSrc .note{margin:0 0 12px}
html[data-design] body .onePage .in>section:not(#_):not(#__):not(#___){margin:28px 0 12px!important;padding:0!important;border-radius:0!important;background:none!important}
.onePage>footer{position:sticky;bottom:0;z-index:3;display:grid;grid-template-columns:1fr 1fr;gap:8px;padding:10px 20px calc(16px + env(safe-area-inset-bottom));border-top:1px solid #EFEBE8;background:#fff}html[data-design] body .onePage>footer button:not(#_):not(#__):not(#___){width:100%;height:50px;min-height:50px!important;margin:0;border:0!important;border-radius:12px!important;font-size:16px!important}html[data-design] body .onePage>footer .sub:not(#_):not(#__):not(#___){background:#F7F4F2!important}
.rentPage .seg{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:4px;background:#F7F4F2;border-radius:14px;padding:4px}
.rentPage .seg button{min-height:44px;border:0;border-radius:11px;background:none;color:#716B67;font-size:15px;font-weight:500;letter-spacing:-.03em;padding:0}
.rentPage .seg button[aria-pressed=true]{background:#fff;color:#1D1B1A;font-weight:700;box-shadow:0 1px 4px rgba(25,31,40,.12)}
.rentPage header .seg{margin:4px 10px 0}
.rentPage .f{display:block;margin:14px 0 0;font-size:15px;font-weight:700}
.rentPage .box{display:flex;align-items:center;margin-top:6px;border:1px solid #EFEBE8;border-radius:12px;background:#fff;padding:0 14px}
.rentPage .box:focus-within{border-color:var(--brand-ink,#CF3419);box-shadow:0 0 0 1px var(--brand-ink,#CF3419)}
.rentPage .box input,.rentPage .box select{flex:1;width:100%;min-width:0;min-height:50px;border:0;outline:0;background:none;font:inherit;font-size:17px;font-weight:700;color:#1D1B1A;padding:0}
.rentPage .box :is(input,select):is(:focus,:focus-visible){outline:0!important;box-shadow:none!important}
.rentPage .box input::placeholder{color:#716B67;font-weight:500}.rentPage .box i{font-style:normal;font-weight:500;color:#716B67}
.rentPage small{font-size:14px;line-height:1.5;color:#716B67;font-weight:500}.rentPage .f small{display:block;margin-top:4px;min-height:21px}
.rentPage .two{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
.rentPage .areaTwo .box{margin-top:6px;padding:0 10px}.rentPage .areaTwo select{font-size:16px}.rentPage .areaTwo select:disabled{color:#716B67;opacity:1}
.rentPage .chips{display:flex;flex-wrap:wrap;gap:8px;margin-top:8px}
.rentPage .chips button{min-height:44px;padding:0 14px;border:1px solid #EFEBE8;border-radius:12px;background:#fff;color:#716B67;font-size:15px;font-weight:500}
.rentPage .chips button[aria-pressed=true]{border-color:#1D1B1A;background:#1D1B1A;color:#fff;font-weight:700}
.rentPage .main{display:flex;align-items:center;justify-content:center;width:100%;min-height:52px;margin-top:16px;border:0;border-radius:14px;background:var(--btn,#CF3419);color:#fff;font-size:16px;font-weight:700}
.rentPage .main:disabled{background:#EFEBE8;color:#716B67}
.rentPage .sub{width:100%;min-height:48px;margin-top:10px;border:1px solid #EFEBE8;border-radius:14px;background:#fff;color:#1D1B1A;font-size:15px;font-weight:700}
.rentPage .txt{display:flex;flex-wrap:wrap;justify-content:center;gap:4px 8px;margin-top:8px}.rentPage .txt button{min-height:44px;padding:0 10px;border:0;background:none;color:#716B67;font-size:15px;font-weight:500;text-decoration:underline;text-underline-offset:4px}
.rentPage .oneMoney{display:grid;gap:3px;margin:10px 0 0;padding:14px 18px;border-radius:18px;background:#F7F4F2;font-size:15px;line-height:1.5;color:#716B67}.rentPage .oneMoney b{color:#1D1B1A;font-size:17px}.rentPage .oneMoney small{font-size:14px}
.rentPage .autoLoan .owe{margin:12px 0 10px;padding-top:10px;border-top:1px solid #F6D5C9;font-size:15px;line-height:1.5}.rentPage .autoLoan .owe:empty{display:none}.rentPage .autoLoan .owe .link{white-space:nowrap}
.rentPage .autoLoan :is(small,.owe) .link{min-height:32px;padding:0;border:0;background:none;color:#CF3419;font:inherit;font-weight:700;text-decoration:underline;text-underline-offset:3px}
.rentPage .pickBox h3{margin-top:26px}.rentPage .pickBox .two .f{font-size:14px}.rentPage .pickBox .note{margin:10px 0 0}
.rentChosen .oneMoney{display:grid;gap:2px;margin-top:10px;font-size:15px;line-height:1.5}.rentChosen .oneMoney b{font-size:17px}.rentChosen>span{display:block}html body .rentChosen :is(span,b) span{display:inline}html body .rentChosen .oneMoney>span{display:block}
.rentPage .note.bad{color:#CF3419;font-weight:500;margin-top:6px}
.rentPage .say{margin:14px 0 0;padding:16px 18px;border-radius:18px;background:var(--brand-soft,#F7F4F2)}
.rentPage .say b{display:block;font-size:19px;line-height:1.4;letter-spacing:-.02em}.rentPage .say p{margin:4px 0 0;font-size:14.5px;line-height:1.55;color:#716B67}
.rentPage .cond{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:12px;font-size:15px;line-height:1.5;font-weight:500}.rentPage .cond button{flex:none;min-height:44px;padding:0 0 0 8px;border:0;background:none;color:var(--brand-ink,#CF3419);font-size:15px;font-weight:700}
.rentPage .hit{display:block;width:100%;text-align:left;border:0;border-top:1px solid #EFEBE8;background:none;padding:14px 0;color:inherit;font:inherit}
.rentPage .hit h4{margin:0;font-size:17px;line-height:1.4}.rentPage .hit h4+small{display:block}
.rentPage .hit strong{display:block;margin-top:6px;font-size:19px;letter-spacing:-.02em}
.rentPage .hit p{margin:4px 0 0;font-size:14.5px;line-height:1.55;color:#716B67}.rentPage .leaseHead{margin:28px 0 4px;font-size:18px;scroll-margin-top:140px;outline:0}.rentPage .say .toLease{display:block;width:100%;min-height:44px;margin:6px 0 -8px;padding:0;border:0;background:none;text-align:left;font-size:14.5px;font-weight:500;line-height:1.45;color:#1D1B1A}.rentPage .needCheck{white-space:nowrap;font-weight:500;color:#1D1B1A}.rentPage .say a{white-space:nowrap;display:inline-block;padding:10px 0;color:inherit;text-decoration:underline}.rentPage .hit p.bad{color:#CF3419;font-weight:500}
.rentPage .acts{display:flex;flex-wrap:wrap;gap:8px;margin-top:8px}.rentPage .acts button[aria-pressed=true]{border-color:#1D1B1A;background:#1D1B1A;color:#fff}
.rentPage .cmp{width:100%;border-collapse:collapse;table-layout:fixed;margin-top:8px;font-size:15px}.rentPage .cmp th{width:72px;text-align:left;font-weight:500;color:#716B67}.rentPage .cmp :is(th,td){padding:12px 4px;border-bottom:1px solid #EFEBE8;vertical-align:middle;line-height:1.45}.rentPage .cmp td{font-weight:700}.rentPage .cmp .box{padding:0 8px;margin:0}.rentPage .cmp select{font-size:15px;text-overflow:ellipsis}.rentPage .cmp .go{display:block;width:100%;min-height:44px;padding:0 4px;border:1px solid #D9DEE3;border-radius:12px;background:#fff;color:#1D1B1A;font:inherit;font-size:14px;font-weight:700}.rentPage .cmp small{display:block;margin-bottom:6px;font-size:13px;color:#716B67}.rentPage .cmp .bad{color:#CF3419}
.rentPage .hit button{min-height:44px;padding:0 14px;border:1px solid #EFEBE8;border-radius:12px;background:#fff;color:#1D1B1A;font-size:15px;font-weight:700}
.rentPage .guard{margin-top:12px;padding:14px 16px;border:1px solid #EFEBE8;border-radius:16px}.rentPage .guard b{font-size:16px}.rentPage .guard p{margin:4px 0 0;font-size:15px;line-height:1.55}.rentPage .guard small{display:block;margin-top:6px;font-size:13px;line-height:1.5;color:#716B67}.rentPage .guard.bad :is(b,p){color:#CF3419}.rentPage .saleLine a{display:inline-block;padding:10px 0;color:inherit;text-decoration:underline;text-underline-offset:3px}.rentPage .saleLine{margin:10px 0 0;font-size:15px;line-height:1.55;color:#716B67}.rentPage .saleLine.bad{color:#CF3419;font-weight:500}.rentPage .deals td:last-child{text-align:right}.rentPage .deals td{vertical-align:middle}.rentPage .deals{table-layout:auto}.rentPage .deals :is(td:first-child,small){white-space:nowrap}.rentPage .cmp :is(th,td){overflow-wrap:break-word;word-break:keep-all}.rentPage .deals small{display:inline-block;margin-left:6px}
.rentPage .hit .pr{display:flex;flex-wrap:wrap;align-items:baseline;gap:2px 8px;margin-top:6px}.rentPage .hit .pr span{font-size:14px;color:#716B67}
html[data-design] body .rentPage .hit .pr strong:not(#_):not(#__):not(#___){margin:0;font-size:18px!important;font-weight:700;color:#1D1B1A!important}
html[data-design] body .rentPage #rentOut .say:has(.sortBy):not(#_):not(#__),html[data-design] body .rentPage .say:has(.sortBy):not(#_):not(#__):not(#___){display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:0 8px;margin:8px 0 0;padding:0 0 8px;border:0;border-radius:0;background:none}
.rentPage .say:has(.sortBy)>:not(b,.sortBy){grid-column:1/-1}.rentPage .say .sortBy{grid-area:1/2;margin:0}.rentPage .say:has(.sortBy)>b{grid-area:1/1;font-size:17px}.rentPage .say:has(.sortBy)>p{margin:0}
.rentPage .hit.row{position:relative;cursor:pointer;padding-right:48px}.rentPage .hit .open:not(#_):not(#__){display:block;width:100%;min-height:0!important;padding:0;border:0;border-radius:0;background:none;color:inherit;font:inherit;text-align:left}.rentPage .hit .open i{font-style:normal;font-weight:500;color:#716B67}.rentPage .hit .heartI:not(#_):not(#__){position:absolute;top:6px;right:-10px;z-index:1;width:44px;height:44px;padding:0;border:0;border-radius:50%;background:none;color:#716B67;font-size:22px!important;line-height:44px;text-align:center}.rentPage .hit .heartI[aria-pressed=true]:not(#_):not(#__){color:#CF3419}
.rentPage .sortBy{display:flex;justify-content:flex-end;margin:6px 0 0}.rentPage .sortBy select{min-height:44px;border:0;background:none;color:#716B67;font:inherit;font-size:14px;font-weight:500;text-align:right}
.rentPage .rentGoBar{position:sticky;bottom:calc(-24px - env(safe-area-inset-bottom));z-index:2;margin:16px -20px calc(-24px - env(safe-area-inset-bottom));padding:8px 20px calc(16px + env(safe-area-inset-bottom));background:#fff}.rentPage .rentGoBar .main{margin:0}
.rentPage .hit[aria-busy=true] .sale{visibility:hidden}
.rentPage .note{margin:14px 0 0;font-size:14px;line-height:1.6;color:#716B67}.rentPage .note a{color:#1D1B1A;font-weight:700}
.rentPage .autoLoan{margin:14px 0;padding:14px 16px;border-radius:16px;background:#F7F4F2;color:#1D1B1A}.rentPage .autoLoan [data-atop]{display:grid;gap:3px;font-size:15px;line-height:1.45}.rentPage .autoLoan [data-atop]>b{font-size:19px}.rentPage .autoLoan .sub{margin-top:8px}.rentPage .autoLoan label{display:block;margin-top:10px;font-size:14px}.rentPage .autoLoan input{display:block;width:100%;height:44px;margin:0;accent-color:#C3421A;touch-action:pan-y}.rentPage .autoLoan small{display:block;color:#716B67;font-size:13px;line-height:1.5}.rentPage .autoLoan [hidden]{display:none}.rentPage .loTwo{display:grid;grid-template-columns:repeat(auto-fit,minmax(9.5em,1fr));gap:8px;margin:6px 0 10px}.rentPage .loTwo button{display:grid;gap:2px;align-content:start;text-align:left;padding:10px 12px;border:1px solid #EFEBE8;border-radius:14px;background:#fff;color:#1D1B1A;font-size:14px;line-height:1.45}.rentPage .loTwo button[aria-pressed=true]{border-color:#1D1B1A;box-shadow:inset 0 0 0 1px #1D1B1A}.rentPage .loTwo b{color:#716B67;font-weight:500}.rentPage .loTwo strong{font-size:17px}.rentPage .loTwo button>span{color:#716B67;font-size:13px}.rentPage .rgTight{margin:4px 0 8px;font-size:14px;line-height:1.5}.rentPage .rgTight button{min-height:44px;padding:0;border:0;background:none;color:#CF3419;font-size:14px;font-weight:700;text-decoration:underline;text-align:left}
.rentPage .condPay{margin:2px 0 0;font-size:14px;color:#716B67}
.rentPage details.g{border-top:1px solid #EFEBE8}.rentPage details.g>summary{display:flex;align-items:center;justify-content:space-between;gap:10px;min-height:54px;font-size:17px;font-weight:700;cursor:pointer;list-style:none}
.rentPage summary::-webkit-details-marker{display:none}
.rentPage details.g>summary span{font-size:14px;font-weight:500;color:#716B67;white-space:nowrap}
.rentPage .it{padding:12px 0 14px;border-top:1px dashed #EFEBE8}.rentPage .it b{display:block;font-size:16px;line-height:1.45}.rentPage .it small{display:block}
.rentPage .it div{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin-top:8px}
.rentPage .it div button{min-height:44px;border:1px solid #EFEBE8;border-radius:12px;background:#fff;color:#716B67;font-size:15px;font-weight:500;padding:0 4px}
.rentPage .it button[data-v="1"][aria-pressed=true]{border-color:#0B7A4B;background:#EAF7F0;color:#0B6B42;font-weight:700}
.rentPage .it button[data-v="2"][aria-pressed=true]{border-color:#1D1B1A;background:#1D1B1A;color:#fff;font-weight:700}
.rentPage .tm{border-top:1px solid #EFEBE8;padding:14px 0}
.rentPage .tm label{display:flex;gap:12px;align-items:flex-start;min-height:44px;cursor:pointer}.rentPage .tm input{flex:none;width:22px;height:22px;margin:2px 0 0;accent-color:var(--brand-ink,#CF3419)}
.rentPage .tm b{display:block;font-size:16.5px;line-height:1.45}.rentPage .tm em{font-style:normal;font-size:13px;font-weight:700;color:#716B67}
.rentPage .tm p{margin:8px 0 0 34px;font-size:14.5px;line-height:1.6;color:#716B67}.rentPage .tm p.words{padding:12px 14px;border-radius:12px;background:#F7F4F2;color:#1D1B1A}
.rentPage textarea{display:block;width:100%;min-height:76px;margin-top:6px;border:1px solid #EFEBE8;border-radius:12px;padding:12px 14px;font:inherit;font-size:16px;color:#1D1B1A;background:#fff;resize:vertical}
html body .rentTop{margin:24px 0 16px;padding:0;border:0;background:none}html body .rentTop h2{margin:0;font-size:18px;line-height:1.4;letter-spacing:-.02em}html body .rentTop p{margin:2px 0 6px;font-size:14px;line-height:1.5;color:#716B67}html body .rentTop button{display:flex!important;align-items:center;justify-content:space-between;gap:10px;width:100%;min-height:56px;padding:10px 0!important;margin:0!important;border:0!important;border-top:1px solid #EFEBE8!important;border-radius:0!important;background:none!important;box-shadow:none!important;color:#1D1B1A;text-align:left;font:inherit}html body .rentTop button:first-child{border-top:0!important}html body .rentTop button b{display:block;font-size:16px;line-height:1.4}html body .rentTop button small{display:block;font-size:14px;line-height:1.45;color:#716B67}html body .rentTop button strong{font-size:15px;line-height:1.4;text-align:right;flex:none}html body .rentTop button.all{justify-content:center;color:var(--brand-ink,#CF3419);font-size:15px;font-weight:700}
html body #firstHome .rentHomeRow{display:flex;align-items:center;justify-content:space-between;gap:12px;width:100%;min-height:60px;margin:10px 0;padding:12px 16px;border:1px solid #EFEBE8!important;border-radius:16px;background:#fff!important;color:#1D1B1A;text-align:left;font:inherit}
.rentHomeRow b{display:block;font-size:16px;line-height:1.4}.rentHomeRow small{display:block;font-size:14px;line-height:1.45;color:#716B67}.rentHomeRow i{font-style:normal;font-weight:700;font-size:15px;color:var(--brand-ink,#CF3419);white-space:nowrap}
`;
const sheet=document.createElement('style');sheet.textContent=css;document.head.append(sheet);
const E=()=>window.X_fdEnv,day4=v=>window.hcDay(v),esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const won=n=>{n=Math.round(n);const e=Math.floor(n/10000),m=n%10000;return (e?e.toLocaleString()+'억'+(m?'\u00a0':''):'')+(m||!e?m.toLocaleString()+'만':'')};
// 좁은 표 칸에서는 억 뒤에서만 줄이 바뀐다.
const wonCell=n=>won(n).replace('억\u00a0','억 ');
// 전월세도 계약하고 30일 안에 신고한다(보증금 6천만 원이나 월세 30만 원을 넘을 때). 계약 목록마다 같은 말로 붙인다.
const LATE30='최근 30일 계약은 신고 전일 수 있어요.';
const KIND={jeon:'전세',wol:'월세'},TYPE={apt:['아파트',''],villa:['빌라','v'],office:['오피스텔','o']},SIZE={all:['전체',0,1e9],s:['40㎡ 아래',0,40],m:['40~60㎡',40,60],l:['60~85㎡',60,85.0001],x:['85㎡ 넘게',85.0001,1e9]};
let S,dlg,one,tab='find',view={},seq=0;
const blank=()=>({k:'jeon',type:'apt',size:'all',own:'',loan:'',rate:'',mon:'',sg:[],homes:[],favs:[],at:0,cases:[],off:[]});
/* 기기와 계정 가운데 나중에 고친 쪽을 쓴다. 계정에 저장한다고 알리기 전에 적은 집(at 없음)은 다시 고칠 때까지 기기에만 둔다.
   같은 기기에서 다른 계정이 적은 집은 지우지 않고 따로 둔다. */
const HK='rent-h:',FK='rent-f:',list=x=>Array.isArray(x)?x:[];
function stored(){
 let v={};try{v=JSON.parse(localStorage.getItem('hc-rent')||'{}')||{}}catch{}
 const c=window.X_rentStore,u=c?.me;if(!u)return v;
 const all=[...list(v.homes),...list(v.other)],mine=h=>!h.u||h.u===u,gone=new Set(list(v.gone).filter(mine).map(h=>h.id)),M=c.mine();
 let homes=all.filter(mine);const other=all.filter(h=>!mine(h));
 for(const [key,r] of Object.entries(M)){
  if(!key.startsWith(HK)||!r)continue;
  const id=+key.slice(HK.length),h=homes.find(h=>h.id===id);
  if(r.x){if(h&&!(h.at>r.at))homes=homes.filter(x=>x!==h)}
  else if(gone.has(id))continue;
  else if(!h)homes.push({memo:'',n:'',day:'',...r,ck:{...r.ck},id,u});
  else if(r.at>(h.at||0)){delete h.pk;delete h.dep;delete h.mon;Object.assign(h,r,{ck:{...r.ck},u})}
 }
 homes.sort((a,b)=>a.id-b.id);
 const F=[...list(v.favs),...list(v.otherF)],otherF=F.filter(f=>!mine(f)),fg=new Map(F.filter(mine).map(f=>[f.id,f]));
 for(const [key,r] of Object.entries(M))if(key.startsWith(FK)&&r?.at>(fg.get(key.slice(FK.length))?.at||0))fg.set(key.slice(FK.length),{...r,id:key.slice(FK.length),u});
 if(v.cu&&v.cu!==u){v.cases=[];v.off=[];v.td={};v.cAt=0}
 const t=M['rent-c'];if(t?.at>(v.cAt||0)){v.cases=list(t.c);v.off=list(t.o);v.td=t.td||{};v.cAt=t.at}
 return {...v,cu:u,homes,other,favs:[...fg.values()],otherF}
}
// 홈의 전월세 안내도 새 기기에서 계정에 저장한 것을 읽는다.
window.X_rentState=stored;
// 지금 보는 집의 방문 체크가 남아 있으면 '2 / 39'처럼 돌려준다. 홈 안내가 쓴다.
window.X_rentLeft=()=>{const v=stored(),h=list(v.homes),x=h.find(x=>x.id===v.at)||h.at(-1),n=x?ITEMS.filter(i=>x.ck?.[i.k]).length:0;return n&&n<ITEMS.length?n+' / '+ITEMS.length:''};
let pushing=0,later;
/* 계정보다 새로 고친 것만 보낸다. 실패하면 기기에 남아 있다가 다음에 다시 보낸다. */
async function push(){
 clearTimeout(later);const c=window.X_rentStore,u=c?.me;if(!u||!S||pushing)return;
 const M=c.mine(),out={};
 for(const h of S.homes)if(h.at&&(!h.u||h.u===u)&&h.at>(M[HK+h.id]?.at||0))out[HK+h.id]={n:h.n,ck:{...h.ck},memo:h.memo,day:h.day,...(h.fid?{fid:h.fid}:{}),...(h.pk?{pk:h.pk}:{}),...(h.dep!=null&&h.dep!==''?{dep:h.dep}:{}),...(h.mon!=null&&h.mon!==''?{mon:h.mon}:{}),at:h.at};
 for(const f of list(S.favs))if((!f.u||f.u===u)&&f.at>(M[FK+f.id]?.at||0)){const {id,u:_,...x}=f;out[FK+id]=x}
 for(const g of list(S.gone))if((!g.u||g.u===u)&&g.at>(M[HK+g.id]?.at||0))out[HK+g.id]={x:1,at:g.at};
 if(S.cAt>(M['rent-c']?.at||0))out['rent-c']={c:[...S.cases],o:[...S.off],...(S.td?{td:{...S.td}}:{}),at:S.cAt};
 if(!Object.keys(out).length)return;
 pushing=1;let ok=false;try{ok=await c.write(I=>({...I,...out}))}catch{}pushing=0;
 if(ok){S.gone=list(S.gone).filter(g=>!out[HK+g.id]||g.at>out[HK+g.id].at);save()}
 const e=dlg?.querySelector('[data-kept]');if(e)e.textContent=ok?kept():'계정에 저장하지 못했어요. 연결되면 다시 저장할게요.';
 if(ok&&(S.homes.some(h=>h.at>(c.mine()[HK+h.id]?.at||0))||list(S.favs).some(f=>f.at>(c.mine()[FK+f.id]?.at||0))))soon()
}
const soon=()=>{clearTimeout(later);later=setTimeout(push,900)};
const touch=h=>{h.at=Date.now();h.u=window.X_rentStore?.me||h.u;save();soon()};
const touchTerms=()=>{S.cAt=Date.now();save();soon()};
// 특약 화면을 마쳤는지. 해당하는 상황이 없어도 복사했거나 계약 준비로 넘어갔으면 마친 것이다.
const termsDone=()=>{if(S.td?.[S.k])return;S.td={...S.td,[S.k]:1};touchTerms()};
const kept=()=>!window.X_rentStore?.me||window.hcGuest?.()?'이 기기에 저장돼요.':window.X_rentStore.peer()?'내 계정에 저장돼요. 연결된 두 사람만 볼 수 있어요.':'내 계정에 저장돼요.';
const peerHomes=()=>{const p=window.X_rentStore?.peer?.();return p?Object.entries(p.items).filter(([k,r])=>k.startsWith(HK)&&r&&!r.x&&Object.keys(r.ck||{}).length).map(([k,r])=>({...r,id:k,who:p.n})):[]};
addEventListener('online',()=>{if(!S)return;push()});
function load(){
 autoVal=null;S={...blank(),...stored()};for(const k of ['sg','homes','favs','cases','off'])if(!Array.isArray(S[k]))S[k]=[];
 if(!KIND[S.k])S.k='jeon';if(!TYPE[S.type])S.type='apt';if(!SIZE[S.size])S.size='all';if(S.type==='office'&&office===0)S.type='apt';
 // 앞에서 넣은 예산과 지역은 다시 묻지 않는다.
 const seed=window.X_rentSeed?.()||{};
 if(S.own===''&&seed.cash>0){S.own=String(Math.round(seed.cash));S.fromMine=1}
 if(!S.sg.length&&Array.isArray(seed.sg))S.sg=seed.sg.slice(0,3);
 // 고른 지역이 없으면 적어 둔 사는 곳부터 보인다. 지우면 다시 넣지 않는다.
 if(!S.sg.length&&!S.sgOff&&Array.isArray(seed.home))S.sg=seed.home.filter(c=>sidoOf(c)).slice(0,2)
}
function save(){try{localStorage.setItem('hc-rent',JSON.stringify(S));return true}catch{toast('이 기기에 저장하지 못했어요.');return false}}
const toast=m=>{const t=dlg?.querySelector('.told');if(t)t.textContent=m;E()?.toast?.(m)};
const num=v=>{const s=String(v??'').replace(/[,\s만원]/g,'');return s===''?0:/^\d{1,7}(\.\d+)?$/.test(s)?+s:NaN};
// 만원 칸에 적은 금액. "1억 5천", "1.5억"은 매매 쪽과 같은 셈(index.html의 wholeManwon)으로 읽는다.
const man=v=>{const s=String(v??'').trim();if(/[억천백만]/.test(s))return window.X_manOf?.(s)??NaN;const t=s.replace(/[,\s원]/g,'');return t===''?0:/^\d{1,10}(\.\d+)?$/.test(t)?+t:NaN};
// 만원 칸에 원으로 적은 값. 스스로 바꾸지 않고 고친 값을 단추로 보인다.
const inWon=(k,n)=>n>=(k==='mon'?1e5:1e6);
const amount=k=>{const n=man(S[k]);return inWon(k,n)||k!=='mon'&&n%1?NaN:n};
const regions=()=>Object.entries(E()?.NAT?.d||{});
// 홈에서 고른 시도를 목록 맨 위에 둔다.
const near=L=>{const P=E()?.pickedSds?.()||[];return [...L.filter(([sd])=>P.includes(sd)),...L.filter(([sd])=>!P.includes(sd))]};
const sgName=c=>{const r=regions().find(([,v])=>v.sg&&Object.hasOwn(v.sg,c));return r?r[0]+' '+r[1].sg[c][0]:c};

// 같은 시도의 이름은 한 번만 적는다: 서울 도봉구, 강북구
const sgNames=L=>{let at='';return L.map(c=>{const n=sgName(c),i=n.indexOf(' '),sd=i<0?'':n.slice(0,i),out=sd&&sd===at?n.slice(i+1):n;at=sd;return out}).join(', ')};
// 시도를 먼저, 그 안의 시군구를 다음에 고른다. 전국 256곳을 한 목록에 늘어놓지 않는다.
// 처음 시도는 방금 고른 시도, 이미 고른 시군구의 시도, 첫 화면 목록에서 본 시도, 홈에서 고른 시도 순서로 이어받는다.
const sidoOf=c=>regions().find(([,v])=>v.sg&&Object.hasOwn(v.sg,c))?.[0]||'';
function areaPick(){
 const L=near(regions()),has=n=>L.some(([sd])=>sd===n),sd=[view.sd,sidoOf(S.sg.at(-1)),HOT.at,...(E()?.pickedSds?.()||[])].find(n=>n&&has(n))||'',sg=L.find(([n])=>n===sd)?.[1].sg||{};
 return '<div class="f">찾을 지역</div><div class="two areaTwo"><span class="box"><select data-sido aria-label="시도 선택"><option value="">시도 선택</option>'+L.map(([n])=>'<option value="'+esc(n)+'"'+(n===sd?' selected':'')+'>'+esc(n)+'</option>').join('')+'</select></span><span class="box"><select data-add aria-label="시군구 선택"'+(sd?'':' disabled')+'><option value="">'+(S.sg.length?'시군구 추가':'시군구 선택')+'</option>'+Object.entries(sg).filter(([c])=>!S.sg.includes(c)).sort((a,b)=>a[1][0].localeCompare(b[1][0],'ko')).map(([c,x])=>'<option value="'+esc(c)+'">'+esc(x[0]||sd)+'</option>').join('')+'</select></span></div>'
}

/* 맞는 곳 */
// 대출은 마이에 넣은 연봉과 나이로 한도까지 계산하고, 막대로 줄일 수 있다. 은행에서 확인한 금액을 적으면 그 값을 쓴다.
let autoKey='',autoVal=null;
function auto(){
 const own=amount('own'),mon=S.k==='wol'?amount('mon')||0:0;if(!window.X_rentLoan||Number.isNaN(own))return null;
 const k=JSON.stringify([own,S.sg,S.size,mon,window.X_rentKey?.()]);
 if(k!==autoKey||!autoVal){autoKey=k;autoVal=window.X_rentLoan(own,S.sg,{big:S.size==='x',rent:mon*24})}
 return autoVal
}
function budget(){
 const own=amount('own'),A=S.loan===''?auto():null,top=A?.max?.loan||0;
 const loan=A?Math.min(Number.isFinite(S.lo?.[S.k])?S.lo[S.k]:S.k==='wol'?0:top,top):amount('loan'),o=A?.at?.(loan),rate=A?o?.r||0:num(S.rate),mon=S.k==='wol'?amount('mon'):0;
 const bad=[own,loan,rate,mon].some(Number.isNaN),interest=loan>0&&rate>0?Math.round(loan*rate/100/12*10)/10:0;
 return {bad,own,loan,rate,mon,interest,dep:own+loan,left:mon-interest,A,o,top}
}
const mi=n=>n>0&&n<.5?'1만 미만':'약 '+won(Math.round(n));
const nbw=t=>'<span style="white-space:nowrap">'+t+'</span>',plus=b=>nbw('내 돈 '+won(b.own))+' '+nbw('+ 대출 '+won(b.loan));
function loanTop(b){
 const A=b.A;if(!A||Number.isNaN(b.own))return '';
 if(A.ask)return '<b>연봉을 입력하면 대출까지 계산해 드려요</b><button type="button" class="sub" data-inc="'+A.ask+'">'+(A.ask==='inc'?'연봉 입력하기':'내 조건 입력하기')+'</button>';
 if(A.none)return '<span>마이에서 현금만 쓰기로 해서 대출은 빼고 찾아요.</span>';
 if(!b.top){const y=b.own&&A.fit(b.own+100).find(f=>f.kind==='은행')?.why||'';if(/^보증금/.test(y))return '<b>대출 없이 보증금 '+won(b.own)+'까지</b><span>은행 전세대출은 '+esc(y)+'.</span>'}
 if(!b.top)return b.own?'<span>지금 조건으로 받을 수 있는 대출이 없어요.</span>':'<span>보증금에 쓸 돈을 입력하면 대출까지 계산해 드려요.</span>';
 if(!b.loan)return '<b>보증금 '+won(b.dep)+'까지</b><span>'+(S.k==='wol'?'보증금을 더 넣으면 월세를 낮출 수 있는지 물어보세요. 대출 이자와 비교해 보세요.':'대출을 받으면 최대 '+won(b.own+b.top)+'까지 돼요.')+'</span>';
 // 큰 값 하나와 그 값을 이루는 세 가지. 어떤 대출인지는 이자 아래에 둔다.
 return '<p class="alBig"><span>보증금'+(b.loan===b.top?' 최대':'')+'</span><b>'+won(b.dep)+'</b></p><dl class="alSum"><div><dt>내 돈</dt><dd>'+won(b.own)+'</dd></div><div><dt>대출</dt><dd>'+won(b.loan)+'</dd></div><div><dt>매달 이자</dt><dd>'+mi(b.interest)+'</dd></div></dl><span class="alHow">'+nbw(esc(b.o.base)+' 연 '+b.o.r+'%')+'</span>'
}
// 이자가 싼 기금 대출과 가장 많이 빌리는 대출을 나란히 두고 고르게 한다. 이자가 생활비를 파고들면 알린다.
function loanPick(b){
 const A=b.A;if(!A?.max||!b.top)return '';
 const mon=x=>Math.round(x.loan*x.o.r/1200),row=(t,x)=>'<button type="button" data-loto="'+x.loan+'" aria-pressed="'+(x.loan===b.loan)+'"><b>'+t+'</b><span>'+nbw(esc(x.o.base)+' 연 '+x.o.r+'%')+'</span><strong>'+nbw(won(x.dep)+'까지')+'</strong><span>'+nbw('매달 이자 '+won(mon(x)))+'</span></button>',two=A.soft.loan&&A.max.o.kind==='은행'&&A.soft.loan<A.max.loan;
 return (two?'<div class="loTwo">'+row('이자가 싼 쪽',A.soft)+row('많이 빌리는 쪽',A.max)+'</div>':'')+
  (b.interest>A.room?'<p class="rgTight">이 이자를 내면 생활비가 빠듯해요.'+(A.calm.loan?' <button type="button" data-loto="'+A.calm.loan+'">생활비를 남기면 '+nbw('보증금 '+won(A.calm.dep)+'까지')+'</button>':'')+'</p>':A.net&&b.interest/A.net>.3?'<p class="rgTight">매달 이자가 실수령 월급의 '+Math.round(b.interest/A.net*100)+'%예요.</p>':'')
}
function loanNote(b){
 const A=b.A;if(!A?.max||!b.loan)return '';
 return [b.o.bs==='금리 가정'?'은행 금리는 '+b.o.r+'%로 가정했어요.':b.o.bs?esc(b.o.bs)+'.':'',b.o.kind!=='은행'&&A.fresh?'다닌 지 1년이 안 되면 2,000만까지만 나올 수 있어요.':'',A.birth?'생년월일을 입력하면 청년 버팀목도 확인해요.':'',A.joint?window.X_wedSay?.()||'':'','집과 은행 심사에 따라 달라져요.'].filter(Boolean).join(' ')+'<br>주택도시기금, 주택도시보증공사 기준 · 2026.12.23 확인'
}
const oweNote=b=>b.A?.max?window.X_debtSay?.()||'':'';
window.addEventListener('hc-kids',()=>{if(dlg&&tab==='find')draw(true)});
const ready=()=>{const b=budget();return !b.bad&&b.dep>0&&(S.k!=='wol'||b.mon>0)&&S.sg.length>0};
const condText=()=>{const b=budget();return [won(b.dep)+(S.k==='wol'?' · 월세\u00a0'+won(b.left):''),esc(sgNames(S.sg)),TYPE[S.type][0]+(S.size==='all'?'':' '+SIZE[S.size][0])].join('\u00a0· ')};
// 오피스텔은 자료를 받을 수 있게 되면 저절로 나온다.
let office;fetch('rent/index.json',{cache:'no-cache'}).then(r=>r.json()).then(d=>{office=d.office||0;if(office&&dlg&&tab==='find'&&view.open&&!dlg.contains(document.activeElement?.closest?.('form')))draw(true)}).catch(()=>{});
function findHTML(){
 const b=budget(),wol=S.k==='wol';
 const seg=`<div class="seg" role="group" aria-label="계약 종류">${Object.entries(KIND).map(([k,t])=>`<button type="button" data-set="k:${k}" aria-pressed="${S.k===k}">${t}</button>`).join('')}</div>`;
 // 조건이 다 있으면 한 줄로 접고 집부터 보인다. 고치는 동안에는 저절로 접히지 않는다.
 if(!ready())view.open=1;
 if(!view.open)return seg+`<div class="cond"><span>예산 ${condText()}</span><button type="button" data-open>조건 변경</button></div>${b.loan>0?`<p class="condPay">${plus(b)}${b.interest?' · '+nbw('매달 이자 '+mi(b.interest)):''}</p>`:''}<section class="out" aria-live="polite"></section>`;
 // 꼭 넣을 것(보증금, 지역)을 먼저 둔다. 대출을 셈한 값은 보증금 바로 아래에, 연봉을 아직 안 넣은 사람의 안내는 맨 아래에 둔다.
 const low=wol||!b.A||!!b.A.ask,loan=`<section class="autoLoan" aria-label="예상 대출"${b.A?'':' hidden'}><div data-atop aria-live="polite">${loanTop(b)}</div><label data-abar${b.top?'':' hidden'}><span>대출 금액 조절</span><input type="range" data-lo min="0" max="${b.top||0}" step="100" value="${b.loan||0}"></label><div data-apick>${loanPick(b)}</div><details class="alMore" data-k="alm"${view.alm?' open':''}${b.A?.max?'':' hidden'}><summary>대출 조건과 기준</summary><p class="owe" data-aowe>${oweNote(b)}</p><div data-akid>${b.A?.max?window.X_kidsAsk?.()||"":""}</div><small data-anote>${loanNote(b)}</small></details></section>`;
 return seg+`<form novalidate>
 <label class="f">보증금에 쓸 돈<span class="box"><input data-in="own" inputmode="numeric" autocomplete="off" placeholder="예) 5000" value="${esc(S.own)}"><i>만원</i></span><small data-say="own"></small></label>
 ${wol?`<label class="f">한 달에 낼 수 있는 월세<span class="box"><input data-in="mon" inputmode="numeric" autocomplete="off" placeholder="예) 60" value="${esc(S.mon)}"><i>만원</i></span><small data-say="mon">관리비는 빼고 입력해요.</small></label>`:''}
 ${low?'':loan}
 ${areaPick()}
 ${S.sg.length?`<div class="chips">${S.sg.map(c=>`<button type="button" data-drop="${esc(c)}" aria-pressed="true" aria-label="${esc(sgName(c))} 제외">${esc(sgName(c))} ✕</button>`).join('')}</div>`:''}
 <div class="f">집 종류</div><div class="chips">${Object.entries(TYPE).filter(([k])=>k!=='office'||office||S.type==='office').map(([k,[t]])=>`<button type="button" data-set="type:${k}" aria-pressed="${S.type===k}">${t}</button>`).join('')}</div>
 <div class="f">전용면적</div><div class="chips">${Object.entries(SIZE).map(([k,[t]])=>`<button type="button" data-set="size:${k}" aria-pressed="${S.size===k}">${t}</button>`).join('')}</div>
 ${low?loan:''}
 <details class="g" data-k="loan"${S.loan||view.loan?' open':''}><summary>은행에서 확인한 금액이 있어요<span>선택</span></summary>
 <div class="two"><label class="f">대출 금액<span class="box"><input data-in="loan" inputmode="numeric" autocomplete="off" placeholder="예) 10000" value="${esc(S.loan)}"><i>만원</i></span></label>
 <label class="f">금리<span class="box"><input data-in="rate" inputmode="decimal" autocomplete="off" placeholder="예) 3.5" value="${esc(S.rate)}"><i>%</i></span></label></div>
 <small data-say="loan" style="display:block;margin:4px 0 14px">은행에서 확인한 금액을 입력해요.</small></details>
 </form><section class="out" aria-live="polite"></section><div class="rentGoBar"><button type="button" class="main" data-fold aria-live="polite" disabled>맞는 곳 보기</button></div>`
}
function loanSay(b){
 const box=dlg?.querySelector('.autoLoan');if(!box)return;box.hidden=!b.A;if(!b.A)return;
 box.querySelector('[data-atop]').innerHTML=loanTop(b);box.querySelector('[data-anote]').innerHTML=loanNote(b);box.querySelector('[data-aowe]').innerHTML=oweNote(b);{const e=box.querySelector('[data-apick]'),h=loanPick(b);if(e._h!==h)e.innerHTML=e._h=h}box.querySelector('[data-abar]').hidden=!b.top;box.querySelector('.alMore').hidden=!b.A.max;
 const i=box.querySelector('[data-lo]');if(document.activeElement!==i||+i.max!==b.top){i.max=b.top;i.value=b.loan}i.setAttribute('aria-valuetext',b.loan?'대출 '+won(b.loan):'대출 없이')
}
function says(){
 const b=budget();loanSay(b);
 const put=(k,t)=>{const e=dlg?.querySelector('[data-say="'+k+'"]');if(e)e.textContent=t};
 // 읽지 못한 금액은 적는 법을 알려 주고, 원으로 적은 듯하면 고친 값을 단추로 보인다.
 const fix=(k,how)=>{const n=man(S[k]);if(!inWon(k,n)||n%10000)return put(k,how);const e=dlg?.querySelector('[data-say="'+k+'"]');if(e)e.innerHTML='<button type="button" class="wonFix" data-won="'+k+':'+n/10000+'">'+won(n/10000)+'\u00a0원으로 변경</button>'},HOW='5000이나 1억 5천처럼 입력해 주세요.';
 Number.isNaN(b.own)?fix('own',HOW):put('own',b.own?won(b.own)+(S.fromMine?' · 마이에 입력한 모은 돈':''):'나중에 돌려받는 돈이에요.');
 Number.isNaN(b.mon)?fix('mon','60처럼 만원 단위로 입력해 주세요.'):put('mon',b.mon?won(b.mon)+' · 관리비는 빼고 입력해요.':'관리비는 빼고 입력해요.');
 Number.isNaN(b.loan)?fix('loan',HOW):put('loan',Number.isNaN(b.rate)?'금리는 3.5처럼 입력해 주세요.':b.interest?'한 달 이자 약 '+b.interest.toLocaleString()+'만'+(S.k==='wol'?'을 뺀 월세로 찾아요.':'이 들어요.'):b.loan?'금리를 입력하면 한 달 이자가 나와요.':'은행에서 확인한 금액을 입력해요.')
}
const files=new Map();
function file(name){
 if(!files.has(name))files.set(name,fetch('rent/'+name+'.json',{cache:'no-cache'}).then(async r=>{if(r.status===404)return null;if(!r.ok)throw Error('rent');const d=await r.json();if(!d?.d)throw Error('rent');return d}).catch(e=>{files.delete(name);throw e}));
 return files.get(name)
}
/* 한 면적의 계약 목록을 예산과 비교한다. 갱신 계약은 새로 들어갈 때의 값이 아니라 세지 않는다. */
function match(rows,w,fits){
 const L=rows.filter(r=>!r[w]),ok=L.filter(fits),n=X=>X.reduce((s,r)=>s+(r[w+1]||1),0);
 return ok.length?{last:ok.at(-1),n:n(ok),of:n(L),top:fits(L.at(-1))}:null
}
/* 같은 면적의 다른 새 월세 계약보다 절반 넘게 싼 계약. 방 한 칸만 빌렸거나 섞여 있는 임대주택일 수 있다. 셋보다 적으면 비교하지 않는다.
   보증금과 월세를 함께 견주려고 월세 1만을 보증금 200만으로 셈한다. 이 값은 화면에 보이지 않는다.
   유난히 싸면 함께 보일 다른 계약(가장 최근 것)을, 아니면 0을 준다. */
const rentSum=r=>r[2]+200*r[3];
function oddRent(rows,row){
 const L=rows.filter(r=>!r[4]),V=L.flatMap(r=>Array(r[5]||1).fill(rentSum(r))).sort((a,b)=>a-b),n=V.length,half=n>2?(V[n-1>>1]+V[n>>1])/4:0;
 return rentSum(row)<half?L.filter(r=>rentSum(r)>=half).at(-1):0
}
/* 같은 단지의 다른 전세 계약보다 절반 넘게 낮은 값. 같은 면적은 갱신 계약도 본다. 같은 면적이 없으면 ㎡당 값으로 비교한다. */
function odd(sizes,ar,dep){
 const top=(L,a)=>Math.max(0,...L.map(r=>r[2]/a)),same=sizes.filter(([a])=>a===ar).flatMap(([,L])=>L),hi=top(same,1);
 if(dep<hi*.5)return hi;
 return dep/ar<Math.max(0,...sizes.map(([a,L])=>top(L.filter(r=>!r[3]),a)))*.4?-1:0
}
const gather=(sg,head,wol)=>Promise.all(sg.map(async c=>{const [a,m]=await Promise.all([wol?null:file(head+c),file('m'+head+c)]);return {c,d:m&&(wol?m:a),n:m?.n||{},m}}));
/* 조건에 드는 계약이 있는 단지와 면적. set은 0 예산 내, 1 값이 너무 낮은 곳, 2 입주 자격을 확인할 곳. ok는 예산에 드는 보통 새 계약 모두. */
function collect(have,{lo,hi,dep,left},wol){
 const w=wol?4:3,fits=wol?r=>r[2]<=dep&&r[3]<=left:r=>r[2]<=dep,hits=[],near=[];
 for(const x of have)for(const [ref,sizes] of Object.entries(x.d.d))for(const [ar,rows] of sizes){
  if(ar<lo||ar>=hi&&hi<1e9)continue;
  // 유난히 싼 계약은 예산에 드는 다른 계약이 있으면 그것으로 바꿔 보인다.
  const cheap=r=>wol?oddRent(rows,r):odd(sizes,ar,r[2]),m=match(rows,w,fits),ok=m?rows.filter(r=>!r[w]&&fits(r)&&!cheap(r)):[];if(m&&cheap(m.last))m.last=ok.at(-1)||m.last;
  const row={c:x.c,ref,ar,name:x.n[ref],lease:leaseOf(x.m,ref,x.n[ref]),mix:!!x.m?.qm?.includes(ref)},o=m&&cheap(m.last);
  if(m)hits.push({...row,...m,ok,odd:o,set:row.lease?2:o?1:0});else{const L=rows.filter(r=>!r[w]).at(-1);if(L)near.push({...row,last:L})}
 }
 return {hits,near}
}
/* 지난번 온 뒤 자료에 새로 올라온 계약. 신고한 날은 자료에 없다. 찾던 조건(top의 ask)이 있을 때만, 예산 내 묶음에서만 센다.
   본 계약의 표시는 이 기기(hc-rent-news)에만 둔다. 매매(hc-news)처럼 여섯 시간이 지나 다시 오면 그때 본 것을 기준으로 삼는다.
   최근 60일 계약만 본다. 목록에 다시 들어온 옛 계약을 새 신고로 세지 않으려는 것이다.
   단지 번호는 동, 지번, 이름으로 만들어 이름이나 지번이 고쳐지면 바뀐다. 그래서 표시는 번호 대신 동, 면적, 계약 내용으로 만든다. */
const NEWS={},NEWSKEY='hc-rent-news',markOf=(...x)=>{let h=7;for(const c of x.join())h=(h*31+c.charCodeAt())>>>0;return h.toString(36)};
// 표시 앞에 계약일을 붙인다. 기준을 바꿀 때 전에 본 표시도 60일 동안은 남겨, 자료가 잠깐 빠졌다 돌아온 계약을 새것으로 세지 않는다.
const keepSeen=(a,b,since)=>{const o={};for(const x of [a,b])for(const [id,n] of Object.entries(x||{}))if(id.slice(0,8)>=since)o[id]=Math.max(o[id]||0,n);return o};
function freshOf(hits,wol,since,base){
 const w=wol?4:3,cur={},left={...base},L=new Map();
 for(const h of hits)if(!h.set)for(const r of h.ok){
  if(r[0]<since)continue;
  const id=r[0]+markOf(h.c,h.name?.[0],h.ar,...r.slice(0,w)),c=r[w+1]||1,n=base?c-(left[id]||0):0;cur[id]=(cur[id]||0)+c;left[id]=Math.max(0,(left[id]||0)-c);
  if(n>0){const k=h.c+h.ref,x=L.get(k);if(!x)L.set(k,{h:{...h,last:r},n});else{x.n+=n;if(r[0]>x.h.last[0])x.h={...h,last:r}}}
 }
 return {cur,L:[...L.values()].sort((p,q)=>q.h.last[0].localeCompare(p.h.last[0]))}
}
async function lookNews(k,ask,key){
 const wol=k==='wol',got=await gather(ask.sg,TYPE[ask.type][1],wol);if(got.some(x=>!x.d))return;
 const t=new Date(Date.now()-60*864e5),two=n=>String(n).padStart(2,'0'),since=[two(t.getFullYear()%100),two(t.getMonth()+1),two(t.getDate())].join('.');
 let all={};try{all=JSON.parse(localStorage.getItem(NEWSKEY)||'{}')||{}}catch{}
 const was=all[k]?.v===3&&all[k].key===key?all[k]:null,now=Date.now(),old=!!was&&now-was.at>216e5,base=was?old?keepSeen(was.base,was.cur,since):was.base:null,{hits}=collect(got,ask,wol),{cur,L}=freshOf(hits,wol,since,base);
 if(Object.keys(cur).length>4000)return;
 try{localStorage.setItem(NEWSKEY,JSON.stringify({...all,[k]:{v:3,key,at:was&&!old?was.at:now,base,cur:was&&!old?was.cur:cur}}))}catch{return}
 if(L.length&&NEWS[k]?.key===key){NEWS[k].L=L.map(x=>({...x,h:{...x.h,k,type:ask.type}}));document.dispatchEvent(new Event('hc-rent-news'))}
}
window.X_rentNews=k=>{
 const t=stored().top?.[k],ask=t?.ask;if(!ask||!TYPE[ask.type]||!Array.isArray(ask.sg))return '';
 const key=JSON.stringify(ask),L=NEWS[k]?.key===key?NEWS[k].L:null;
 if(!L){NEWS[k]={key,L:[]};lookNews(k,ask,key).catch(()=>{});return ''}
 return L.length?'<button type="button" class="peerPick" data-hd="rentnews" aria-haspopup="dialog"><span>지난번 뒤 새로 올라온 '+KIND[k]+' 계약 '+L.reduce((s,x)=>s+x.n,0).toLocaleString()+'건<small>'+esc(title(L[0].h.name))+' '+nbw(price(L[0].h.last,k==='wol').replace(/^전세 |^보증금 /,'').replace(' · 월세\u00a0','/'))+(L.length>1?' 외 '+(L.length-1).toLocaleString()+'곳':'')+'</small></span><i>보기</i></button>':''
};
// 서른 곳까지 먼저 보이고 나머지는 단추로 펼친다.
window.X_rentNewsList=k=>{
 const L=(NEWS[k]?.L||[]).map(({h,n},i)=>'<button type="button" class="newsRow" data-hdshut data-rentone="news:'+k+':'+i+'"><span>'+esc(title(h.name))+'<small>'+['전용 '+sqm(h.ar),price(h.last,k==='wol'),day4(h.last[0])+' 계약',...(n>1?['새 계약 '+(n-1)+'건 더']:[])].map(nbw).join(' · ')+'</small></span><i>보기</i></button>'),rest=L.splice(30);
 return '<p class="nt" style="margin:0 0 10px">예산 내로 계약된 곳이에요. '+nbw('계약한 날보다')+' '+nbw('늦게 올라올 수 있어요.')+'</p>'+L.join('')+(rest.length?'<button type="button" class="rankMore" data-newsmore>'+rest.length.toLocaleString()+'곳 더 보기</button><div hidden>'+rest.join('')+'</div>':'')+'<p class="favSrc">국토교통부 신고 계약</p>'
};
document.addEventListener('click',e=>{const b=e.target.closest?.('[data-newsmore]');if(!b)return;const more=b.nextElementSibling;more.hidden=false;b.remove();more.firstElementChild?.focus({preventScroll:true})});
async function search(){
 const out=dlg?.querySelector('.out');if(!out)return;
 if(S.top?.[S.k]){delete S.top[S.k];save()}
 const id=++seq,b=budget(),wol=S.k==='wol',w=wol?4:3,[tn,head]=TYPE[S.type],[sn,lo,hi]=SIZE[S.size];
 const go=dlg.querySelector('[data-fold]');const tell=t=>{if(go){go.disabled=true;go.textContent=t}};
 const say=(t,p='')=>{tell(t);out.innerHTML='<div class="say"><b>'+t+'</b>'+(p?'<p>'+p+'</p>':'')+'</div>'};
 // 입력 화면에서 모자란 것은 단추 하나로만 알린다.
 const need=(t,...x)=>{if(go){out.innerHTML='';tell(t)}else say(t,...x)};
 if(b.bad){need('금액을 다시 확인해 주세요');return}
 if(!b.dep||wol&&!b.mon){need(!wol?'보증금을 입력해 주세요':b.dep?'월세를 입력해 주세요':'보증금과 월세를 입력해 주세요','예산 내에서 실제 계약된 곳을 찾아 드려요.');return}
 if(wol&&b.left<=0){say('대출 이자가 한 달 예산을 넘어요','대출 금액이나 월세 한도를 바꿔 주세요.');return}
 if(!S.sg.length){need('지역을 골라 주세요','시군구를 세 곳까지 고를 수 있어요.');return}
 if(go)need('찾고 있어요');else if(!view.keep)say('신고된 계약을 찾고 있어요');
 let got;
 try{got=await gather(S.sg,head,wol)}
 catch{if(id===seq){say('자료를 불러오지 못했어요','인터넷 연결을 확인해 주세요.');out.insertAdjacentHTML('beforeend','<button type="button" class="sub" data-again>다시 찾기</button>')}return}
 if(id!==seq||!dlg)return;
 const have=got.filter(x=>x.d);
 if(!have.length){say(tn+' '+KIND[S.k]+' 자료를 준비하고 있어요',S.type==='office'?'아파트나 빌라는 지금 찾을 수 있어요.':'다른 지역이나 집 종류로 먼저 찾아 보세요.');return}
 const ask={type:S.type,sg:S.sg,lo,hi,dep:b.dep,...(wol?{left:b.left}:{})},{hits,near}=collect(have,ask,wol);
 // 매매와 비교할 자료를 잠시 기다린다. 늦으면 먼저 보여 주고 오는 대로 붙인다.
 const late=hits.length?saleLoad(S.sg):null;
 if(late)await Promise.race([late,new Promise(r=>setTimeout(r,5000))]);
 if(id!==seq||!dlg)return;
 for(const h of hits){const r=wol?0:saleOf(h).r;h.risk=!wol&&(r>.9||r<.3);h.known=r>0}
 // 입주 자격이 있어야 할 수 있는 곳은 값이 싸서 앞에 나오므로 맨 뒤 묶음으로, 유난히 싸게 계약된 곳은 그 앞 묶음으로, 보증금이 위험할 수 있는 곳은 그 앞으로 보낸다. 가장 최근 새 계약이 예산 안인 곳을 앞에 두고, 그 안에서는 최근 계약부터 보인다. 비싼 집을 앞세우지 않는다.
 // 고른 순서가 있으면 그 순서로 놓되, 보증금을 더 확인할 곳은 어느 순서에서나 뒤에 둔다. 처음에는 매매가와 비교해 본 곳을 앞에 둔다.
 const by={low:(p,q)=>p.last[w-1]-q.last[w-1]||p.last[2]-q.last[2],big:(p,q)=>q.ar-p.ar,age:(p,q)=>(+q.name?.[2]||0)-(+p.name?.[2]||0),last:()=>0}[S.sort]||((p,q)=>!!q.known-!!p.known);
 hits.sort((p,q)=>p.set-q.set||!!p.risk-!!q.risk||by(p,q)||q.top-p.top||q.last[0].localeCompare(p.last[0])||p.last[2]-q.last[2]);
 const one=new Map();for(const h of hits){const k=h.c+h.ref;if(!one.has(k))one.set(k,h)}
 const L=[...one.values()],lim=won(b.dep)+(wol?' · 월세 '+won(b.left):''),upd=have.map(x=>x.d.upd).sort()[0],from=have[0].d.from,miss=got.length-have.length;
 const src='<p class="note">국토교통부에 신고된 '+KIND[S.k]+' 새 계약이에요. 자료 기간 '+esc(from)+'~'+esc(upd)+'. '+LATE30+(miss?' '+miss+'곳은 자료를 준비하고 있어요.':'')+(wol?' 월세에 관리비는 빠져 있어요.':'')+'</p>';
 if(!L.length){
  if(!have.some(x=>Object.keys(x.d.d).length)){say('신고된 '+tn+' '+KIND[S.k]+' 계약이 없어요','다른 지역이나 집 종류로 찾아 보세요.');out.insertAdjacentHTML('beforeend',src);return}
  near.sort((p,q)=>wol?Math.max(0,p.last[3]-b.left)*200+Math.max(0,p.last[2]-b.dep)-Math.max(0,q.last[3]-b.left)*200-Math.max(0,q.last[2]-b.dep):p.last[2]-q.last[2]);
  const n=near[0];
  say('예산 내에서 계약된 곳이 없어요',lim+' 기준이에요.'+(n?' 가장 가까운 계약은 '+esc(n.name?.[1]||'이름 확인 안 됨')+' 전용 '+sqm(n.ar)+', '+price(n.last,wol)+'이에요.':''));
  out.insertAdjacentHTML('beforeend',src);return
 }
 view.list=L;view.wol=wol;view.shown=view.keep?view.shown:8;view.keep=0;
 const open=L.filter(h=>!h.set),cheapN=L.filter(h=>h.set===1).length,lease=L.length-open.length-cheapN,risk=open.filter(h=>h.risk).length,cnt=n=>n.toLocaleString()+'곳';
 S.top={...S.top,[S.k]:{t:condText(),n:open.length,upd,q:1,ask,L:open.filter(h=>!h.risk).slice(0,3).map(h=>{return {name:h.name,c:h.c,ar:h.ar,last:h.last,ref:h.ref,type:S.type}})}};save();
 if(go){out.innerHTML='';go.textContent=(open.length?'계약된 단지 '+cnt(open.length):cheapN?'값을 확인할 '+cnt(cheapN):'입주 자격을 확인할 '+cnt(lease))+' 보기';go.disabled=false;return}
 const jump=(n,at,t)=>n&&at?'<button type="button" class="toLease" data-tolease="'+at+'">이 밖에 '+t+' '+cnt(n)+' ›</button>':'';
 if(!open.length&&cheapN)say('값이 너무 낮아 확인할 단지 '+cnt(cheapN),'예산에 드는 다른 계약은 없었어요.');
 else if(!open.length)say('입주 자격을 확인해야 하는 단지 '+cnt(lease),'예산 내로 계약됐지만 누구나 들어갈 수 있는 곳은 아닐 수 있어요.');
 else say('이 예산으로 계약된 곳 '+open.length.toLocaleString(),(risk?risk===open.length?'모두 보증금을 더 확인해야 하는 곳이에요.':cnt(risk)+'은 보증금을 더 확인해야 해서 '+(L.length>open.length?'':'맨 ')+'뒤에 있어요.':''));
 out.querySelector('.say').insertAdjacentHTML('beforeend',jump(cheapN,open.length,'값이 너무 낮아 확인할')+jump(lease,open.length+cheapN,'입주 자격을 확인할'));
 if(L.length>1)out.querySelector('.say').insertAdjacentHTML('beforeend','<label class="sortBy"><select data-sort aria-label="늘어놓는 순서">'+[['','기본 순'],['low',wol?'월세 낮은 순':'보증금 낮은 순'],['big','넓은 순'],['age','새 집 순'],['last','최근 계약 순']].filter(([k])=>!wol||k!=='last').map(([k,t])=>'<option value="'+k+'"'+((S.sort||'')===k?' selected':'')+'>'+t+'</option>').join('')+'</select></label>');
 // 목록이 먼저 보이게, 덧붙는 말과 뒤쪽으로 가는 단추는 목록 아래에 둔다. 조심할 집의 붉은 글은 그 집 줄에 그대로 있다.
 const tail=document.createElement('div');tail.className='sayTail';if(open.length)tail.append(...out.querySelectorAll('.say>p,.say>.toLease'));
 out.insertAdjacentHTML('beforeend','<div class="hits"></div>'+src);
 if(tail.firstChild)out.querySelector('.hits').after(tail);
 more(0);late.then(()=>{if(id===seq&&dlg)sales(0)})
}
// 목록에서는 몇 월 계약인지까지만 적는다. 날짜와 자세한 면적은 누르면 나온다.
const monthOf=d=>{const [y,m]=String(d).split('.');return (+y===new Date().getFullYear()%100?'':'20'+y+'년 ')+(+m)+'월'};
const heartI=i=>{const h=view.list[i],on=isFav(favId(S.k,S.type,h.c,h.ref));return '<button type="button" class="heartI" data-like="'+i+'" aria-pressed="'+on+'" aria-label="'+esc(title(h.name))+' 찜">'+(on?'♥':'♡')+'</button>'};
// 빌려주기만 하는 단지(auto/lease.py). 'p' 공공임대, 'r' 임대, 'g' 매매 신고가 없어 그럴 수 있는 곳, '' 그 밖. m은 rent/m시군구.json.
const leaseOf=(m,ref,n)=>m?.qp?.includes(ref)?'p':m?.qr?.includes(ref)?'r':m?.q?.includes(ref)||/임대|행복주택/.test(title(n))?'g':'';
const leaseSay=k=>k==='g'?'<span class="needCheck">입주 자격이 필요할 수 있어요</span>':(k==='p'?'공공임대':'임대 전용')+' 단지 · <span class="needCheck">입주 자격 확인 필요</span>';
const title=n=>{const [dong,name]=n||[];return /^\(?\d[\d-]*\)?$/.test(name||'')?dong+' '+name.replace(/[()]/g,''):name||'이름 확인 안 됨'};
const where=(h,py,brief)=>[[sgName(h.c).split(' ').slice(1).join(' '),h.name?.[0]].filter(Boolean).join(' '),'전용 '+(py&&window.X_pyN?window.X_pyN(h.ar)+'평':sqm(h.ar)),!brief&&h.name?.[2]&&h.name[2]+'년\u00a0지음'].filter(Boolean).join(' · ');
const price=(r,wol)=>wol?'보증금 '+won(r[2])+' · 월세\u00a0'+won(r[3]):'전세 '+won(r[2]);
const size=n=>+n.toFixed(2),sqm=n=>size(n)+'\u2060㎡',floor=n=>!n?'층 확인 안 됨':n<0?'지하 '+-n+'층':n+'층';
// 공공임대 세대가 섞인 단지면 그 사실을 적는다. 그 계약이 공공임대인지는 자료에 없다.
const oddSay=(o,mix)=>Array.isArray(o)?'<p class="bad">유난히 싼 계약이에요. '+nbw('다른 계약은')+' '+price(o,true)+'이에요.</p>':o?'<p class="bad">'+(o>0?'같은 면적의 다른 계약('+won(o)+')':'같은 단지의 다른 계약')+'과 값이 많이 달라요. '+(mix?'공공임대 세대도 있는 단지예요. '+nbw('입주 자격을 확인해 주세요.'):nbw('이유를 확인해 주세요.'))+'</p>':'';
// 유난히 싼 묶음의 줄. 제목이 까닭을 말하므로 견줄 계약만 적는다.
const cheapSay=h=>'<p>'+[Array.isArray(h.odd)?nbw('다른 계약은')+' '+price(h.odd,true):h.odd>0?nbw('다른 계약은 '+won(h.odd)):'다른 면적의 계약보다 많이 낮아요',h.mix&&nbw('공공임대 세대도 있는 단지')].filter(Boolean).join('\u00a0· ')+'</p>';
function more(from){
 const box=dlg?.querySelector('.hits');if(!box)return;
 const wol=view.wol,part=view.list.slice(from,view.shown);
 box.querySelector('[data-more]')?.remove();
 box.insertAdjacentHTML('beforeend',part.map((h,i)=>{
  const at=from+i,cut=at&&h.set!==view.list[at-1].set?'<h3 class="leaseHead" data-head="'+at+'" tabindex="-1">'+(h.lease?'입주 자격 확인이 필요한 ':'값이 너무 낮아 확인이 필요한 ')+view.list.filter(x=>x.set===h.set).length.toLocaleString()+'곳'+(!h.lease&&wol&&window.X_more?.('값을 견준 방법','보증금과 월세를 함께 견주려고 월세 1만원을 보증금 200만원으로 셈했어요.')||'')+'</h3>':'';
  return cut+`<article class="hit row${wol?' wol':''}" data-hit="${from+i}"><h4><button type="button" class="open" data-one="${from+i}">${esc(title(h.name))}<i aria-hidden="true">\u00a0›</i></button></h4><small>${esc(where(h,1,1))}</small>
  <p class="pr"><strong>${price(h.last,wol)}</strong> <span>${[monthOf(h.last[0])+' 계약',floor(h.last[1])].map(nbw).join(' · ')}</span></p>${h.set||h.n===h.of?'':'<p class="of">계약 '+h.of+'건 중 '+h.n+'건 예산 내</p>'}${h.lease?'<p>'+leaseSay(h.lease)+'</p>':''}${h.top||h.set?'':'<p>가장 최근 계약은 예산보다 높았어요.</p>'}${h.set===1?cheapSay(h):''}<p class="sale"></p>${heartI(from+i)}</article>`}).join('')+(view.list.length>view.shown?'<button type="button" class="sub" data-more>더 보기</button>':''));
 sales(from)
}
/* 같은 단지, 같은 면적의 최근 매매를 붙인다. 전세금이 집값에 가까우면 알린다. */
const saleBy=new Map(),saleGot=new Set(),fileOf=c=>regions().find(([,v])=>Object.hasOwn(v.sg,c))?.[1].f;
async function saleLoad(codes,type=S.type){
 const e=E();if(!e||type==='office')return;
 if(type==='villa')e.needVilla?.();
 await Promise.all([...new Set(codes.map(fileOf))].filter(f=>f!=null).map(async f=>{
  if(!await e.readRegion(f).catch(()=>false)||!Array.isArray(e.NATL[f]))return;
  if(saleGot.has(type+f))return;
  for(const a of e.NATL[f])if(a.identity)saleBy.set(String(a.identity).slice(0,16),[a,f]);
  saleGot.add(type+f)
 }))
}
function saleOf(h){
 const x=saleBy.get(h.ref),got=saleGot.has((h.type||S.type)+fileOf(h.c));if(!x)return {got};
 const [a,f]=x,near=t=>Math.abs(t-h.ar)<.02,T=near(a.ar)?a.tr:(a.sz||[]).find(z=>near(z[0]))?.[4],s=(T||[]).filter(t=>+t[2]>0).at(-1);
 return {got,a,f,s,r:s?h.last[2]/s[2]:undefined}
}
/* 빌라 전세의 보증 한도. 연립과 다세대의 집값은 공시가격의 140%이고 보증은 그 90%까지라 126%다. 면적이 맞는 공시가격이 여럿이면 낮은 값을 쓴다.
   아파트는 KB시세, 오피스텔은 기준시가가 먼저라 이 셈을 쓰지 않는다. 단지나 면적이 맞지 않으면 null. */
async function guardOf(h,areas){
 if(h.k!=='jeon'||h.type!=='villa'||!window.X_factJSON)return null;
 const {a}=saleOf(h),I=await window.X_factJSON('index');
 const rows=a&&(await window.X_loadFacts(a))?.prices||await pubByName(h,areas);
 return rows?.length&&I?.prices?.asOf?{rows,on:day4(String(I.prices.asOf).replace(/-/g,'.')),metro:/^(11|28|41)/.test(h.c)}:null
}
// 매매 자료가 없어 지번을 모르는 빌라는 같은 동에서 이름이 같은 곳이 하나뿐이고, 지은 해와 신고된 면적이 모두 맞을 때만 잇는다.
async function pubByName(h,areas){
 const [dong,n,yr]=h.name||[],same=window.X_factName,last=String(dong||'').split(' ').at(-1);if(!n||!last||!yr||!areas.length)return null;
 const [homes,prices]=await Promise.all([window.X_factJSON('homes/'+h.c),window.X_factJSON('prices/'+h.c)]);
 const hit=Object.values(homes||{}).filter(([t])=>t.split(' ').at(-1)===last).flatMap(([,L])=>L).filter(x=>x[2]!==1&&same(x[1])===same(n));
 if(hit.length!==1||!(Math.abs(Number(String(hit[0][5]||'').slice(0,4))-yr)<=1))return null;
 const rows=prices?.[hit[0][7]];return rows&&areas.every(ar=>rows.some(x=>Math.abs(x[0]-ar)<.02))?rows:null
}
function guardSay(g,h){
 const near=(g?.rows||[]).filter(x=>Math.abs(x[0]-h.ar)<.02&&x[2]>0);
 if(!near.length)return '<p class="saleLine">공시가격을 확인하지 못해 보증보험 한도를 계산하지 않았어요. <a href="https://www.realtyprice.kr" target="_blank" rel="noopener">공시가격 찾아보기</a></p>';
 const pub=Math.min(...near.map(x=>x[2])),top=g.metro?70000:50000,max=Math.min(Math.floor(pub*126/100),top),over=h.last[2]-max;
 return '<div class="guard'+(over>0?' bad':'')+'"><b>'+(window.X_tail?.(over>0?'보증보험에 못 들 수 있어요':'빚이 없으면 보증보험 기준 안이에요','guard')||'보증보험')+'</b><p>보증금 '+won(max)+'까지 돼요.'+(over>0?' 신고된 보증금이 '+won(over)+' 더 많아요.':'')+'</p><small>'+(max===top?(g.metro?'수도권':'수도권 밖')+' 보증금 한도예요. ':'공시가격 '+won(pub)+'의 126%예요('+g.on+' 기준). ')+'앞선 빚이 있으면 그만큼 줄고, 감정평가를 받으면 달라질 수 있어요.</small></div>'
}
// part: 보증 한도를 따로 보일 때는 매매가로 짐작한 보증 말을 되풀이하지 않는다.
function saleSay(h,part,brief){
 const {got,s,r}=saleOf(h);
 // 유난히 싼 계약으로 낸 비율은 안전한 집처럼 보이게 해서 적지 않는다.
 if(h.odd&&s&&r<=.9)return ['최근 매매 '+won(s[2])+' ('+(brief===1?monthOf(s[0]):day4(s[0]))+')',false];
 if(brief&&s&&!(r>.9||r<.3&&!h.odd))return ['매매가의 '+Math.floor(r*100)+'% ('+(brief===2?day4(s[0]):monthOf(s[0]))+'\u00a0'+won(s[2]).replace(/ /g,'\u00a0')+')',false];
 return [s?'최근 매매 '+won(s[2])+' ('+day4(s[0])+')'+(r>.9?'. 전세금이 매매가의 '+Math.floor(r*100)+'%라 '+(part?'돌려받기 어려울 수 있어요.':'돌려받기 어렵거나 보증보험이 안 될 수 있어요.'):'\u2060의\u00a0'+Math.floor(r*100)+'%'+(r<.3&&!h.odd?'. 매매가보다 많이 낮아요. 이유를 확인해 주세요.':''))
  :got?'최근 매매가 없어 전세가율은 확인하지 못했어요.':(h.type||S.type)==='office'?'오피스텔 전세가율은 아직 계산하지 않아요.':'',r>.9||r<.3&&!h.odd]
}
function sales(from){
 const L=view.list||[],wol=view.wol;
 for(let i=from;i<Math.min(view.shown,L.length);i++){
  const h=L[i],p=dlg.querySelector('[data-hit="'+i+'"] .sale');if(!p)continue;
  const [t,bad]=wol||h.lease&&!saleOf(h).s?['']:saleSay(h,0,1);p.textContent=h.set===1&&!bad?'':t;p.classList.toggle('bad',!!bad)
 }
}

/* 찜. 전세와 월세는 따로 담고, 찜할 때 보던 계약과 매매를 함께 적는다. 지운 것은 표시만 남겨 다른 기기에서 되살아나지 않게 한다. */
const favId=(k,type,c,ref)=>[k,type,c,ref].join('-'),favs=()=>S.favs.filter(f=>!f.x).sort((a,b)=>b.at-a.at),isFav=id=>S.favs.some(f=>f.id===id&&!f.x);
const heart=(id,attr)=>{const on=isFav(id);return `<button type="button" ${attr} aria-pressed="${on}">${on?'♥ 찜했어요':'♡ 찜하기'}</button>`};
function setFav(f,on){const i=S.favs.findIndex(x=>x.id===f.id),v=on?{...f,x:undefined,at:Date.now(),u:window.X_rentStore?.me||undefined}:{id:f.id,x:1,at:Date.now(),u:window.X_rentStore?.me||f.u};
 const n=JSON.parse(JSON.stringify(v));if(i<0)S.favs.push(n);else S.favs[i]=n;save();soon()}
const favOf=h=>{const {s}=saleOf(h);return {id:favId(h.k,h.type,h.c,h.ref),k:h.k,type:h.type,c:h.c,ref:h.ref,ar:h.ar,name:h.name||[],last:h.last.slice(0,h.k==='wol'?4:3),...(s?{s:[s[2],s[0]]}:{})}};
const peerFavs=()=>{const p=window.X_rentStore?.peer?.();return p?Object.entries(p.items).filter(([k,r])=>k.startsWith(FK)&&r&&!r.x&&Array.isArray(r.last)).map(([k,r])=>({...r,id:k.slice(FK.length),who:p.n})):[]};
const ratio=f=>f.k==='jeon'&&f.s?Math.floor(f.last[2]/f.s[0]*100):0;
const homeOf=f=>S.homes.find(h=>h.fid===f.id);
const seen=f=>{const h=homeOf(f),n=h?ITEMS.filter(i=>h.ck[i.k]).length:0,x=h?fixes(h).length:0;return n?n+' / '+ITEMS.length+(x?', 고칠 곳 '+x+'곳':''):''};
/* 비교 표 위의 결론. 신고된 계약끼리 차이만 말하고, 전세와 월세를 한 값으로 바꾸지 않는다. */
function cmpSay(a,b){
 const same=a.k===b.k,wol=a.k==='wol',B=budget(),fits=f=>f.last[2]<=B.dep&&(f.k!=='wol'||f.last[3]<=B.left);
 const nm=f=>esc(title(f.name)+(same?title(a.name)===title(b.name)?' '+(f.name?.[0]||''):'':' '+KIND[f.k]));
 const less=(f,o,i)=>o.last[i]-f.last[i],good=(f,o)=>[
  same&&wol&&less(f,o,3)>0&&['m','월세가 '+won(less(f,o,3))+' 낮아요'],
  !same&&f.k==='jeon'&&['n','월세가 없어요'],
  less(f,o,2)>0&&['d','보증금이 '+won(less(f,o,2))+' 낮아요'],
  f.ar-o.ar>=1&&['a',Math.round(f.ar-o.ar)+'\u2060㎡\u00a0넓어요'],
  +f.name?.[2]>+o.name?.[2]&&['y',f.name[2]-o.name[2]+'년\u00a0늦게\u00a0지었어요']].filter(Boolean);
 const L=[[a,good(a,b)],[b,good(b,a)]],only=same&&S.k===a.k&&!B.bad&&B.dep>0&&(!wol||B.mon>0)&&fits(a)!==fits(b)?fits(a)?a:b:null;
 const top=only?null:['m','d','a','y'].map(k=>L.map(([f,g])=>[f,g.find(x=>x[0]===k)]).find(x=>x[1])).find(Boolean);
 const head=only?nm(only)+'만 예산에 맞아요':top?nm(top[0])+(/^[md]$/.test(top[1][0])?'의 ':' 쪽이 ')+top[1][1]:'금액과 면적이 비슷해요';
 return '<div class="say"><b>'+head+'</b>'+L.map(([f,g])=>{const t=g.filter(x=>x!==top?.[1]).map(x=>x[1]);return t.length?'<p>'+nm(f)+': '+t.join(', ')+'</p>':''}).join('')+'</div>'
  +[a,b].filter(f=>ratio(f)>90).map(f=>'<p class="saleLine bad">'+nm(f)+': 전세금이 매매가의 '+ratio(f)+'%라 돌려받기 어렵거나 보증보험이 안 될 수 있어요.</p>').join('')
}
// 세대수와 역은 매매 자료에 있어, 아직 받지 않았으면 받은 뒤 그 칸만 채운다.
const factOf=(f,k)=>{const {a,got}=saleOf(f);return a?(k==='hh'?a.hh?a.hh.toLocaleString()+'세대':'':window.X_stnText?.(a)||'')||'확인 못 함':got||f.type==='office'?'확인 못 함':'불러오는 중'};
function cmpFacts(L){
 saleLoad(L.map(f=>f.c),L[0].type).then(()=>L[1].type===L[0].type?0:saleLoad([L[1].c],L[1].type)).catch(()=>{}).then(()=>{
  for(const e of dlg?.querySelectorAll('[data-fact]')||[]){const [k,...id]=e.dataset.fact.split(':'),f=L.find(x=>x.id===id.join(':'));if(f){const t=factOf(f,k);e.textContent=t==='불러오는 중'?'확인 못 함':t}}
 })
}
// 찜한 곳이 빌려주기만 하는 단지인지는 저장하지 않고 볼 때마다 자료에서 찾아 적는다.
function favLease(L){
 for(const f of L.filter(f=>f.type==='apt'))file('m'+f.c).catch(()=>null).then(m=>{
  const k=leaseOf(m,f.ref,f.name);if(k)for(const e of dlg?.querySelectorAll('[data-lease]')||[])if(e.dataset.lease===f.id){e.innerHTML=leaseSay(k);e.closest('p').hidden=false}
 })
}
function favHTML(){
 const mine=favs(),P=peerFavs(),all=[...mine,...P.filter(f=>!mine.some(m=>m.id===f.id))];
 if(!all.length)return '<div class="say"><b>아직 찜한 집이 없어요</b><p>집을 찜하면 여기서 비교할 수 있어요.</p></div><button type="button" class="main" data-rtab="find">집 찾기</button>';
 setTimeout(favLease,0,all);
 if(view.cmp&&all.length>1){
  const a=all.find(f=>f.id===view.a)||all[0],b=all.find(f=>f.id===view.b&&f!==a)||all.find(f=>f!==a&&f.k===a.k)||all.find(f=>f!==a);view.a=a.id;view.b=b.id;
  const row=(t,g)=>'<tr><th scope="row">'+t+'</th>'+[a,b].map(f=>'<td>'+g(f)+'</td>').join('')+'</tr>',none='<small>확인 못 함</small>';
  const pick=(f,w,no)=>`<td><span class="box"><select data-vs="${w}" aria-label="비교할 집">${all.filter(x=>x.id!==no.id).map(x=>`<option value="${esc(x.id)}"${x===f?' selected':''}>${esc(title(x.name))} ${KIND[x.k]}</option>`).join('')}</select></span></td>`;
  const wol=[a,b].some(f=>f.k==='wol'),jeon=[a,b].some(f=>f.k==='jeon'),fact=k=>f=>`<span data-fact="${k}:${esc(f.id)}">${esc(factOf(f,k))}</span>`,facts=[a,b].some(f=>f.type!=='office');
  if(facts)cmpFacts([a,b]);
  return cmpSay(a,b)+[a,b].map(f=>'<p class="saleLine" hidden>'+nbw(esc(title(f.name)))+': <span data-lease="'+esc(f.id)+'"></span></p>').join('')+`<table class="cmp"><tbody><tr><th></th>${pick(a,'a',b)}${pick(b,'b',a)}</tr>`+row('보증금',f=>wonCell(f.last[2]))+(wol?row('월세',f=>f.k==='wol'?wonCell(f.last[3]):'없음')+row('2년 월세',f=>f.k==='wol'?wonCell(f.last[3]*24):'없음'):'')+row('계약일',f=>day4(f.last[0]))+row('지역',f=>esc(sgName(f.c).split(' ').slice(1).join(' ')+' '+(f.name?.[0]||'')))+row('전용<wbr>면적',f=>sqm(f.ar))+row('지은 해',f=>f.name?.[2]?f.name[2]+'년':none)
   +(jeon?row('전세<wbr>가율',f=>f.k==='jeon'?ratio(f)?'<span class="'+(ratio(f)>90?'bad':'')+'">'+ratio(f)+'%</span>':none:'해당 없음'):'')+(facts?row('세대수',fact('hh'))+row('가까운<wbr> 역',fact('stn')):'')+row('방문<wbr> 체크',f=>(seen(f)?'<small>'+seen(f)+'</small>':'')+`<button type="button" class="go" data-visit="${esc(f.id)}" aria-label="${esc(title(f.name))} 방문 체크하기">${seen(f)?'이어서 하기':'체크하기'}</button>`)+`</tbody></table><p class="note">국토교통부에 신고된, 이미 끝난 계약이에요.${jeon?' 전세가율은 최근 매매와 비교한 '+(window.X_tail?.('값이에요.','jr')||'값이에요.'):''}${wol?' 2년 월세는 월세에 24를 곱한 값이고, 관리비는 빠져 있어요.':''}</p><button type="button" class="sub" data-cmp="">찜한 집 보기</button>`
 }
 return `<div class="hits">${all.map(f=>{const r=ratio(f),both=!f.who&&P.find(x=>x.id===f.id);return `<article class="hit"><h4>${esc(title(f.name))}</h4><small>${esc(where(f))}</small><strong>${price(f.last,f.k==='wol')}에 계약됨</strong><p>${day4(f.last[0])}${r?' · 전세금이 매매가의 '+r+'%':''}${seen(f)?' · 방문 체크 '+seen(f):''}</p><p data-lease="${esc(f.id)}" hidden></p>${f.who||both?'<p>'+esc((f.who||both.who))+(both?'님도 찜했어요':'님이 찜했어요')+'</p>':''}${r>90?'<p class="bad">돌려받기 어렵거나 보증보험이 안 될 수 있어요.</p>':''}<div class="acts">${heart(f.id,'data-unlike="'+esc(f.id)+'"')}<button type="button" data-visit="${esc(f.id)}">방문 체크하기</button><button type="button" data-one="${esc(f.id)}">자세히 보기</button></div></article>`}).join('')}</div>${all.length>1?'<button type="button" class="main" data-cmp="1">비교하기</button>':'<button type="button" class="main" data-rtab="find">맞는 곳 더 찾기</button>'}<p class="note" data-kept>${kept()}</p>`
}
const anyFav=id=>favs().find(f=>f.id===id)||peerFavs().find(f=>f.id===id);
/* 찜한 집을 방문 체크로 잇는다. 이미 체크하던 집이면 그 집을 열고, 빈 칸이 있으면 그 칸에 이름을 넣는다. */
function visit(f){
 let h=homeOf(f);
 // 이름 없이 체크하던 집에서 찜한 집을 누르면 그 체크를 그대로 옮긴다.
 if(!h){const now=dlg&&tab==='look'?cur():null;h=now&&!now.n&&!now.fid?now:S.homes.find(x=>!x.n&&!x.memo&&!Object.keys(x.ck).length)||newHome('');h.n=title(f.name).slice(0,30);h.fid=f.id;touch(h)}
 S.at=h.id;view.ph='';view.g=null;save();tab='look';if(dlg)draw()
}

const incGo=k=>{dlg?.close();const x=document.createElement('button');x.hidden=true;if(k==='inc')x.dataset.myed='s0';else x.dataset.startHome='';document.body.append(x);x.click();x.remove()};
// 이 집을 빌릴 때의 돈. 찾기 화면과 같은 대출 계산에 이 집의 보증금과 지역을 넣는다. 부족한 만큼만 빌리는 것으로 본다.
function oneMoney(h,to={}){
 const toOwn=to.own||'data-own',toInc=to.inc||(a=>'data-inc="'+a+'"');
 const own=amount('own'),dep=h.last[2],mon=h.k==='wol'?h.last[3]||0:0,box=t=>'<div class="oneMoney">'+t+'</div>';
 if(S.own===''||Number.isNaN(own))return box('<b>이 집에 얼마가 필요할까요?</b><button type="button" class="sub" '+toOwn+'>보증금에 쓸 돈 입력하고 확인하기</button>');
 const need=dep-own,usual=Array.isArray(h.odd)?h.odd[2]:h.odd>0?h.odd:0;
 // 유난히 싼 계약은 다른 계약의 값으로 모자라는 돈을 먼저 알린다.
 if(need<=0&&usual>own)return box('<b>'+nbw('다른 계약('+won(usual)+')이면')+' '+nbw(won(usual-own)+' 부족해요')+'</b><span>'+nbw('내 돈 '+won(own))+'</span>');
 // 자격이 있어야 할 수 있는 집에는 된다고 하지 않고 남는 돈만 적는다. 유난히 싼 계약도 같다.
 const left=need?nbw(won(-need)+' 남아요'):nbw('보증금에 딱 맞아요'),mine=nbw('내 돈 '+won(own));
 if(need<=0)return box((h.lease||h.odd?'<b>이 값이면 '+(need?nbw(won(-need)+' 남아요'):left)+'</b><span>'+mine:'<b>이 값이면 대출 없이 돼요</b><span>'+mine+(need?' · '+left:''))+'</span>'+(mon?'<span>'+nbw('매달 월세 '+won(mon))+'</span>':''));
 const line=(n,r,name)=>{const i=n*r/1200;return '<b>'+nbw('내 돈 '+won(own))+' '+nbw('+ 대출 '+won(n))+'</b><span>'+(r>0?nbw('매달 이자 '+mi(i))+' · ':'')+nbw(name+(r>0?' 연 '+r+'%':''))+'</span>'+(mon&&r>0?'<span>'+nbw('월세까지 매달 약 '+won(Math.round(i+mon)))+'</span>':'')};
 if(S.loan!==''){
  const n=amount('loan'),r=num(S.rate);if(Number.isNaN(n)||Number.isNaN(r))return '';
  return box(n>=need?line(need,r,'입력한 대출'):'<b>'+nbw(won(need-n)+' 부족해요')+'</b><span>'+nbw('내 돈 '+won(own))+' '+nbw('+ 입력한 대출 '+won(n))+'</span>')
 }
 const L=window.X_rentLoan?.(own,[h.c],{big:h.ar>85,rent:mon*24});if(!L)return '';
 if(L.ask)return box('<b>'+nbw(won(need)+'을 빌려야 해요')+'</b><button type="button" class="sub" '+toInc(L.ask)+'>'+(L.ask==='inc'?'연봉 입력하고 대출 확인하기':'내 조건 입력하고 대출 확인하기')+'</button>');
 if(L.none)return box('<b>'+nbw(won(need)+' 부족해요')+'</b><span>마이에서 현금만 쓰기로 해서 대출은 뺐어요.</span>');
 const o=L.at(need);
 if(!o){
  // 부족한 돈은 이 집의 보증금으로 받을 수 있는 가장 큰 대출로 센다. 내 돈만으로 들어갈 수 있는 보증금의 대출과는 다르다.
  const F=L.fit(dep),x=F.filter(f=>!f.why).sort((a,b)=>b.amt-a.amt)[0];
  return box('<b>'+nbw(won(need-(x?.amt||0))+' 부족해요')+'</b><span>'+(x?nbw('내 돈 '+won(own))+' '+nbw('+ 이 집에서 받을 수 있는 대출 '+won(x.amt)):'이 집은 대출을 받을 수 없어요. '+esc(F.filter(f=>f.kind==='은행').map(f=>f.why)[0]||''))+'</span>')
 }
 return box(line(need,o.r,esc(o.base))+'<small>집과 은행 심사에 따라 달라져요.'+(o.bs==='금리 가정'?' 은행 금리는 가정한 값이에요.':'')+'</small>')
}

/* 전세와 월세로 보는 단지 한 곳. 살 때 쓰는 단지 창과 섞이지 않게 신고된 전월세 계약, 이름 붙인 매매가, 전월세 찜과 방문 체크만 둔다. */
function openOne(h){
 if(one)return;
 const d=one=document.createElement('dialog'),name=h.k==='wol'?'월세':'전세',w=h.k==='wol'?4:3,head=TYPE[h.type][1],id=favId(h.k,h.type,h.c,h.ref);
 let sizes=null,upd='',from='',ar=h.ar,fail=0,guard,lease=h.lease||leaseOf(null,h.ref,h.name),mix=h.mix;const first=h.last;
 d.className='rentPage onePage';d.setAttribute('aria-labelledby','rentOne');
 d.innerHTML='<header><div class="top"><button type="button" data-shut aria-label="뒤로">'+(window.homeIcon?.('back')||'‹')+'</button><h2 id="rentOne">'+esc(title(h.name))+'</h2>'+(window.X_sendBtn?.(h.ref)||'')+'</div></header><div class="in body"></div><footer></footer>';
 const now=()=>{const L=(sizes?.find(x=>x[0]===ar)?.[1]||[]),last=ar===h.ar?first:L.filter(r=>!r[w]).at(-1)||L.at(-1);return {L,at:{...h,lease,ar,last,odd:!sizes||last[w]?0:h.k==='jeon'?odd(sizes,ar,last[2]):oddRent(L,last)}}};
 const paint=()=>{
  if(one!==d)return;
  const {L,at}=now(),{a,s}=saleOf(at),on=isFav(id),[say,bad]=h.k==='jeon'?saleSay(at,!!guard,2):[s?'최근 매매 '+won(s[2])+' ('+day4(s[0])+')':''],st=a&&window.X_stnText?.(a),y=d.scrollTop;
  const facts=[['위치',[sgName(h.c),h.name?.[0],a?.jb].filter(Boolean).join(' ')],['지은 해',h.name?.[2]?h.name[2]+'년':''],['세대수',a?.hh?a.hh.toLocaleString()+'세대':''],['가까운 역',st||'']].filter(x=>x[1]);
  const own=S.own===''||Number.isNaN(amount('own')),meta=[facts[0]?.[1],h.name?.[2]?h.name[2]+'년':'',a?.hh?a.hh.toLocaleString()+'세대':''].filter(Boolean);
  // 매매 단지 창과 같은 차례: 어디인지, 넓이, 가장 최근 값을 크게, 그다음 계약, 단지, 계약 전 확인. 자료 설명은 접는다.
  d.querySelector('.body').innerHTML='<p class="oneMeta">'+meta.map(x=>nbw(esc(x))).join(' · ')+'</p>'+(sizes?.length>1?'<div class="oneTabs" role="group" aria-label="전용면적">'+sizes.map(([x])=>'<button type="button" data-ar="'+x+'" aria-pressed="'+(x===ar)+'">'+sqm(x)+'</button>').join('')+'</div>':'')
   +'<div class="oneTop"><small>최근 '+name+' 계약 · '+floor(at.last[1])+' · '+day4(at.last[0])+(sizes?.length>1?'':' · 전용 '+sqm(ar))+'</small><b>'+(h.k==='wol'?nbw(won(at.last[2])+' / 월 '+won(at.last[3]||0)):won(at.last[2]))+'</b></div>'+(lease?'<p class="saleLine">'+leaseSay(lease)+(lease==='p'?' <a href="https://www.myhome.go.kr" target="_blank" rel="noopener noreferrer">마이홈에서 공고 찾기</a>':'')+'</p>':'')+(oddSay(at.odd,mix)+(say?'<p'+(bad?' class="bad"':'')+'>'+esc(say)+'</p>':'')).replace(/<p( class="bad")?>/g,(_,b)=>'<p class="saleLine'+(b?' bad':'')+'">')
   +(guard===undefined?'':guardSay(guard,at))+(own?'<button type="button" class="oneGo" data-own><span>내 돈으로 들어갈 수 있는지 보기</span><i class="mGo" aria-hidden="true"></i></button>':oneMoney(at))
   +'<h3>'+name+' 실거래</h3>'+(sizes?L.length?'<table class="cmp deals"><tbody>'+L.slice().reverse().map(r=>'<tr><td>'+day4(r[0])+'</td><td>'+floor(r[1])+(r[w]?'<small>갱신</small>':'')+'</td><td><b>'+wonCell(r[2])+(h.k==='wol'?'<br>월세 '+won(r[3]):'')+'</b></td></tr>').join('')+'</tbody></table>':'<p class="note">이 면적의 최근 계약을 찾지 못했어요.</p>':fail?'<p class="note">자료를 불러오지 못했어요.</p><button type="button" class="sub" data-again>다시 불러오기</button>':'<p class="note" role="status">신고된 계약을 불러오고 있어요.</p>')
   +(s&&a?.id?'<button type="button" class="oneRow" data-sale><span>이 단지 매매 보기</span><i class="mGo" aria-hidden="true"></i></button>':'')
   +(a&&window.X_houseBox?(window.X_live?.({...a,ar})||'')+window.X_story({...a,ar})+'<details class="g houseAll"'+(d.querySelector('.houseAll')?.open?' open':'')+'><summary>건물과 주변 자세히</summary>'+window.X_houseBox({...a,ar})+'</details>':'<h3>단지 정보</h3><table class="cmp facts"><tbody>'+facts.map(([k,v])=>'<tr><th scope="row">'+k+'</th><td>'+esc(v)+'</td></tr>').join('')+'</tbody></table>')
   +(Array.isArray(a?.ll)?'<button type="button" class="oneRow" data-eat><span>이 근처 맛집과 카페</span><i class="mGo" aria-hidden="true"></i></button>':'')
   +(window.openDeed?'<button type="button" class="oneRow" data-deedgo><span>등기부등본에서 빚 확인하기</span><i class="mGo" aria-hidden="true"></i></button>':'')
   +'<details class="g oneSrc"'+(d.querySelector('.oneSrc')?.open?' open':'')+'><summary>자료 안내</summary><p class="note">국토교통부에 신고된, 이미 끝난 계약이에요.'+(upd?' 자료 기간 '+esc(from)+'~'+esc(upd)+'.':'')+' '+LATE30+'</p></details>';
  d.querySelector(':scope>footer').innerHTML=on?'<button type="button" class="sub" data-keep aria-pressed="true">♥ 찜 해제</button><button type="button" class="main" data-check>방문 체크하기</button>':'<button type="button" class="sub" data-check>방문 체크</button><button type="button" class="main" data-keep aria-pressed="false">♡ 찜하기</button>';
  d.scrollTop=y
 };
 const get=async()=>{
  fail=0;paint();
  try{const [x,m]=await Promise.all([file((h.k==='wol'?'m':'')+head+h.c),file('m'+head+h.c).catch(()=>null)]);lease=leaseOf(m,h.ref,h.name);mix=!!m?.qm?.includes(h.ref);sizes=(x?.d?.[h.ref]||[]).slice().sort((p,q)=>p[0]-q[0]);upd=x?.upd||'';from=x?.from||''}catch{fail=1}
  paint();if(!fail)saleLoad([h.c],h.type).then(async()=>{if(h.k==='jeon'&&h.type==='villa')guard=await guardOf(h,(sizes||[]).map(z=>z[0])).catch(()=>null);paint()},()=>{})
 };
 d.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;e.stopPropagation();const x=b.dataset,back=q=>d.querySelector(q)?.focus({preventScroll:true});
  if('shut' in x)d.close();
  else if(x.shareHome)window.X_shareText?.(sendText(now().at));
  else if(x.ar){ar=+x.ar;paint();back('[data-ar="'+x.ar+'"]')}
  else if('again' in x)get();
  else if('deedgo' in x){const {a}=saleOf(now().at);window.openDeed({use:'rent',home:{rg:a?.rg||sgName(h.c),jb:a?.jb||'',n:title(h.name)}})}
  else if('own' in x){d.close();if(!dlg)window.openRent('find');else if(tab!=='find'){tab='find';view.open=1;draw()}else{view.open=1;draw()}}
  else if('inc' in x){d.close();incGo(x.inc)}
  // 같은 단지, 같은 면적의 매매 창으로 잇는다.
  else if('eat' in x){const {a}=saleOf(now().at),g=document.createElement('button');if(!a?.ll)return;dlg?.close();d.close();g.hidden=true;g.dataset.deat=a.ll.join();g.dataset.n=title(h.name);g.eatBack={t:h.k==='wol'?'월세':'전세',go:()=>{if(!dlg)load();openOne(h)}};document.body.append(g);setTimeout(()=>{g.click();g.remove()},80)}
  else if('sale' in x){const {a}=saleOf(now().at),g=document.createElement('button');if(!a)return;d.close();g.hidden=true;g.dataset.fdeal=a.id;g.dataset.fsize=ar;document.body.append(g);setTimeout(()=>{g.click();g.remove()},80)}
  else if('keep' in x){const on=!isFav(id);if(!on)(view.gone??={})[id]=anyFav(id)||favOf(now().at);setFav(favOf(now().at),on);E()?.toast?.(on?name+' 찜에 담았어요.':'찜에서 뺐어요.');paint();back(on?'[data-check]':'[data-keep]')}
  else if('check' in x){
   const f=anyFav(id)||favOf(now().at);
   // 전월세 화면 위에 열렸으면 그 화면으로 돌아가고, 홈이나 찜 탭에서 열었으면 그 위에 방문 체크를 연다.
   if(dlg){d.close();visit(f)}else{visit(f);window.openRent('look')}
  }
 });
 d.addEventListener('close',()=>{
  d.remove();one=null;
  if(!dlg){push();E()?.renderApt?.();return}
  if(tab==='fav')draw(true);else for(const b of dlg.querySelectorAll('[data-like]'))b.outerHTML=heartI(+b.dataset.like)
 });
 document.body.append(d);d.showModal();d.scrollTop=0;get();d.querySelector('[data-shut]').focus({preventScroll:true});
 E()?.browseTrail?.modal(d,()=>{if(!dlg)load();openOne(h)})
}
// 보내는 글과 주소. 주소에는 공개된 단지 번호와 면적만 넣고, 찾던 조건과 찜은 넣지 않는다.
function sendText(h){
 const u=new URL(location.href);u.hash='';u.search='';u.searchParams.set('rent',[h.k,h.type,h.c,h.ref,h.ar].join('-'));
 return [title(h.name),where(h).replace(/\u2060/g,''),'최근 신고된 '+price(h.last,h.k==='wol')+' ('+day4(h.last[0])+')','국토교통부에 신고된, 이미 끝난 계약이에요.',u.href].join('\n').replace(/\u00a0/g,' ')
}
// 받은 주소(?rent=)의 단지를 연다. 앱이 열 준비가 되면 부른다. 연 뒤에는 주소에서 지워 다시 열리지 않게 한다.
let opening='';
window.X_rentLink=async raw=>{
 if(opening===raw)return;opening=raw;
 const m=/^(jeon|wol)-(apt|villa|office)-(\d{5})-([0-9a-f]{16})-(\d{1,4}(?:\.\d{1,6})?)$/.exec(raw),toast=t=>E()?.toast?.(t);
 const clear=()=>{const u=new URL(location.href);u.searchParams.delete('rent');history.replaceState(history.state,'',u);opening=''};
 if(!m){clear();toast('받은 주소를 확인하지 못했어요.');return}
 const [,k,type,c,ref,size]=m;
 let h;try{h=await pick(k,type,c,ref,+size)}catch{toast('단지 자료를 불러오지 못했어요. 받은 주소를 다시 열어 주세요.');return}
 if(document.querySelector('dialog[open]')){opening='';return}
 clear();if(!h){toast('이 단지의 신고된 '+KIND[k]+' 계약을 찾지 못했어요.');return}
 if(!dlg)load();openOne(h)
};
// 그 단지의 가장 가까운 면적과 최근 계약. 신고된 계약이 없으면 null, 자료를 받지 못하면 오류.
async function pick(k,type,c,ref,ar,name){
 const head=TYPE[type][1],[x,m]=await Promise.all([k==='jeon'?file(head+c):null,file('m'+head+c)]),Z=((k==='wol'?m:x)?.d?.[ref]||[]).filter(z=>z[1].length);if(!Z.length)return null;
 const z=Z.slice().sort((p,q)=>Math.abs(p[0]-ar)-Math.abs(q[0]-ar))[0],w=k==='wol'?4:3;
 return {k,type,c,ref,ar:z[0],name:m?.n?.[ref]||name,last:z[1].filter(r=>!r[w]).at(-1)||z[1].at(-1)}
}
const rentTy=a=>a.ty==='빌라'?'villa':a.ty==='오피스텔'?'office':'apt';
// 앱의 다른 화면에서 전세나 월세로 단지를 열 때 쓴다. a는 앱의 단지 자료, k는 'jeon'이나 'wol'. 열 자료가 없으면 거짓을 돌려준다.
window.X_rentOpen=async(a,k,ar=a?.ar)=>{
 if(!a?.sg||!a.identity||!KIND[k])return false;
 try{
  const h=await pick(k,a.ty==='빌라'?'villa':a.ty==='오피스텔'?'office':'apt',a.sg,a.rr||String(a.identity).slice(0,16),ar,[a.um||'',a.n,a.yr]);if(!h)return false;
  if(!dlg)load();openOne(h);return true
 }catch{return false}
};
// 매매로 보던 넓이와 1㎡ 안에서 같은 집의 최근 전세와 월세. 넓이가 다르면 견줄 수 없어 넣지 않는다.
window.X_rentPair=async(a,ar)=>{
 const L=await Promise.all(['jeon','wol'].map(k=>pick(k,a.ty==='빌라'?'villa':a.ty==='오피스텔'?'office':'apt',a.sg,a.rr||String(a.identity).slice(0,16),ar)));
 const [j,w]=L.map(h=>h&&Math.abs(h.ar-ar)<=1?h.last:null);return {jeon:j&&{at:j[0],P:j[2]},wol:w&&{at:w[0],P:w[2],m:w[3]}}
};

// 둘의 중간 추천이 쓰는 한 집의 전세나 월세. 갱신과 임대 단지는 빼고, 유난히 싼 계약은 같은 넓이의 다른 계약으로 바꾼다. 믿을 값이 없으면 null.
window.X_rentFair=async(a,ar,k)=>{
 if(!KIND[k]||!a?.sg||!a.identity)return null;
 const wol=k==='wol',w=wol?4:3,head=TYPE[rentTy(a)][1],ref=a.rr||String(a.identity).slice(0,16),[x,m]=await Promise.all([file((wol?'m':'')+head+a.sg),file('m'+head+a.sg)]);
 if(leaseOf(m,ref,m?.n?.[ref]))return null;
 const Z=x?.d?.[ref]||[],z=Z.filter(z=>Math.abs(z[0]-ar)<=1&&z[1].length).sort((p,q)=>Math.abs(p[0]-ar)-Math.abs(q[0]-ar))[0];
 const r=z?.[1].filter(r=>!r[w]&&!(wol?oddRent(z[1],r):odd(Z,z[0],r[2]))).at(-1);return r?{P:r[2],m:wol?r[3]:0,at:r[0]}:null
};
// 이 시군구에서 감당할 보증금과 월세(만원). 맞는 곳 화면과 같은 셈이다. 적은 돈이 없으면 null. 아무것도 저장하지 않는다.
window.X_rentCap=(k,a)=>{
 const was=S;try{load();S.k=k;S.sg=[a.sg];S.type=rentTy(a);const b=budget();return b.bad||!(b.dep>0)?null:{dep:b.dep,mon:k==='wol'&&b.mon>0?b.left:0,net:b.A?.net||0}}finally{S=was;autoVal=null}
};

/* 정한 집. 전세와 월세마다 한 곳이다. 보증금은 찜할 때의 신고 금액으로 시작하고, 실제로 부른 금액을 넣으면 그 값을 쓴다. */
const picked=k=>S.homes.find(h=>h.pk===k),kindOfHome=h=>h.pk||anyFav(h.fid)?.k||S.k;
function asked(h){
 const f=h.fid?S.favs.find(x=>x.id===h.fid&&Array.isArray(x.last))||anyFav(h.fid):null,k=kindOfHome(h),n=v=>v==null||v===''?null:man(v),d=n(h.dep),m=n(h.mon),ok=x=>x!=null&&!Number.isNaN(x)&&x<1e6;
 const dep=ok(d)?d:f?.last[2],mon=k==='wol'?ok(m)?m:f?.last[3]:0;
 return {k,f,typed:ok(d)||k==='wol'&&ok(m),bad:d!=null&&!ok(d)||m!=null&&!ok(m),dep,mon,at:dep==null||mon==null?null:{k,type:f?.type||'apt',c:f?.c||S.sg[0],ref:f?.ref,ar:f?.ar||60,name:f?.name,last:['',0,dep,mon]}}
}
const askedSay=(q,k)=>q.dep==null?'':nbw((q.typed?'':'최근 신고된 ')+(k==='wol'?'보증금 '+won(q.dep):'전세 '+won(q.dep)))+(k==='wol'&&q.mon!=null?' · '+nbw('월세 '+won(q.mon)):'')+(q.typed||!q.f?'':' · '+nbw(day4(q.f.last[0])+' 계약'));
function pickCard(h){
 const k=kindOfHome(h);if(h.pk!==k)return '<button type="button" class="'+(ITEMS.some(i=>h.ck[i.k])?'main':'sub')+'" data-pick>이 집으로 정하기</button><button type="button" class="sub" data-rtab="terms">특약 선택</button>';
 const q=asked(h),wol=k==='wol',put=(id,t,v)=>'<label class="f">'+t+'<span class="box"><input data-ask="'+id+'" inputmode="numeric" autocomplete="off" placeholder="'+(v==null?'예) '+(id==='mon'?'60':'20000'):v)+'" value="'+esc(h[id]??'')+'"><i>만원</i></span></label>';
 return '<section class="pickBox"><h3>'+KIND[k]+'로 정한 집이에요</h3>'+(wol?'<div class="two">'+put('dep','집주인이 부른 보증금',q.f?.last[2])+put('mon','집주인이 부른 월세',q.f?.last[3])+'</div>':put('dep','집주인이 부른 보증금',q.f?.last[2]))+'<div data-asked>'+pickMoney(h)+'</div></section><button type="button" class="main" data-rtab="terms">특약 선택</button><div class="txt"><button type="button" data-unpick>정한 것 취소하기</button></div>'
}
function pickMoney(h){
 const q=asked(h);if(q.bad)return '<p class="note">5000이나 1억 5천처럼 입력해 주세요.</p>';
 return q.at?(q.typed?'':'<p class="note">'+askedSay(q,q.k)+' 기준이에요. 부른 금액을 입력하면 그 값으로 계산해요.</p>')+oneMoney(q.at,{own:'data-rtab="find"'}):'<p class="note">'+(q.k==='wol'?'보증금과 월세를':'보증금을')+' 입력하면 준비할 현금을 계산해요.</p>'
}
// 홈과 계약 준비 맨 위에 보이는 정한 집.
window.X_rentPicked=k=>{
 if(!dlg&&!one)load();const h=S&&picked(k);
 if(!h){const x=peerHomes().find(x=>x.pk===k);return x?'<section class="chosenHome rentChosen"><small>'+esc(x.who)+(x.who==='상대'?'가':'님이')+' 정한 '+KIND[k]+' 집</small><b>'+esc(x.n||'이름 없는 집')+'</b>'+(x.dep?'<span>'+nbw('보증금 '+won(man(x.dep)||0))+(k==='wol'&&x.mon?' · '+nbw('월세 '+won(man(x.mon)||0)):'')+'</span>':'')+'<button type="button" data-rentgo="look" data-rentph="'+esc(x.id)+'" data-rentkind="'+k+'">확인한 것 보기</button></section>':S?.td?.[k]?'<section class="chosenHome rentChosen"><b>아직 정한 '+KIND[k]+' 집이 없어요</b><span>정하면 보증금과 대출 이자를 여기에 보여 드려요.</span><button type="button" data-rentgo="look" data-rentkind="'+k+'">정한 집 선택</button></section>':''}
 const q=asked(h),f=q.f;
 return '<section class="chosenHome rentChosen"><small>정한 '+KIND[k]+' 집</small><b>'+esc(h.n||'이름 없는 집')+'</b>'+(f?'<span>'+esc(where(f))+'</span>':'')+(q.dep==null?'':'<span>'+askedSay(q,k)+'</span>')+(q.at?oneMoney(q.at,{own:'data-rentgo="find" data-rentkind="'+k+'"',inc:a=>a==='inc'?'data-myed="s0"':'data-start-home'}):'')+'<button type="button" data-rentgo="look" data-rentat="'+h.id+'" data-rentkind="'+k+'">'+(q.dep==null?'보증금 입력하기':'확인한 것 다시 보기')+'</button></section>'
};

/* 방문 체크 */
const cur=()=>S.homes.find(h=>h.id===S.at);
function newHome(n){const h={id:Date.now(),n:n||'',ck:{},memo:'',day:new Date(Date.now()+324e5).toISOString().slice(2,10).replaceAll('-','.')};S.homes.push(h);S.at=h.id;return h}
const fixes=h=>ITEMS.filter(i=>i.fix&&h?.ck[i.k]===2).map(i=>i.t);
function lookSum(h){
 const n=ITEMS.filter(i=>h.ck[i.k]).length,f=fixes(h),q=ITEMS.filter(i=>!i.fix&&h.ck[i.k]===2).map(i=>i.t);
 return `<b>${n} / ${ITEMS.length} 확인${f.length?' · 고칠 곳 '+f.length+'곳':''}</b><p>${f.length?esc(f.join(', ')):'고쳐야 할 곳은 계약서 문구에 저절로 들어가요.'}${q.length?'<br>더 물어볼 것: '+esc(q.join(', ')):''}</p>`
}
function lookHTML(){
 const P=peerHomes(),ph=P.find(x=>x.id===view.ph);
 let h=cur()||S.homes.at(-1);if(!h)h=newHome('');S.at=h.id;
 // 찜한 집이 한 곳뿐이면 그 집으로 두고 시작한다. 다른 집을 새로 추가할 때는 비워 둔다.
 {const L=favs().filter(f=>!homeOf(f));if(!h.n&&!h.fid&&!view.blank&&L.length===1){h.n=title(L[0].name).slice(0,30);h.fid=L[0].id;save()}}
 const chips=S.homes.length+P.length>1?`<div class="chips" role="group" aria-label="본 집">${S.homes.map((x,i)=>`<button type="button" data-home="${x.id}" aria-pressed="${!ph&&x.id===h.id}">${esc(x.n||'집 '+(i+1))}</button>`).join('')}${P.map(x=>`<button type="button" data-ph="${esc(x.id)}" aria-pressed="${ph===x}">${esc(x.who)}님 · ${esc(x.n||'집')}</button>`).join('')}</div>`:'';
 if(ph)return chips+`<h3>${esc(ph.who)}님이 확인한 ${esc(ph.n||'집')}</h3><div class="say">${lookSum(ph)}</div>
 <div style="margin-top:14px">${LOOK.map(([g,lab,L])=>{const R=L.filter(([k])=>ph.ck[k]);return R.length?`<div class="it"><b>${g}</b>${R.map(([k,t])=>`<small>${t}: ${lab[ph.ck[k]-1]||''}</small>`).join('')}</div>`:''}).join('')}</div>${ph.memo?`<p class="note">메모: ${esc(ph.memo)}</p>`:''}`;
 return `${chips}
 <label class="f">어느 집인가요<span class="box"><input data-name maxlength="30" autocomplete="off" placeholder="예) 역 앞 3층" value="${esc(h.n)}"></span></label>
 <p class="note bad" data-askname role="alert" hidden>${favs().some(f=>!homeOf(f))?'아래에서 찜한 집을 누르거나 집 이름을 입력해 주세요.':'집 이름을 먼저 입력해 주세요.'}</p>
 ${!h.n&&favs().some(f=>!homeOf(f))?`<div class="chips" role="group" aria-label="찜한 집에서 선택">${favs().filter(f=>!homeOf(f)).slice(0,6).map(f=>`<button type="button" data-visit="${esc(f.id)}">♥ ${esc(title(f.name))}</button>`).join('')}</div>`:''}
 <div class="say" role="status" data-sum>${lookSum(h)}</div>
 <div style="margin-top:14px">${LOOK.map(([g,lab,L],gi)=>{const open=view.g?.[gi]??gi===0;return `<details class="g" data-g="${gi}"${open?' open':''}><summary>${g}<span data-gn="${gi}">${L.filter(([k])=>h.ck[k]).length} / ${L.length}</span></summary>${L.map(([k,t,d])=>`<div class="it"><b>${t}</b><small>${d}</small><div role="group" aria-label="${t}">${lab.map((x,i)=>`<button type="button" data-ck="${k}" data-v="${i+1}" aria-pressed="${h.ck[k]===i+1}">${x}</button>`).join('')}</div></div>`).join('')}</details>`}).join('')}</div>
 <label class="f">메모<textarea data-memo maxlength="500" placeholder="집주인이 한 약속, 다시 볼 것">${esc(h.memo)}</textarea></label>
 ${pickCard(h)}
 <div class="txt"><button type="button" data-newhome>다른 집 추가하기</button><button type="button" data-sharelook>결과 보내기</button>${S.homes.length>1?'<button type="button" data-delhome>이 집 삭제</button>':''}</div>
 <p class="note" data-kept>${kept()}</p>`
}

/* 특약 */
const ctx=()=>({fix:fixes(cur())});
const liveTerms=()=>TERMS.filter(t=>!t.when||S.cases.includes(t.when));
const textOf=t=>typeof t.x==='function'?t.x(ctx()):t.x;
const chosenTerms=()=>liveTerms().filter(t=>!S.off.includes(t.k));
function termsHTML(){
 const h=cur();
 return `<h3 style="margin-top:4px">기본 문구는 골라 뒀어요. 우리 상황을 누르면 더 넣어 드려요</h3><div class="chips">${CASES.filter(([k])=>S.k==='jeon'||k!=='ins').map(([k,t])=>`<button type="button" data-case="${k}" aria-pressed="${S.cases.includes(k)}">${S.k==='wol'&&k==='loan'?'보증금 대출을 받아요':t}</button>`).join('')}<button type="button" data-nocase aria-pressed="${!S.cases.length&&!!S.td?.[S.k]}">해당하는 것이 없어요</button></div>
 <h3>계약서에 넣을 특약${window.X_q?.('special')||''}</h3>${h&&fixes(h).length?`<small>${esc(h.n||'방금 확인한 집')}에서 고칠 곳 ${fixes(h).length}곳이 들어 있어요.</small>`:''}
 ${liveTerms().map(t=>`<div class="tm"><label><input type="checkbox" data-term="${t.k}"${S.off.includes(t.k)?'':' checked'}><span><b>${t.t}</b><em>${t.std?'표준계약서 내용':'예시 문구'}</em></span></label><p>${t.why}</p><p class="words">${esc(textOf(t))}</p></div>`).join('')}
 <button type="button" class="main termCopy" data-copy>고른 특약 ${chosenTerms().length}개 복사하기</button>
 <button type="button" class="main" data-guide>${KIND[S.k]} 계약 준비하기</button>
 <p class="note">빈칸은 집주인과 정해서 채워요. 법률 자문이 아니니 계약 전에 중개사나 대한법률구조공단(132)에 확인해 주세요. 출처 법무부 <a href="${FORM_URL}" target="_blank" rel="noopener noreferrer">주택임대차표준계약서</a>, 2026.12.23 확인</p>`
}
async function send(title,text){
 try{if(navigator.share){await navigator.share({title,text});return}}catch(e){if(e?.name==='AbortError')return}
 copy(text)
}
async function copy(text){
 try{await navigator.clipboard.writeText(text);toast('복사했어요. 문자나 계약서에 붙여 넣어 주세요.')}
 catch{
  const t=document.createElement('textarea');t.value=text;t.style.cssText='position:fixed;opacity:0';dlg.append(t);t.select();
  let ok=false;try{ok=document.execCommand('copy')}catch{}t.remove();toast(ok?'복사했어요. 문자나 계약서에 붙여 넣어 주세요.':'복사하지 못했어요.')
 }
}

function draw(keep){
 dlg.querySelector('#rentTitle').textContent={look:'집 상태 확인',terms:'계약서 문구'}[tab]||'전세와 월세 구하기';
 for(const b of dlg.querySelectorAll('header [data-rtab]'))b.setAttribute('aria-pressed',String(b.dataset.rtab===tab));
 const top=dlg.scrollTop;
 dlg.querySelector('.body').innerHTML=({find:findHTML,fav:favHTML,look:lookHTML,terms:termsHTML})[tab]();
 dlg.scrollTop=keep?top:0;
 if(tab==='find'){says();search()}
}
let wait;
function build(){
 dlg=document.createElement('dialog');dlg.className='rentPage';dlg.setAttribute('aria-labelledby','rentTitle');
 dlg.innerHTML=`<header><div class="top"><button type="button" data-shut aria-label="뒤로">${window.homeIcon?.('back')||'‹'}</button><h2 id="rentTitle">전세와 월세 구하기</h2></div><div class="seg" role="group" aria-label="할 일">${[['find','시세 찾기'],['fav','찜'],['look','집 상태 확인'],['terms','계약서 문구']].map(([k,t])=>`<button type="button" data-rtab="${k}">${t}</button>`).join('')}</div></header><div class="in body"></div><p class="told" role="status" style="position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)"></p>`;
 dlg.addEventListener('click',click);
 dlg.addEventListener('input',e=>{
  const t=e.target,d=t.dataset;
  if(d.ask){const h=cur();h[d.ask]=t.value.trim();touch(h);dlg.querySelector('[data-asked]').innerHTML=pickMoney(h)}
  else if('lo' in d){const n=+t.value;S.lo={...S.lo,[S.k]:n>=+t.max&&S.k!=='wol'?null:n};save();says();clearTimeout(wait);wait=setTimeout(search,450)}
  else if(d.in){S[d.in]=t.value;if(d.in==='own')S.fromMine=0;save();says();clearTimeout(wait);wait=setTimeout(search,450)}
  else if('name' in d){{const h=cur();h.n=t.value.trim();touch(h);if(h.n)dlg.querySelector('[data-askname]').hidden=true}}
  else if('memo' in d){{const h=cur();h.memo=t.value;touch(h)}}
 });
 dlg.addEventListener('change',e=>{
  const t=e.target,d=t.dataset;
  if('sort' in d){S.sort=t.value;save();draw(true);dlg.querySelector('[data-sort]')?.focus({preventScroll:true})}
  else if(d.vs){view[d.vs]=t.value;draw(true);dlg.querySelector('[data-vs="'+d.vs+'"]')?.focus({preventScroll:true})}
  else if('sido' in d){
   view.sd=t.value;
   // 세종처럼 시군구가 하나뿐이면 한 번에 고른다.
   const only=Object.keys(regions().find(([n])=>n===t.value)?.[1].sg||{});if(only.length===1&&!S.sg.includes(only[0])){S.sg=[...S.sg,only[0]].slice(-3);save()}
   draw(true);dlg.querySelector(only.length>1?'[data-add]':'[data-sido]')?.focus({preventScroll:true})
  }
  else if('add' in d&&t.value){
   if(S.sg.includes(t.value))return;
   if(S.sg.length>=3)toast('세 곳까지 찾을 수 있어서 처음 고른 곳을 뺐어요.');
   S.sg=[...S.sg,t.value].slice(-3);save();draw(true)
  }else if(d.term){S.off=t.checked?S.off.filter(k=>k!==d.term):[...S.off,d.term];touchTerms();dlg.querySelector('[data-copy]').textContent='고른 특약 '+chosenTerms().length+'개 복사하기'}
 });
 dlg.addEventListener('toggle',e=>{const d=e.target.dataset;if(d?.g)(view.g??={})[d.g]=e.target.open;else if(d?.k==='loan')view.loan=e.target.open;else if(d?.k==='alm')view.alm=e.target.open},true);
 dlg.addEventListener('submit',e=>{e.preventDefault();clearTimeout(wait);document.activeElement?.blur();const go=dlg.querySelector('[data-fold]');go&&!go.disabled?go.click():search()});
 dlg.addEventListener('close',()=>{push();seq++;clearTimeout(wait);dlg.remove();dlg=null;view={};E()?.renderApt?.()});
 document.body.append(dlg)
}
function click(e){
 // 결과는 줄 어디를 눌러도 단지가 열린다.
 const b=e.target.closest('button')||e.target.closest('.hit.row')?.querySelector('.open');if(!b)return;const d=b.dataset;
 // 앱 전체의 누름 처리기도 같은 이름의 자료를 읽으므로 넘기지 않는다.
 e.stopPropagation();
 const back=q=>dlg?.querySelector(q)?.focus({preventScroll:true});
 if('shut' in d)dlg.close();
 else if(d.rtab){tab=d.rtab;draw()}
 else if(d.set){const [k,v]=d.set.split(':');S[k]=v;save();draw(true);back('[data-set="'+d.set+'"]')}
 else if(d.drop){S.sg=S.sg.filter(c=>c!==d.drop);if(!S.sg.length)S.sgOff=1;save();draw(true);back('[data-add]')}
 else if(d.like){const h=view.list[+d.like],id=favId(S.k,S.type,h.c,h.ref);setFav(favOf({...h,k:S.k,type:S.type}),!isFav(id));b.outerHTML=heartI(+d.like);back('[data-like="'+d.like+'"]')}
 else if(d.one){const h=tab==='find'?view.list?.[+d.one]:anyFav(d.one)||view.gone?.[d.one];if(h)openOne(tab==='find'?{...h,k:S.k,type:S.type}:h)}
 else if(d.unlike){const f=S.favs.find(x=>x.id===d.unlike&&!x.x)||anyFav(d.unlike)||view.gone?.[d.unlike];if(!f)return;const on=!isFav(f.id);if(!on)(view.gone??={})[f.id]=f;const {who,...x}=f;setFav(x,on);b.outerHTML=heart(f.id,'data-unlike="'+esc(f.id)+'"');back('[data-unlike="'+f.id+'"]')}
 else if(d.visit){const f=anyFav(d.visit)||view.gone?.[d.visit];if(f)visit(f)}
 else if('cmp' in d){view.cmp=d.cmp;draw();dlg.querySelector('.body button')?.focus({preventScroll:true})}
 else if(d.won){const [k,v]=d.won.split(':'),i=dlg.querySelector('[data-in='+k+']');i.value=v;i.dispatchEvent(new Event('input',{bubbles:true}));i.focus({preventScroll:true})}
 else if('open' in d){view.open=1;draw();back('[data-in=own]')}
 else if('fold' in d){view.open=0;draw();back('[data-open]')}
 else if(d.loto){const n=+d.loto,top=budget().top;S.lo={...S.lo,[S.k]:n>=top&&S.k!=='wol'?null:n};save();const i=dlg.querySelector('[data-lo]');if(i)i.value=n;says();back('[data-loto="'+n+'"]');clearTimeout(wait);wait=setTimeout(search,250)}
 else if(window.X_kidsPick?.(b));
 else if('debtopen' in d)window.X_openDebt?.(()=>{if(dlg)draw(true)});
 else if('dates' in d)window.X_openDates?.(()=>{if(dlg)draw(true)});
 else if('inc' in d)incGo(d.inc)
 else if('again' in d)search();
 else if(d.tolease){const n=view.shown,at=+d.tolease;if(n<=at){view.shown=at+8;more(n)}const c=dlg.querySelector('[data-head="'+at+'"]');c?.scrollIntoView({block:'start'});c?.focus({preventScroll:true})}
 else if('more' in d){const n=view.shown;view.shown+=8;more(n)}
 else if(d.ck){
  const h=cur(),v=+d.v;if(h.ck[d.ck]===v)delete h.ck[d.ck];else h.ck[d.ck]=v;touch(h);
  for(const x of b.parentNode.children)x.setAttribute('aria-pressed',String(h.ck[d.ck]===+x.dataset.v));
  dlg.querySelector('[data-sum]').innerHTML=lookSum(h);
  const pb=dlg.querySelector('[data-pick]');if(pb)pb.className=ITEMS.some(i=>h.ck[i.k])?'main':'sub';
  const g=LOOK.findIndex(x=>x[2].some(i=>i[0]===d.ck));dlg.querySelector('[data-gn="'+g+'"]').textContent=LOOK[g][2].filter(i=>h.ck[i[0]]).length+' / '+LOOK[g][2].length
 }
 else if(d.home){view.ph='';S.at=+d.home;save();draw()}
 else if(d.ph){view.ph=d.ph;draw()}
 else if('newhome' in d){newHome('');view.blank=1;view.g=null;view.ph='';save();draw();back('[data-name]')}
 else if('delhome' in d){
  const h=cur(),i=S.homes.indexOf(h),go=ok=>{if(!ok||!dlg)return;S.homes.splice(i,1);if(h.at)S.gone=[...list(S.gone),{id:h.id,u:h.u,at:Date.now()}];soon();S.at=S.homes.at(-1)?.id||0;save();draw()};
  const say='이 집의 기록을 지울까요? 되돌릴 수 없어요.';
  window.X_ask?Promise.resolve(window.X_ask(say,'삭제')).then(go):go(confirm(say))
 }
 else if('sharelook' in d){
  const h=cur(),part=v=>ITEMS.filter(i=>h.ck[i.k]===v),f=part(2);
  send('방문 체크',[(h.n||'집')+' 방문 체크 ('+h.day+')','고칠 곳: '+(fixes(h).join(', ')||'없음'),'더 물어볼 것: '+(f.filter(i=>!i.fix).map(i=>i.t).join(', ')||'없음'),'괜찮은 것: '+(part(1).map(i=>i.t).join(', ')||'없음'),h.memo&&'메모: '+h.memo].filter(Boolean).join('\n'))
 }
 else if(d.case){S.cases=S.cases.includes(d.case)?S.cases.filter(k=>k!==d.case):[...S.cases,d.case];touchTerms();draw(true);back('[data-case="'+d.case+'"]')}
 else if('nocase' in d){S.cases=[];S.td={...S.td,[S.k]:1};touchTerms();draw(true);back('[data-nocase]')}
 else if('pick' in d){
  const h=cur();if(!h.n){dlg.querySelector('[data-askname]').hidden=false;const i=dlg.querySelector('[data-name]');i.focus();i.scrollIntoView({block:'center'});return}
  const k=kindOfHome(h);for(const x of S.homes)if(x!==h&&x.pk===k){delete x.pk;touch(x)}
  h.pk=k;S.k=k;touch(h);draw(true);toast('이 집으로 정했어요.');dlg.querySelector('.pickBox')?.scrollIntoView({block:'center'});back('[data-unpick]')
 }
 else if('unpick' in d){const h=cur();delete h.pk;touch(h);draw(true);back('[data-pick]');toast('정한 것을 취소했어요. 체크한 내용은 그대로 있어요.')}
 else if('copy' in d){const L=chosenTerms();if(L.length)termsDone();L.length?copy(L.map((t,i)=>(i+1)+'. '+textOf(t)).join('\n')):toast('특약을 골라 주세요.')}
 else if('guide' in d){const k=S.k;termsDone();dlg.close();window.X_rentGuide?.(k)}
}
window.openRent=(t='find',k)=>{
 if(dlg){tab=t;draw();return}
 load();if(KIND[k]){S.k=k;save()}tab=['find','fav','look','terms'].includes(t)?t:'find';
 build();draw();push();dlg.showModal();dlg.scrollTop=0;dlg.querySelector('[data-shut]').focus({preventScroll:true});
 E()?.browseTrail?.modal(dlg,()=>window.openRent(tab))
};
// 홈에 두는 한 줄. 찾던 사람에게는 맨 위에서 다음 할 일을 잇고, 처음인 사람에게는 검색 아래에서 알린다.
window.X_rentRow=top=>{
 const v=stored(),h=list(v.homes).filter(x=>Object.keys(x.ck||{}).length),on=v.sg?.length>0||h.length>0||v.cases?.length>0;
 if(!!top!==on)return '';
 const k=KIND[v.k]||'전세',x=h.find(x=>x.id===v.at)||h.at(-1),n=x?ITEMS.filter(i=>x.ck[i.k]).length:0;
 const [go,t,d,b]=!on?['find','전세나 월세를 찾나요?','예산에 맞는 곳부터 특약까지 도와드려요','찾기']
  :v.cases?.length?['terms',k+' 특약을 고르고 있어요','고른 상황 '+v.cases.length+'가지','이어서 하기']
  :x?['look',esc(x.n||k+' 집')+' 방문 체크',n+' / '+ITEMS.length+' 확인','이어서 하기']
  :['find',k+' 찾는 중이에요',esc(sgNames(v.sg)),'이어서 하기'];
 return '<button type="button" class="rentHomeRow" data-rentgo="'+go+'"><span><b>'+t+'</b><small>'+d+'</small></span><i>'+b+'</i></button>'
};
// 홈에 찾던 조건과 맞는 곳 셋을 보인다. 조건과 금액은 기기에만 있어 새 기기에서는 나오지 않는다.
// 모은 돈과 사는 곳을 이미 적은 사람에게는 찾기를 누르기 전에도 전세 세 곳을 먼저 셈해 보인다. 창에서 쓰는 셈을 그대로 쓰고, 한 번 열 때 한 번만 한다.
let autoTried=0;
async function autoTop(){
 if(autoTried||dlg)return;autoTried=1;
 load();S.k='jeon';if(S.top?.jeon||S.sgOff||!S.sg.length)return;
 const b=budget();if(b.bad||!b.dep)return;
 const mine=S,[,head]=TYPE[S.type],[,lo,hi]=SIZE[S.size],got=(await gather(S.sg,head,false)).filter(x=>x.d);if(!got.length)return;
 const ask={type:S.type,sg:S.sg,lo,hi,dep:b.dep},{hits}=collect(got,ask,false),open=hits.filter(h=>!h.set);if(!open.length)return;
 await Promise.race([saleLoad(S.sg),new Promise(r=>setTimeout(r,5000))]);
 if(dlg||S!==mine)return;
 for(const h of open){const r=saleOf(h).r;h.risk=r>.9||r<.3;h.known=r>0}
 open.sort((p,q)=>!!p.risk-!!q.risk||!!q.known-!!p.known||q.top-p.top||q.last[0].localeCompare(p.last[0])||p.last[2]-q.last[2]);
 const one=new Map();for(const h of open){const k=h.c+h.ref;if(!one.has(k))one.set(k,h)}
 const L=[...one.values()].filter(h=>!h.risk).slice(0,3);if(!L.length)return;
 // 사람이 고른 조건이 아니므로 결과만 둔다. 지역과 금액은 저장하지 않는다.
 const v=stored(),top={t:condText(),n:one.size,upd:got.map(x=>x.d.upd).sort()[0],q:1,ask,L:L.map(h=>({name:h.name,c:h.c,ar:h.ar,last:h.last,ref:h.ref,type:S.type}))};
 try{localStorage.setItem('hc-rent',JSON.stringify({...v,top:{...v.top,jeon:top}}))}catch{return}
 document.dispatchEvent(new Event('hc-rent-news'))
}
window.X_rentHome=k=>{
 const t=stored().top?.[k];if(k==='jeon'&&!t)setTimeout(()=>autoTop().catch(()=>{}),50);if(!t?.L?.length||!t.q)return ''; // q: 임대주택일 수 있는 곳을 뺀 뒤에 담은 결과
 return '<section class="rentTop"><h2>예산에 맞는 '+KIND[k]+' 시세</h2><p>'+t.t+'</p>'+t.L.map((h,i)=>'<button type="button" '+(h.ref?'data-rentone="'+k+':'+i+'"':'data-rentgo="find" data-rentkind="'+k+'"')+'><span><b>'+esc(title(h.name))+'</b><small>'+esc((h.name?.[0]||'')+' · 전용 '+sqm(h.ar)+'\u00a0· '+day4(h.last[0])+'\u00a0계약')+'</small></span><strong>'+(k==='wol'?won(h.last[2])+'<br>월세 '+won(h.last[3]):won(h.last[2]))+'</strong></button>').join('')+'<button type="button" class="all" data-rentgo="find" data-rentkind="'+k+'">'+(t.n>3?t.n.toLocaleString()+'곳 모두 보기':'자세히 보기')+'</button><p>국토교통부 신고 계약 · '+day4(t.upd)+' 기준</p></section>'
};
// 위 목록이 보일 때 작은 지도에 찍을 곳과 지도 위 동네 이름. 목록과 같은 단지, 같은 값이다.
window.X_rentTop=k=>{
 const t=stored().top?.[k];if(!t?.L?.length||!t.q)return null;const G=[...new Set((t.ask?.sg||t.L.map(h=>h.c)).map(String))],one=sgNames(G.slice(0,1));
 return {at:one+(G.length>1?' 외 '+(G.length-1)+'곳':''),near:G.length<4&&t.L.every(h=>(h.type||'apt')==='apt')?'apt':'',kind:KIND[k],L:t.L.map((h,i)=>({id:k+':'+i,sg:String(h.c),ref:h.ref,name:title(h.name),pt:k==='wol'?won(h.last[2])+' / 월 '+won(h.last[3]):won(h.last[2])}))}
};
// 조건을 넣기 전의 전세와 월세 첫 화면: 최근 새로 계약된 아파트 몇 곳. 갱신 계약, 임대 전용 단지, 유난히 싼 계약은 auto/renthot.py가 뺐다.
// 자료가 없으면 아무것도 보이지 않고, 매물이나 추천이라고 하지 않는다. 고른 지역은 이번에 연 동안만 기억한다.
const HOT={by:{},t:'apt',at:'',from:null,all:0,ask:{},sg:[],sgn:'',sgk:'',near:{}};
const hotData=t=>HOT.by[t]||null,hotNear=at=>!!HOT.sgn&&at===HOT.sgn,hotRows=(k,t,at)=>(hotNear(at)?HOT.near[t+HOT.sgk]:hotData(t)?.d?.[at])?.[k]||[];
// 매매에서 동네를 골라 둔 사람은 전세와 월세도 그 동네부터 본다. 고르는 기준은 auto/renthot.py와 같다.
function hotLast(sizes,wol,since,tiny){
 const w=wol?4:3,v=r=>wol?r[2]+200*r[3]:r[2];let best=null;
 for(const [ar,rows] of sizes){
  const L=rows.filter(r=>!r[w]);if(ar<tiny||!L.length)continue;
  const m=L.map(v).sort((a,b)=>a-b),h=m.length>>1,mid=m.length%2?m[h]:(m[h-1]+m[h])/2;
  for(const r of L)if(r[0]>=since&&v(r)>=mid/2&&(!best||r[0]>best.r[0]||r[0]===best.r[0]&&ar<best.ar))best={ar,r:r.slice(0,w)}
 }
 return best
}
function hotPick(got,wol,since,tiny){
 const L=[];for(const {c,a,m} of got){const d=wol?m:a;for(const [ref,sizes] of Object.entries(d?.d||{})){const n=m.n?.[ref];if(!n||leaseOf(m,ref,n))continue;const b=hotLast(sizes,wol,since,tiny);if(b)L.push([c,ref,n,b.ar,b.r])}}
 return L.sort((x,y)=>x[4][0]<y[4][0]?1:x[4][0]>y[4][0]?-1:x[1]<y[1]?1:-1).slice(0,12)
}
const hotNearLoad=(t,done)=>{
 const key=t+HOT.sgk,L=HOT.sg;if(!L.length||HOT.near[key]||Date.now()-(HOT.ask[key]||0)<30000)return;HOT.ask[key]=Date.now();
 const day=new Date(Date.now()-60*864e5+324e5).toISOString().slice(2,10).replace(/-/g,'.'),h=TYPE[t][1];
 Promise.all(L.map(async c=>{const [a,m]=await Promise.all([file(h+c),file('m'+h+c)]);return {c,a,m}})).then(G=>{
  if(G.some(x=>!x.a?.d||!x.m?.d))throw 0;const tiny=t==='apt'?30:0;
  HOT.near[key]={jeon:hotPick(G,false,day,tiny),wol:hotPick(G,true,day,tiny)};done()
 }).catch(()=>{if(HOT.near[key])return;HOT.near[key]={bad:1};setTimeout(()=>{delete HOT.near[key]},3e4);if(hotNear(HOT.at)){HOT.at=HOT.from||'전국';done()}})
};
// 자료를 한 번만 청하고, 받으면 알린다. 못 받으면 30초 뒤에 다시 청할 수 있다.
const hotLoad=(t,done)=>{if(HOT.by[t]||Date.now()-(HOT.ask[t]||0)<30000)return;HOT.ask[t]=Date.now();file('hot'+TYPE[t][1]).then(d=>{if(!d?.d?.['전국']||typeof d.upd!=='string')return;HOT.by[t]=d;done()}).catch(()=>{})};
const hotList=(k,t,at,n)=>{const wol=k==='wol',day=s=>s.split('.').slice(1).map(Number).join('.');return '<ol>'+hotRows(k,t,at).slice(0,n).map((r,i)=>'<li><button type="button" data-rentone="hot:'+k+':'+esc(at)+':'+i+':'+t+'"><b>'+esc(title(r[2]))+'</b><small>'+esc(((n=>n===at?'':n.startsWith(at+' ')?n.slice(at.length+1):hotNear(at)?n.slice(n.indexOf(' ')+1):n)(sgName(r[0]))+' '+(r[2][0]||'')).trim())+'</small><em>'+(wol?won(r[4][2])+' <span class="nb">/ 월 '+won(r[4][3])+'</span>':won(r[4][2]))+'</em><small>전용 '+sqm(+r[3].toFixed(1))+' · '+day(r[4][0])+' 계약</small></button></li>').join('')+'</ol>'};
const hotNone='이 지역에는 최근 새로 신고된 계약이 없어요.',hotSrc=d=>'<small class="hsSrc">이미 계약된 값 · 갱신 뺀 새 계약 · 국토교통부 '+day4(d.upd)+'</small>';
const hotAt=()=>hotNear(HOT.at)||(hotData('apt')||hotData(HOT.t))?.d[HOT.at]?HOT.at:'전국';
const hotBody=k=>{
 const d=hotData(HOT.t),base=hotData('apt')||d,at=hotAt(),wait=!d||hotNear(at)&&!HOT.near[HOT.t+HOT.sgk],L=hotRows(k,HOT.t,at);
 return '<div class="rankTop"><h2>최근 '+KIND[k]+' 시세</h2><label><span class="srOnly">지역</span><select data-renthot-at>'+(HOT.sgn?[HOT.sgn]:[]).concat(Object.keys(base.d).sort((a,b)=>(b==='전국')-(a==='전국')||a.localeCompare(b,'ko'))).map(n=>'<option'+(n===at?' selected':'')+'>'+esc(n)+'</option>').join('')+'</select></label></div>'+
  '<div class="hotSeg" role="group" aria-label="집 종류">'+Object.entries(TYPE).map(([t,[n]])=>'<button type="button" data-renthot-t="'+t+'" aria-pressed="'+(t===HOT.t)+'">'+n+'</button>').join('')+'</div>'+
  (wait?'<p class="nt rankWait hsWait">불러오는 중이에요.</p>':hotSrc(d)+(L.length?hotList(k,HOT.t,at,HOT.all?12:4):'<p class="nt">'+hotNone+'</p>')+
  (L.length>4&&!HOT.all?'<button type="button" class="hsAll" data-renthot-all>'+KIND[k]+' 계약 더 보기</button>':''))
};
const hotReady=()=>!!(hotData('apt')||hotData(HOT.t)),hotDraw=()=>document.querySelectorAll('[data-renthot]').forEach(e=>{e.innerHTML=hotReady()?hotBody(e.dataset.renthot):'';e.hidden=!hotReady()});
const hotDrawAll=()=>{hotDraw();window.X_hMiniRe?.();window.X_bigRe?.()};
// 전세와 월세의 작은 지도에 찍을 계약: 아래 목록에 보이는 것과 같은 곳, 같은 값.
window.X_rentPins=()=>{const e=document.querySelector('#p-apt [data-renthot]'),k=e?.dataset.renthot;if(!k||!hotReady())return null;const at=hotAt();return {at,near:hotNear(at)?HOT.t:'',kind:KIND[k],L:hotRows(k,HOT.t,at).slice(0,HOT.all?12:4).map((r,i)=>({id:'hot:'+k+':'+at+':'+i+':'+HOT.t,sg:r[0],ref:r[1],name:title(r[2]),pt:k==='wol'?won(r[4][2])+' / 월 '+won(r[4][3]):won(r[4][2])}))}};
window.X_rentHot=(k,sd='')=>{
 // 매매 목록이나 홈에서 고른 지역이 바뀌면 그 지역부터 보인다.
 const P=window.X_pickSg?.(),near=P?.sg||[],key=near.join(),nm=near.length===1?sgName(near[0]):P?.name||'';
 if(HOT.from!==sd||HOT.sgk!==key||HOT.sgn!==nm){const moved=HOT.sgk&&HOT.sgk!==key;HOT.from=sd;HOT.sg=near;HOT.sgk=key;HOT.sgn=nm;HOT.at=nm&&(!P.off||moved)?nm:sd||'전국';HOT.all=0}
 hotNearLoad(HOT.t,hotDrawAll);
 hotLoad('apt',hotDrawAll);if(HOT.t!=='apt')hotLoad(HOT.t,hotDrawAll);
 return '<section class="rankBox homeSale rentHot" data-renthot="'+k+'"'+(hotReady()?'':' hidden')+'>'+(hotReady()?hotBody(k):'')+'</section>'
};
// 큰 지도에 찍을 전세와 월세: 단지 번호마다 면적별 가장 최근 새 계약. 임대 전용 단지와 유난히 싼 계약은 뺀다. 받는 중이면 null, 받지 못했으면 false.
const RMAP=new Map();
window.X_rentMap=(k,t,sgs)=>{
 if(!KIND[k]||!TYPE[t]||!sgs?.length)return false;const L=[...new Set(sgs.map(String))].sort().slice(0,6),key=[k,t,...L].join();
 if(RMAP.has(key))return RMAP.get(key);RMAP.set(key,null);
 gather(L,TYPE[t][1],k==='wol').then(got=>{
  const M=new Map(),{hits}=collect(got.filter(x=>x.d),{lo:0,hi:1e9,dep:Infinity,left:Infinity},k==='wol');
  for(const h of hits)if(!h.set)M.has(h.ref)?M.get(h.ref).push(h):M.set(h.ref,[h]);
  M.upd=got.map(x=>x.d?.upd).filter(Boolean).sort()[0]||'';RMAP.set(key,M)
 }).catch(()=>{RMAP.set(key,false);setTimeout(()=>RMAP.delete(key),2e4)}).finally(()=>window.X_rentMapOn?.());
 return null
};
window.X_rentType=()=>TYPE[HOT.t][0];
// 전세나 월세를 보던 사람이 검색을 열면 아무 말도 적기 전에는 매매 대신 이 계약을 보인다.
window.X_rentFind=(k,sd,t)=>{
 if(!KIND[k]||!TYPE[t])return '';hotLoad(t,()=>window.X_finderHot?.());const d=hotData(t);if(!d)return '';
 const at=d.d[sd]?sd:'전국',L=hotRows(k,t,at);
 return '<section class="rankBox homeSale rentFindHot"><h3>'+(at==='전국'?'':esc(at)+'에서 ')+'최근 '+TYPE[t][0]+' '+KIND[k]+' 시세</h3>'+hotSrc(d)+(L.length?hotList(k,t,at,12):'<p class="nt">'+hotNone+'</p>')+'</section>'
};
document.addEventListener('change',e=>{const s=e.target.closest?.('[data-renthot-at]');if(!s)return;HOT.at=s.value;HOT.all=0;if(hotNear(s.value))hotNearLoad(HOT.t,hotDrawAll);else{HOT.from=s.value;window.X_estSet?.(s.value)}hotDrawAll();document.querySelector('[data-renthot-at]')?.focus({preventScroll:true})});
document.addEventListener('click',e=>{
 const b=e.target.closest?.('[data-renthot-all],[data-renthot-t]');if(!b)return;
 if(!b.dataset.renthotT){HOT.all=1;hotDrawAll();document.querySelector('.rentHot li:nth-child(5) button')?.focus({preventScroll:true});return}
 HOT.t=b.dataset.renthotT;HOT.all=0;hotLoad(HOT.t,hotDrawAll);if(hotNear(HOT.at))hotNearLoad(HOT.t,hotDrawAll);hotDrawAll();
 // 아직 찾은 적이 없으면 고른 집 종류를 찾기 화면에도 그대로 둔다.
 if(!dlg&&!one){load();if(!S.sg.length&&S.type!==HOT.t){S.type=HOT.t;save()}}
 document.querySelector('[data-renthot-t="'+HOT.t+'"]')?.focus({preventScroll:true})
});
// 아래 찜 탭. 매매 찜이 없으면(open) 전세와 월세 찜을 바로 펼친다.
window.X_rentFavs=open=>{
 const m=list(stored().favs).filter(f=>!f.x&&Array.isArray(f.last)).sort((a,b)=>b.at-a.at),L=[...m,...peerFavs().filter(f=>!m.some(x=>x.id===f.id))];if(!L.length)return '';
 if(open===2)return L.length;
 if(open===3)return L.filter(f=>f.k!=='wol'&&f.last[2]>0).slice(0,20).map(f=>({n:title(f.name),dep:f.last[2],ar:f.ar}));
 if(!open)return '<button type="button" class="x-fd-it" data-rentgo="fav"><b>전세와 월세 찜 '+L.length+'곳</b><small>'+esc(L.slice(0,3).map(f=>title(f.name)).join(', '))+'</small></button>';
 return '<section class="rentTop">'+L.slice(0,10).map(f=>'<button type="button" data-rentone="fav:'+esc(f.id)+'"><span><b>'+esc(title(f.name))+'</b><small>'+(f.who?esc(f.who)+'님 찜 · ':'')+esc(KIND[f.k]+' · 전용 '+sqm(f.ar)+'\u00a0· '+day4(f.last[0])+'\u00a0계약')+'</small></span><strong>'+(f.k==='wol'?won(f.last[2])+'<br>월세 '+won(f.last[3]):won(f.last[2]))+'</strong></button>').join('')+'<button type="button" class="all" data-rentgo="fav"'+(L.length>1?' data-rentcmp>찜한 집 비교하기':'>찜한 집 보기')+'</button><p>국토교통부에 신고된, 이미 끝난 계약이에요.</p></section>'
};
document.addEventListener('click',e=>{const o=e.target.closest?.('[data-rentone]')?.dataset.rentone;if(!o)return;
 if(!dlg)load();const [k,...x]=o.split(':'),h=k==='news'?NEWS[x[0]]?.L[+x[1]]?.h:k==='fav'?anyFav(x.join(':')):k==='hot'?(r=>r&&{k:x[0],type:x[3],c:r[0],ref:r[1],name:r[2],ar:r[3],last:r[4]})(hotRows(x[0],x[3],x[1])[+x[2]]):S.top?.[k]?.L?.[+x[0]];if(h)openOne(k==='fav'||k==='news'||k==='hot'?h:{...h,k})});
document.addEventListener('click',e=>{const b=e.target.closest?.('[data-rentgo]');if(!b)return;if('rentcmp' in b.dataset)view.cmp='1';if(b.dataset.rentph&&!dlg)view.ph=b.dataset.rentph;if(b.dataset.rentat&&!dlg){load();S.at=+b.dataset.rentat;save()}window.openRent(b.dataset.rentgo,b.dataset.rentkind)})
})();
