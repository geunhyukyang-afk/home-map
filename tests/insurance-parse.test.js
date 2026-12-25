// 붙여넣은 보험 글 읽기·합치기 시험. 개인 보험 자료가 아닌 지어낸 예시만 쓴다.
// 실행: node --test tests/insurance-parse.test.js
const test = require('node:test'), A = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const I = require('../app/insurance.js');
const html = fs.readFileSync(path.join(__dirname, '../app/index.html'), 'utf8');

test('한 줄씩 적은 글: 보험사·상품명·월 보험료·납입 회차·갱신·보장', () => {
  const text = [
    '메리츠화재 (무) 예시 어린이보험2101 월 195,570원 72/360회 비갱신',
    '암 5,000만, 뇌졸중 3,000만, 급성심근경색 3,000만',
    '',
    '라이나손해보험 (무) Chubb 예시 치아보험1801 월 25,380원 108/108회 갱신형',
    '크라운 10만, 레진 5만'
  ].join('\n');
  const P = I.parseText(text);
  A.equal(P.length, 2);
  A.deepEqual([P[0].co, P[0].nm, P[0].mo, P[0].paid, P[0].tot, P[0].renew], ['메리츠화재', '예시 어린이보험2101', 195570, 72, 360, '비갱신']);
  A.deepEqual(I.covItems(P[0]).map(x => [x[0], x[1]]), [['암', 5000], ['뇌졸중', 3000], ['급성심근경색', 3000]]);
  A.deepEqual([P[1].co, P[1].nm, P[1].mo, P[1].paid, P[1].tot, P[1].renew], ['라이나손해보험', 'Chubb 예시 치아보험1801', 25380, 108, 108, '갱신형']);
  A.deepEqual(I.covItems(P[1]).map(x => [x[0], x[1]]), [['크라운', 10], ['레진', 5]]);
});

test('이름표를 붙인 글: 보험사: / 상품명: / 월 보험료: / 보장 항목:', () => {
  const text = [
    '보험사: 삼성화재', '상품명: 무배당 예시 실손의료비보험', '월 보험료: 20,230원', '납입: 72/360회', '갱신 여부: 갱신형', '보장 항목: 질병 입원 5,000만, 외래 25만, 처방조제 5만',
    '', '보험사: 현대해상', '상품명: 다이렉트 예시 운전자보험', '월 보험료: 12,000원', '갱신 여부: 갱신형', '보장 항목: 교통사고처리지원금 2억, 변호사선임 5,000만'
  ].join('\n');
  const P = I.parseText(text);
  A.equal(P.length, 2);
  A.deepEqual([P[0].co, P[0].nm, P[0].mo, P[0].paid, P[0].tot, P[0].renew], ['삼성화재', '예시 실손의료비보험', 20230, 72, 360, '갱신형']);
  A.deepEqual(I.covItems(P[0]).map(x => [x[0], x[1]]), [['질병 입원', 5000], ['외래', 25], ['처방조제', 5]]);
  A.deepEqual([P[1].co, P[1].nm, P[1].mo], ['현대해상', '다이렉트 예시 운전자보험', 12000]);
  A.deepEqual(I.covItems(P[1]).map(x => [x[0], x[1]]), [['교통사고처리지원금', 20000], ['변호사선임', 5000]]);
});

test('표 한 줄에 한 보험: 기간·갱신·괄호 속 보장까지', () => {
  const text = [
    '| 보험사 · 상품명 | 월 보험료 | 납입 · 보장 기간 | 갱신 여부 | 핵심 보장 |',
    '| --- | ---: | --- | --- | --- |',
    '| 가나화재 `(무) 예시 암보험2001` (해지환급금미지급형) | **55,000원** | 24/120회 · 매월 5일 (`~2041.01.14`) · 보장 `~2095.01.14` | 비갱신 위주 | 암 5,000만(유사암 1,000만) · 뇌졸중 3,000만/뇌혈관 1,000만 · 가족일배책 1억 |',
    '| 다라생명 `(무) 예시 실손보험` | **15,000원** | 보장 최대 15년 (`2021.01.14 ~ 2036.01.14`) | 갱신형 | 질병 입원 5,000만 · 외래 25만 |'
  ].join('\n');
  const P = I.parseText(text);
  A.equal(P.length, 2);
  A.deepEqual([P[0].co, P[0].nm, P[0].mo, P[0].paid, P[0].tot], ['가나화재', '예시 암보험2001', 55000, 24, 120]);
  A.deepEqual([P[0].payEnd, P[0].covEnd], ['2041.01.14', '2095.01.14']);
  A.ok(/비갱신/.test(P[0].renew));
  A.deepEqual(I.covItems(P[0]).map(x => [x[0], x[1]]), [['암', 5000], ['유사암', 1000], ['뇌졸중', 3000], ['뇌혈관', 1000], ['가족일배책', 10000]]);
  A.deepEqual([P[1].co, P[1].nm, P[1].mo, P[1].renew, P[1].covEnd], ['다라생명', '예시 실손보험', 15000, '갱신형', '2036.01.14']);
  A.deepEqual(I.covItems(P[1]).map(x => [x[0], x[1]]), [['질병 입원', 5000], ['외래', 25]]);
});

test('금액 읽기: 만·억·천만과 연간 금액 구분', () => {
  A.equal(I.amountToMan('5,000만'), 5000);
  A.equal(I.amountToMan('1억 2,000만'), 12000);
  A.equal(I.amountToMan('3천만'), 3000);
  A.equal(I.amountToMan('1.5억'), 15000);
  A.equal(I.amountToMan('많이'), null);
  A.equal(I.findMonthly('연 1,200,000원'), null);         // 연간 금액은 월 보험료로 쓰지 않는다
  A.equal(I.findMonthly('월 19만 원'), 190000);
  A.equal(I.findMonthly('월 보험료 195,570원'), 195570);
});

test('못 읽은 칸은 비워 둔다 (추측하지 않는다)', () => {
  const P = I.parseText('삼성화재 예시 실손보험\n갱신형');
  A.equal(P.length, 1);
  A.equal(P[0].co, '삼성화재');
  A.equal(P[0].mo, null);       // 보험료가 없으면 null
  A.equal(P[0].paid, null);
  A.deepEqual(P[0].g, []);
  const Q = I.parseText('보험료 30,000원\n갱신형');   // 회사도 상품명도 없으면 건으로 만들지 않는다
  A.equal(Q.length, 0);
});

test('같은 보험을 두 번 넣으면 한 건으로 묶는다', () => {
  const a = I.parseText('메리츠화재 예시 어린이보험2101 월 100,000원 12/360회 비갱신\n암 3,000만');
  const b = I.parseText('메리츠화재 예시 어린이보험2101 월 195,570원\n뇌졸중 3,000만');
  const M = I.mergePolicies(a, b);
  A.equal(M.length, 1);
  A.equal(M[0].mo, 195570);           // 새로 읽은 값으로 채운다
  A.equal(M[0].paid, 12);             // 새 글에 없으면 앞의 값을 지킨다
  A.deepEqual(I.covItems(M[0]).map(x => x[0]), ['암', '뇌졸중']);
});

test('사용자가 고친 목록을 저장 목록으로: 날짜처럼 안 고친 칸은 이어 받는다', () => {
  const base = I.parseText('가나화재 예시 암보험2001 월 55,000원 24/120회\n보장 `~2095.01.14`\n암 5,000만');
  base[0].payEnd = '2041.01.14';
  const edited = [{ co: '가나화재', nm: '예시 암보험2001 (고침)', mo: 56000, paid: 24, tot: 120, renew: '', g: [['보장', [['암', 5000, '']]]] }];
  const out = I.applyEdits(base, edited);
  A.equal(out.length, 1);
  A.equal(out[0].mo, 56000);
  A.equal(out[0].payEnd, '2041.01.14');
  A.equal(out[0].covEnd, '2095.01.14');
  A.equal(I.applyEdits(base, []).length, 0);   // 다 빼면 빈 목록
});

test('보상 항목 글 다시 읽기: 편집 칸에 적은 글', () => {
  const c = I.parseCoverage('암 5,000만 · 뇌졸중 3,000만 · 가족일배책 1억');
  A.deepEqual(c.map(x => [x[0], x[1]]), [['암', 5000], ['뇌졸중', 3000], ['가족일배책', 10000]]);
  const p = { g: [['보장', c]] };
  A.equal(I.coverageText(p), '암 5,000만 · 뇌졸중 3,000만 · 가족일배책 1억');
  A.deepEqual(I.parseCoverage(I.coverageText(p)).map(x => [x[0], x[1]]), c.map(x => [x[0], x[1]]));
});

test('사진에서 읽은 글의 민감한 번호는 가린다', () => {
  const m = I.maskSensitive('주민 900101-1234567 폰 010-1234-5678 계좌 110-123-456789 날짜 2021-01-14');
  A.ok(!/1234567/.test(m)); A.ok(!/5678/.test(m)); A.ok(!/456789/.test(m));
  A.ok(m.includes('2021-01-14'));  // 날짜는 그대로
});

test('화면에 보험 입력칸이 이어져 있다', () => {
  A.ok(html.includes('<script src="insurance.js"></script>'));
  A.ok(html.includes('주민번호·계좌·연락처는 가리고 올려 주세요'));
  A.ok(html.includes('대출 심사 기준·금융 자문이 아닌 단순 참고용이며, 실제 약관 확인이 필요해요.'));
  A.ok(html.includes('data-inssave'));
  A.ok(html.includes('accept="image/*" multiple'));
  A.ok(html.includes('data-miskip'));
  A.ok(html.includes("miTag ${tag==='필수'?'req':'opt'}"));
  A.ok(html.includes("class=\"miSkip\" data-miskip"));
  A.ok(/id="insText"[^>]*>/.test(html));
});

test('Firestore 저장: 배열 안의 배열(g)을 JSON 글자로 바꾸고, 구 형식·새 형식 모두 읽는다', () => {
  const P = I.parseText('메리츠화재 예시 어린이보험2101 월 100,000원 12/360회 비갱신\n암 5,000만 · 뇌졸중 3,000만');
  const ins = { '나': { pol: P }, at: 1 };
  A.ok(Array.isArray(P[0].g[0][1][0]), '화면이 쓰는 모양은 배열 안의 배열이다');
  const st = I.toStore(ins);
  // Firestore가 거부하는 배열 안의 배열이 하나도 없어야 한다
  const nested = (v) => Array.isArray(v) ? (v.some(Array.isArray) || v.some(nested)) : (v && typeof v === 'object' ? Object.values(v).some(nested) : false);
  A.equal(nested(st), false);
  A.equal(typeof st['나'].pol[0].g, 'string');
  A.ok(st['나'].pol[0].g.includes('암'));
  // 저장 → 다시 읽기 왕복
  const back = I.fromStore(st);
  A.deepEqual(I.covItems(back['나'].pol[0]).map(x => [x[0], x[1]]), [['암', 5000], ['뇌졸중', 3000]]);
  A.equal(I.coverageText(back['나'].pol[0]), '암 5,000만 · 뇌졸중 3,000만');
  // 예전에 저장된 구 형식(배열 안의 배열)도 그대로 읽는다
  const old = I.fromStore({ '나': { pol: [{ co: '메리츠화재', nm: '예시', g: P[0].g }] } });
  A.deepEqual(I.covItems(old['나'].pol[0]).map(x => [x[0], x[1]]), [['암', 5000], ['뇌졸중', 3000]]);
  // g가 JSON 글자로만 저장된 자료도 읽는다
  A.deepEqual(I.covItems({ g: st['나'].pol[0].g }).map(x => x[0]), ['암', '뇌졸중']);
  A.ok(html.includes('.set(H.toStore(cur))'), 'Firestore에는 배열 안의 배열을 뺀 사본을 보낸다');
  A.ok(html.includes('H.fromStore(raw)') && html.includes('window.HCIns.fromStore(raw)') && html.includes('window.HCIns.fromStore(j.ins)'));
});

test('보장 칸: 콜론과 값이 함께 있는 자료 줄은 표 머리줄로 버리지 않는다', () => {
  const row = '보험사: 메리츠화재 | 상품명: 예시 어린이보험 | 월 보험료: 20,000원 | 납입: 72/360회 | 갱신 여부: 비갱신 | 보장: 암 5,000만, 뇌졸중 3,000만';
  const P = I.parseText([
    '| 보험사 | 상품명 | 월 보험료 | 보장 | 갱신 여부 |',
    '| --- | --- | --- | --- | --- |',
    row
  ].join('\n'));
  A.equal(P.length, 1);
  A.equal(P[0].co, '메리츠화재');
  A.equal(P[0].nm, '예시 어린이보험');
  A.equal(P[0].mo, 20000);
  A.equal(P[0].paid, 72); A.equal(P[0].tot, 360);
  A.equal(P[0].renew, '비갱신');
  A.deepEqual(I.covItems(P[0]).map(x => [x[0], x[1]]), [['암', 5000], ['뇌졸중', 3000]]);
});

test('보장 항목 이름: / 와 () 안의 글자를 자르지 않는다', () => {
  const c = I.parseCoverage('골드/간접충전 3,000만 · 도수/충격파/증식 500만 · 비급여MRI/MRA 1,000만 · 수술비(1~7종) 3,000만 · 입원일당(1일) 3만');
  A.deepEqual(c.map(x => [x[0], x[1]]), [
    ['골드/간접충전', 3000], ['도수/충격파/증식', 500], ['비급여MRI/MRA', 1000], ['수술비(1~7종)', 3000], ['입원일당(1일)', 3]
  ]);
  // 금액 뒤에 바로 붙은 ( 와 / 는 여전히 다음 항목의 시작이다
  A.deepEqual(I.parseCoverage('암 5,000만(유사암 1,000만) · 뇌졸중 3,000만/뇌혈관 1,000만').map(x => [x[0], x[1]]),
    [['암', 5000], ['유사암', 1000], ['뇌졸중', 3000], ['뇌혈관', 1000]]);
});

test('저장할 때 보장 칸을 고치지 않았으면 읽어 둔 보장을 지킨다', () => {
  const P = I.parseText('메리츠화재 예시 어린이보험2101 월 100,000원\n암 5,000만 · 뇌졸중 3,000만');
  const def = I.coverageText(P[0]);
  // 붙여넣기로 읽은 보험은 아직 저장 목록에 없다 → 기본값 그대로면 초안의 보장을 살린다
  A.deepEqual(I.savedCoverage(def, def, P[0]), P[0].g);
  A.deepEqual(I.savedCoverage('', def, P[0]), [], '사용자가 다 지웠으면 비운다');
  A.deepEqual(I.savedCoverage('암 6,000만', def, P[0]), [['보장', [['암', 6000, '']]]], '고친 글은 다시 읽는다');
  A.deepEqual(I.savedCoverage(def, def, null), [['보장', [['암', 5000, ''], ['뇌졸중', 3000, '']]]], '초안이 없으면 기본값 글에서 읽는다');
  A.ok(html.includes('H.savedCoverage(covTxt,covEl?.defaultValue,src)'));
});

test('보장 입력 칸은 화면에 보인다(전역 textarea 숨김을 덮는다)', () => {
  A.ok(html.includes('.insList .insPf textarea,html[data-design] body main #usv .myInfo .insPf textarea{display:block'));
});

test('다크모드 캡처: 평균 밝기 120 미만이면 반전·흑백 대비 보정 (어두운 바탕의 밝은 글 → 흰 바탕의 검은 글)', () => {
  A.equal(I.DARK_AVG, 120);
  A.ok(I.luma(0, 0, 0) < 1 && I.luma(255, 255, 255) > 254);
  // 어두운 바탕(20)은 밝게, 밝은 글자(235)는 어둡게 뒤집히고 대비가 커진다
  A.ok(I.invertLevel(20) > 220 && I.invertLevel(235) < 30);
  A.ok(I.invertLevel(20) - I.invertLevel(235) > 235 - 20);
  A.ok(/다크모드 캡처/.test(html) === false);
  A.equal(typeof I.prepForOcr, 'function');
  A.equal(typeof I.readImage, 'function');
});

test('내 보험 입력 초안: 입력할 때마다 hc-ins-draft에 임시 저장하고, 확인 후 저장에 성공하면 비운다', () => {
  A.ok(html.includes("INS_DRAFT_KEY='hc-ins-draft'"));
  A.ok(html.includes('function insPersist()') && html.includes('function insRestore()'));
  A.ok(html.includes('insPaint();insPersist()'));
  A.ok(html.includes('if(!INSD.text&&!dirty){store.set(INS_DRAFT_KEY,null);return}'));
  A.ok(html.includes('아직 저장하지 않은 내용을 불러왔어요'));
  // insSave 성공 뒤 초안을 지운다
  A.ok(html.includes("INSD.draft=null;INSD.text='';INSD.status='';INSD.fresh=false;\n  try{store.set(INS_DRAFT_KEY,null)}catch(e){}"));
});
