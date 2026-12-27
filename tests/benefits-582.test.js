// v105.582 「내 절세·혜택 자동 찾기」: 프로필만으로 9가지 절세·혜택 자동 매칭 · 순위 · 최대 예상 혜택 합계(추정)
// 실행: node --test tests/benefits-581.test.js
const test = require('node:test'), A = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const B = require('../app/benefits.js');
const html = fs.readFileSync(path.join(__dirname, '../app/index.html'), 'utf8');
const sw = fs.readFileSync(path.join(__dirname, '../app/sw.js'), 'utf8');
const src = fs.readFileSync(path.join(__dirname, '../app/benefits.js'), 'utf8');

const byId = r => Object.fromEntries(r.items.map(it => [it.id, it]));

test('분류·상태 딱지·기준 수치(2026년)', () => {
  A.deepEqual(B.CATS, ['전체', '세액공제', '자산·청약', '주거·혼인']);
  A.deepEqual(Object.values(B.STATUS).map(s => s.label), ['해당 가능', '조건 확인 필요', '정보 입력 필요', '해당 안 됨']);
  A.deepEqual(B.ACCOUNTS.map(a => a.name), ['연금저축', 'IRP', '중개형 ISA']);
  A.equal(B.R.pensionLimit, 600);
  A.equal(B.R.irpLimit, 900);
  A.equal(B.R.isaAnnual, 2000);
  A.equal(B.R.isaTotal, 10000);
  A.equal(B.R.youthTaxCap, 200);
  A.equal(B.R.dreamIncome, 7000);
  A.equal(B.R.rentCreditMax, 170);
  A.equal(B.R.jeonseCap, 400);
  A.equal(B.R.marryCredit, 50);
  A.ok(B.ACCOUNTS[2].rows.some(r => /1억/.test(r[1]) && /2,000만/.test(r[1])), 'ISA 연 2,000만·총 1억 원');
  A.ok(B.ACCOUNTS[0].rows.some(r => /600만/.test(r[1])));
});

test('세액공제율: 총급여 5,500만 원 이하 16.5% / 초과 13.2% → 최대 환급 99·79.2 / 148.5·118.8만 원', () => {
  A.equal(B.creditRate(5500), 0.165);
  A.equal(B.creditRate(5501), 0.132);
  A.equal(B.creditRate(3600), 0.165);
  A.equal(B.creditMax(600, 5500), 99);
  A.equal(B.creditMax(600, 5501), 79.2);
  A.equal(B.creditMax(900, 5500), 148.5);
  A.equal(B.creditMax(900, 7000), 118.8);
  A.equal(B.creditMax(300, 4800), 49.5);
  A.equal(B.creditMax(300, 6000), 39.6);
  A.equal(B.fmt(148.5), '148.5');
  A.equal(B.fmt(99), '99');
});

test('A: 만 28세 · 총급여 4,800만 · 무주택 · 월세 · 중소기업 → 8건 해당, 최대 734만 원', () => {
  const r = B.match({ today: '2026-12-27', age: 28, startAge: 27, income: 4800, couple: false, firstHome: 'y', live: '월세', sme: true });
  A.deepEqual(r.summary, { ok: 8, check: 1, need: 0, no: 0, total: 734 });
  const m = byId(r);
  A.equal(m.pension.status, 'ok'); A.equal(m.pension.max, 99);
  A.equal(m.irp.status, 'ok'); A.equal(m.irp.max, 148.5);
  A.equal(m.isa.status, 'ok'); A.equal(m.isa.value, 49.5);
  A.equal(m.youth_tax.status, 'ok'); A.equal(m.youth_tax.max, 200);
  A.equal(m.housing_dream.status, 'ok'); A.equal(m.housing_dream.max, 120);
  A.equal(m.youth_future.status, 'ok'); A.equal(m.youth_future.value, 36, '총급여 3,600 초과 → 일반형 6% = 연 36만 원');
  A.equal(m.hometown.status, 'ok'); A.equal(m.hometown.value, 10, '합계에는 세액공제 10만 원만');
  A.equal(m.housing.status, 'ok'); A.equal(m.housing.max, 170, '월세 17% × 1,000만 원');
  A.equal(m.marriage.status, 'check');
  A.ok(m.marriage.deadlineTag.includes('12/31'), '혼인신고 마감 딱지');
  A.ok(m.pension.deadlineTag.includes('12/31') && m.irp.deadlineTag.includes('12/31') && m.hometown.deadlineTag.includes('12/31'));
  // 정렬: 해당 가능이 먼저, 그 안에서 혜택 큰 순
  A.ok(r.items.findIndex(it => it.status !== 'ok') > r.items.map(it => it.status).lastIndexOf('ok'));
  const oks = r.items.filter(it => it.status === 'ok').map(it => it.max);
  A.deepEqual(oks, oks.slice().sort((a, b) => b - a));
  A.equal(r.items[0].id, 'youth_tax');
  // 연금저축·IRP는 합산 900만 원 한도라 두 번 더하지 않는다
  A.equal(r.summary.total, 148.5 + 49.5 + 200 + 120 + 36 + 10 + 170);
});

test('B: 만 40세 · 총급여 9,000만 · 유주택 · 자가 · 2025년 혼인신고(부부) → 5건 해당, 268.4만 원', () => {
  const r = B.match({ today: '2026-12-27', age: 40, income: 9000, couple: true, firstHome: 'n', live: '자가', sme: false, marriageReg: '2025-05-01' });
  A.deepEqual(r.summary, { ok: 5, check: 1, need: 0, no: 3, total: 268.4 });
  const m = byId(r);
  A.equal(m.pension.max, 79.2); A.equal(m.irp.max, 118.8);
  A.equal(m.isa.value, 39.6);
  A.equal(m.youth_tax.status, 'check', '나이만으로는 안 됨 — 입사 당시 나이 확인 필요');
  A.equal(m.housing_dream.status, 'no');
  A.equal(m.youth_future.status, 'no');
  A.equal(m.housing.status, 'no', '자가 거주');
  A.equal(m.marriage.status, 'ok'); A.equal(m.marriage.max, 100, '부부 100만 원');
  A.equal(m.marriage.deadlineTag, '', '이미 받았으면 마감 딱지 없음');
  A.equal(m.hometown.value, 10);
  A.equal(m.housing_dream.maxLabel.includes('4.5%'), true);
});

test('입력이 비면 지어내지 않고 정보 입력 필요/조건 확인 필요로 태그한다', () => {
  const r = B.match({ today: '2026-12-27' });
  const m = byId(r);
  A.equal(m.pension.status, 'need'); A.equal(m.irp.status, 'need'); A.equal(m.isa.status, 'need');
  A.equal(m.youth_tax.status, 'need'); A.equal(m.housing_dream.status, 'need'); A.equal(m.youth_future.status, 'need');
  A.equal(m.housing.status, 'need');
  A.equal(m.marriage.status, 'check');
  A.equal(m.hometown.status, 'ok', '고향사랑기부는 조건 없이 누구나');
  A.equal(r.summary.ok, 1);
  A.equal(r.summary.total, 10);
});

test('빠른 토글: 중소기업·월세/전세·혼인신고를 켜면 즉시 다시 계산된다', () => {
  const base = { today: '2026-12-27', age: 32, income: 6000, couple: false, firstHome: 'y', live: '', sme: false };
  const r0 = B.match(base);
  A.deepEqual(r0.summary, { ok: 6, check: 1, need: 2, no: 0, total: 324.4 });
  A.deepEqual(r0.profile.toggles, { sme: false, rent: false, married: false });

  const rSme = B.match({ ...base, extra: { sme: true } });
  A.equal(byId(rSme).youth_tax.status, 'ok');
  A.equal(rSme.summary.total, 324.4 + 200);
  A.equal(rSme.profile.toggles.sme, true);
  A.equal(rSme.items[0].id, 'youth_tax', '200만 원으로 1순위');

  const rRent = B.match({ ...base, live: '월세', extra: { rent: true } });
  A.equal(byId(rRent).housing.status, 'ok');
  A.equal(byId(rRent).housing.max, 150, '총급여 5,500 초과 → 15% × 1,000만 원');
  A.equal(rRent.profile.toggles.rent, true);
  A.equal(rRent.summary.ok, 7);

  const rRentUnknown = B.match({ ...base, extra: { rent: true } });
  A.equal(byId(rRentUnknown).housing.status, 'check', '월세/전세 중 뭔지 모르면 조건 확인 필요');

  const rMar = B.match({ ...base, extra: { married: true } });
  A.equal(byId(rMar).marriage.status, 'ok');
  A.equal(byId(rMar).marriage.max, 50);
  A.equal(rMar.summary.total, 324.4 + 50);
  A.equal(rMar.profile.toggles.married, true);

  // 토글을 끄면 프로필 값보다 먼저 적용된다
  const off = B.match({ today: '2026-12-27', age: 28, income: 4800, firstHome: 'y', live: '월세', sme: true, extra: { rent: false } });
  A.equal(byId(off).housing.status, 'need');
});

test('중소기업 청년 소득세 감면: 입사 당시 나이 기준 · 35세 이상도 입사일이 있으면 판단', () => {
  const ok = B.match({ today: '2026-12-27', age: 36, startAge: 33, income: 5000, sme: true });
  A.equal(byId(ok).youth_tax.status, 'ok');
  A.ok(byId(ok).youth_tax.why.includes('입사 당시 33세'));
  const chk = B.match({ today: '2026-12-27', age: 36, income: 5000, sme: true });
  A.equal(byId(chk).youth_tax.status, 'check');
  const no = B.match({ today: '2026-12-27', age: 40, startAge: 38, income: 5000, sme: true });
  A.equal(byId(no).youth_tax.status, 'no');
  const need = B.match({ today: '2026-12-27', age: 28, income: 5000, sme: false });
  A.equal(byId(need).youth_tax.status, 'need');
  A.ok(byId(ok).youth_tax.caution.includes('새 회사에 감면신청서'), '이직 시 재제출 주의');
  A.ok(byId(ok).youth_tax.caution.includes('최초 취업일부터 연속 5년'));
});

test('청년주택드림청약·청년미래적금: 나이·소득·무주택 경계', () => {
  const dream = (x) => byId(B.match({ today: '2026-12-27', age: 25, income: 5000, firstHome: 'y', ...x })).housing_dream;
  A.equal(dream({}).status, 'ok');
  A.equal(dream({ income: 7000 }).status, 'ok');
  A.equal(dream({ income: 7001 }).status, 'no');
  A.equal(dream({ age: 35 }).status, 'no');
  A.equal(dream({ age: 18 }).status, 'no');
  A.equal(dream({ firstHome: 'n' }).status, 'no');
  A.equal(dream({ firstHome: '' }).status, 'need');
  const fut = (x) => byId(B.match({ today: '2026-12-27', age: 25, income: 4800, firstHome: 'y', ...x })).youth_future;
  A.equal(fut({}).status, 'ok'); A.equal(fut({}).value, 36);
  A.equal(fut({ income: 3000, sme: true }).value, 72, '중소기업·3,600 이하 우대형 12%');
  A.equal(fut({ income: 7000 }).status, 'check', '6,000 초과 ~ 7,500 이하 비과세만'); A.equal(fut({ income: 7000 }).max, 0);
  A.equal(fut({ income: 8000 }).status, 'no');
  A.equal(fut({ age: 35 }).status, 'no');
  A.ok(fut({}).caution.includes('최신 공고 확인'), '출시·상세 요건은 최신 공고 확인 필요');
});

test('주거: 월세 17%/15%·전세 소득공제 400만 원 한도·자가/유주택 제외', () => {
  const h = x => byId(B.match({ today: '2026-12-27', age: 28, income: 4800, firstHome: 'y', live: '월세', ...x })).housing;
  A.equal(h({}).status, 'ok'); A.equal(h({}).max, 170);
  A.equal(h({ income: 6000 }).max, 150);
  A.equal(h({ live: '전세' }).status, 'ok'); A.equal(h({ live: '전세' }).max, 60);
  A.ok(h({ live: '전세' }).merit.includes('400만 원'));
  A.equal(h({ income: 8000 }).status, 'ok');
  A.equal(h({ income: 8100 }).status, 'no');
  A.equal(h({ firstHome: 'n' }).status, 'no');
  A.equal(h({ live: '자가' }).status, 'no');
  A.equal(h({ firstHome: '' }).status, 'check', '무주택 세대주 확인 필요');
});

test('혼인세액공제: 2024~2026년 혼인신고 생애 1회 · 부부 최대 100만 원 · 마감 지난 뒤 안내', () => {
  const m = x => byId(B.match({ today: '2026-12-27', age: 30, income: 5000, couple: true, ...x })).marriage;
  A.equal(m({ marriageReg: '2025-05-01' }).status, 'ok'); A.equal(m({ marriageReg: '2025-05-01' }).max, 100);
  A.equal(m({ marriageReg: '2025-05-01', couple: false }).max, 50);
  A.equal(m({ marriageReg: '2023-12-31' }).status, 'no');
  A.equal(m({ marriageReg: '2027-01-02' }).status, 'no');
  A.ok(m({ marriageReg: '2027-01-02' }).why.includes('혼인지원금'));
  A.equal(m({ extra: { married: true } }).status, 'ok');
  A.equal(m({}).status, 'check'); A.ok(m({}).deadlineTag.includes('12/31'));
  const after = byId(B.match({ today: '2027-01-05', age: 30, income: 5000, couple: true })).marriage;
  A.equal(after.status, 'check'); A.equal(after.deadlineTag, '');
  A.ok(after.why.includes('2027년부터'));
});

test('분류 거르기와 합계: 연금저축·IRP는 한 그룹으로 한 번만 더한다', () => {
  const r = B.match({ today: '2026-12-27', age: 30, income: 4800, firstHome: '', live: '', sme: false });
  A.deepEqual(r.summary, { ok: 5, check: 1, need: 3, no: 0, total: 244 });
  A.deepEqual(B.filterItems(r.items, '전체').length, 9);
  A.ok(B.filterItems(r.items, '세액공제').every(it => it.cat === '세액공제'));
  A.ok(B.filterItems(r.items, '자산·청약').every(it => it.cat === '자산·청약'));
  A.ok(B.filterItems(r.items, '주거·혼인').every(it => it.cat === '주거·혼인'));
  A.equal(B.filterItems(r.items, '세액공제').length, 4);
  A.equal(B.filterItems(r.items, '자산·청약').length, 3);
  A.equal(B.filterItems(r.items, '주거·혼인').length, 2);
  const s = B.summarize([
    { status: 'ok', group: 'pension', value: 79.2 }, { status: 'ok', group: 'pension', value: 118.8 },
    { status: 'check', value: 200 }, { status: 'ok', value: 10 }
  ]);
  A.equal(s.total, 128.8);
  A.equal(s.ok, 3); A.equal(s.check, 1);
});

test('개인 정보를 코드에 박아 넣지 않는다(누가 쓰든 같은 규칙)', () => {
  for (const w of ['근혁', '양근혁', '1994-11-04', '가영', '태종']) A.equal(src.includes(w), false, w + ' 없음');
  A.equal(src.includes('localStorage'), false, '기기 저장은 화면 쪽에서만');
  A.equal(src.includes('document.'), false);
});

test('화면 연결: 마이정보 카드·비교하기·칩·토글·정렬 카드·안내문·버전', () => {
  A.ok(html.includes('<script src="benefits.js"></script>'));
  A.ok(html.includes('benEntryHTML()') && html.includes('${benEntryHTML()}</section>'));
  A.ok(html.includes('내 절세·혜택 자동 찾기') && html.includes('비교하기 ›'));
  A.ok(html.includes('해당 가능 ${s.ok}건') && html.includes('최대 예상 혜택 합계(추정)'));
  A.ok(html.includes("tg('sme','중소기업 재직 여부')") && html.includes("tg('rent','월세/전세 거주')") && html.includes("tg('married','혼인신고(2024~2026)')"));
  A.ok(html.includes('data-bentog="${k}"') && html.includes("data-bencat=\"${esc(c)}\""));
  A.ok(html.includes('B.CATS.map') && html.includes('B.ACCOUNTS.map'));
  A.ok(html.includes('연금저축 · IRP · ISA 나란히 비교'));
  A.ok(html.includes('benBodyHTML') && html.includes('benRefresh') && html.includes('window.Benefits'));
  A.ok(html.includes('해당 안 됨 ${no.length}건 보기'));
  A.ok(src.includes(B.DISCLAIMER), '푸터 안내문 그대로');
  A.ok(html.includes('B.DISCLAIMER'));
  A.ok(html.includes('<p class="benDisc">${esc(B.DISCLAIMER)}</p>'));
  A.ok(html.includes('.benEntry') && html.includes('.benTog[aria-pressed=true]') && html.includes('.benBdg.ok'));
  A.ok(html.includes('localStorage.setItem(BENXKEY'), '빠른 토글은 이 기기에만 저장');
  A.ok(sw.includes("'benefits.js'"));
  const v = sw.match(/^const V='([^']+)'/m)[1];
  A.ok(/^v105\.\d+\.[0-9a-f]{12}$/.test(v) && html.includes("const installed='" + v + "'"));
  A.equal(html.match(/const BUILD='([^']+)'/)[1], v.split('.').slice(0, 2).join('.'), '두 파일의 판 번호가 같다');
  // 기존 v105.580 기능·로고 유지
  A.ok(html.includes('function rhStoryView()') && html.includes('record-hub.js'));
  A.ok(sw.includes('icon-192-brand-v66.png'));
});
