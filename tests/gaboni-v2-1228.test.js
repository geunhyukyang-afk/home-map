// 가보니 2차 개편: 청약가점 2026 정책 반영 · 대출 최대치/방 공제 폭포수
// 실행: node --test tests/gaboni-v2-1228.test.js
const test = require('node:test'), A = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const html = fs.readFileSync(path.join(__dirname, '../app/index.html'), 'utf8');
const rules = fs.readFileSync(path.join(__dirname, '../app/rules.js'), 'utf8');
const S = require('../app/sub-score.js');

test('청약가점: 무주택 기간을 프로필 날짜로 자동 기산하고 사유를 한 줄로 적는다', () => {
  const src = html.slice(html.indexOf('function subAuto(w){'), html.indexOf('const subNhVal='));
  A.ok(src.includes('noHouseInfo') && src.includes('ourDates.values().reg'), '생년월일·혼인신고일·무주택 여부로 계산');
  A.ok(src.includes('familyBase') && src.includes('kidsOf()'), '배우자·함께 사는 미성년 자녀 자동 몫');
  A.ok(html.includes('(${nh.start})부터 ${Math.floor(nh.months/12)}년 ${nh.months%12}개월 → ${nh.pts}점'), '기산일 사유 표시');
  A.ok(html.includes('만 30세가 되는 날'), '만 30세 기산 안내');
  A.ok(html.includes('2026.11.24 시행') && !html.includes('제10조 제6항(2026.11.24 시행)'), '부양가족 개정 시행일과 미성년 시행일을 구분');
  A.ok(html.includes('(2024.07.01 시행)'), '미성년 가입기간 개정 시행일 정정');
  // 1994-11-04생 미혼 무주택: 만 30세 2024-11-04부터 2026-12-28까지 25개월 → 6점
  A.equal(S.noHouseInfo({ birth: '1994-11-04', asOf: '2026-12-28' }).pts, 6);
});

test('청약가점: 결과에 민영 일반공급 1순위 전용·유주택 가점제 제외(추첨제)를 밝힌다', () => {
  A.ok(html.includes('84점 가점은 민영주택 일반공급 1순위 가점제에서만 쓰는 점수예요. 공공분양(국민주택) 일반공급은 순위제, 특별공급은 별도 기준이에요.'));
  A.ok(html.includes('가점제 대상 아님(추첨제)'));
  A.ok(html.includes('1주택 소유 세대이거나 최근 2년 안에 가점제로 당첨된 세대는'));
  A.ok(html.includes("const owned=s.owned===true||+s.nh===-1;"));
  A.ok(html.includes('subSel(\'nh\',\'무주택 기간\'') && html.includes("subNhVal(nh)"));
});

test('청약가점: 민영 1순위 예치금(별표2)을 사는 곳·면적별로 비교한다', () => {
  const src = html.slice(html.indexOf('function subDepositHTML('), html.indexOf('function acctSum('));
  A.ok(src.includes('[85,[300,250,200]]') && src.includes('[102,[600,400,300]]') && src.includes('[135,[1000,700,400]]') && src.includes('[9999,[1500,1000,500]]'));
  A.ok(src.includes('서울') && src.includes('부산') && src.includes('그 밖 광역시'));
  A.ok(src.includes('충족') && src.includes('만 부족'));
  A.ok(html.includes('민영 1순위 예치금 기준 (별표2)'));
  A.ok(html.includes('수도권 1년, 수도권 외 6개월, 투기과열·청약과열지역 2년'));
});

test('청약가점: 예상 공공 인정액은 순차납입·미성년 60회 상한으로 자르고, 가입월을 바꾸면 가점 카드를 바로 다시 그린다', () => {
  A.ok(html.includes("acctCountCap?.(ym,birth,now),r=window.HCSubScore?.acctEstimate?.(ah?.cnt,ah?.mo,cap)"));
  A.ok(html.includes('납입 횟수는 순차납입횟수·미성년 60회 한도로'));
  A.ok(html.includes('function subJoinSync(ym)') && html.includes("const so=document.getElementById('subOut');if(so)so.innerHTML=subOut()"));
  A.ok(html.includes("const j=e.target.closest?.('[data-bookjoin]');if(!j)return;\n const o=document.getElementById('acctJoin');if(o)o.innerHTML=acctJoinHTML(j.value);subJoinSync(j.value)"));
});

test('청약가점: 신생아 특별공급(민영 10%·국민 15%, 추첨) 카드와 특공-가점 구분', () => {
  A.ok(html.includes('신생아 특별공급 (민영 10%·국민 15%, 추첨)'));
  A.ok(html.includes('가점 84점과 별개(별도 순위·추첨)'));
  A.ok(html.includes('2세 미만 자녀(태아·입양 포함)') && html.includes('무주택세대구성원'));
});

test('방 공제 기준: 주택임대차보호법 시행령 제10조(2026-07-01 시행) 시·군별 금액', () => {
  A.ok(rules.includes("room:{name:'방 공제(소액임차인이 먼저 받는 돈)',v:{seoul:5500,crowd:4800,metro:2800,rest:2500}"));
  A.ok(rules.includes("from:'2026-07-01',law:'주택임대차보호법 시행령 제10조'"));
  A.ok(rules.includes('용인·화성·김포 4,800만'));
  A.ok(html.includes('const siteCut=') && html.includes('siteCut(b)-siteCut(a)'));
  A.ok(html.includes('과밀억제권역·용인·화성·김포 기준'));
});

test('대출 최대치: 지역 원래 최대치 → − 방 공제 → 연봉 기준(DSR) → 최종 최대 대출 폭포수', () => {
  for (const t of ['① 지역 원래 최대치', '② − 방 공제', '③ 연봉 기준 상환 한도(DSR)', '④ 최종 최대 대출', '시·군별 자동'])
    A.ok(html.includes(t), t);
  const src = html.slice(html.indexOf('function mixBase(full){'), html.indexOf('// 결혼 전인 두 사람은'));
  A.ok(src.includes('capAmt') && src.includes('afterCut') && src.includes('dsr=/소득/.test(by)?rawLim:null'));
  A.ok(src.includes('cut=multiCut?cutList[0]:o.cut||0') && src.includes('cutRange'));
  A.ok(html.includes("ps.push('방 공제 '+kr(cut)+'을 빼고')") && html.includes("ps.push('연봉으로 갚을 수 있는 만큼(DSR)을 비교해')"), '사유 한 줄');
  A.ok(html.includes("' 최대 '+top+'%('+kr(lim)+')까지예요.'"), '방공제 사유 문장');
});

test('대출 % 막대: 원래 최대치까지 보여 주고 빌린 구간·제한 구간을 함께 그린다', () => {
  const bar = html.slice(html.indexOf('function mixBar(B,o){'), html.indexOf('const mixSay='));
  A.ok(bar.includes('min="0" max="${full}"') && bar.includes('class="mixGauge"'));
  A.ok(bar.includes('class="gF"') && bar.includes('class="gC"'), '채운 구간과 회색 제한 구간');
  A.ok(bar.includes("'<b class=\"gL\">제한 '+B.top+'%</b>") && bar.includes('원래 최대 ${B.L}%'));
  A.ok(bar.includes("if(v&&!T.includes(v))T.push(v)"), '지금 퍼센트와 같은 버튼이 항상 눌림 상태');
  A.ok(html.includes("let v=+el.value;if(v>MIXB.top){v=MIXB.top;el.value=v}"), '제한을 넘는 값은 잘라 낸다');
  A.ok(html.includes("const st=box.querySelector('.mixStat');if(st)st.innerHTML=mixStat({},noIncome()&&!CASHONLY,MIXB,v)"), '막대를 움직이면 금액·필요한 돈도 함께 바뀐다');
  A.ok(html.includes("const g=box.querySelector('.mixGauge .gF')"), '채운 구간 길이도 함께 바뀐다');
});

test('대출 금액 라벨 모순 제거 · 남는 돈 표기 · 홈 셈 정리', () => {
  A.ok(html.includes("row('대출 금액'+(amt&&pct<B.top?' <small>KB시세의 '+pct+'%</small>':''),amt?kr(amt):'0원')"));
  A.equal(html.includes("(B.kept?'방 공제 빼기 전':'방 공제 '+kr(B.cut)+' 뺌')"), false, '퍼센트로 고른 대출 금액에 방 공제 뺌 라벨이 붙지 않는다');
  A.ok(html.includes("(left>0?row('남겨 둔 여유',kr(left)):'')"));
  A.equal(html.includes("row('남는 돈','− '+kr(left))"), false);
});
