// v105.753 가보니 S~E 엄격 등급 · 관리자 조정판 · 매일 자동갱신
// 실행: node --test tests/gaboni-752-grade.test.js
const test = require('node:test'), A = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const R = f => fs.readFileSync(path.join(__dirname, '../app', f), 'utf8');
const root = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const G = require('../app/grade.js');
const html = require('./_full.js')();
const sw = R('sw.js'), core = R('core.js'), pc = R('priv/core.js'), hidx = R('index.html'), sr = R('shop-rate.js');

test('판 번호 v105.759 (index.html · sw.js · core.js · priv/core.js 일치) · grade.js를 먼저 읽는다', () => {
  const v = (sw.match(/const V='([^']+)'/) || [])[1];
  A.ok(/^v105\.759\.[0-9a-f]{12}$/.test(v), v);
  A.ok(hidx.includes('<meta name="hc-release" content="' + v + '">'));
  A.ok(core.includes("const installed='" + v + "'"));
  A.ok(pc.includes("const BUILD='v105.759'"));
  A.ok(hidx.includes('<script defer src="grade.js"></script>'), 'grade.js를 화면이 읽는다');
  A.ok(hidx.indexOf('src="grade.js"') < hidx.indexOf('src="shop-photos.js"'), 'shop-rate보다 먼저');
  A.ok(/shop-photos\.js"><\/script><script defer src="shop-rate\.js"><\/script>/.test(hidx));
  A.ok(sw.includes("'grade.js'"), '서비스 워커가 grade.js를 저장한다');
});

test('채점 엔진: 기본 컷라인 S 90 · A 80 · B 70 · C 60 · D 45 · E 44 이하', () => {
  A.deepEqual(G.DEFAULT.cuts, { S: 90, A: 80, B: 70, C: 60, D: 45 });
  const c = s => G.cut(s, G.DEFAULT);
  A.equal(c(90), 'S'); A.equal(c(89), 'A'); A.equal(c(80), 'A'); A.equal(c(79), 'B'); A.equal(c(70), 'B');
  A.equal(c(69), 'C'); A.equal(c(60), 'C'); A.equal(c(59), 'D'); A.equal(c(45), 'D'); A.equal(c(44), 'E');
  A.ok(G.DEFAULT.date.base >= 60 && G.DEFAULT.date.base < 70, '데이트 기본 60점대 출발');
  A.ok(G.DEFAULT.estate.base >= 60 && G.DEFAULT.estate.base < 70, '부동산 기본 60점대 출발');
  // 컷라인 조정: 관리자가 내리면 등급이 바뀐다
  const cfg = G.read({ cuts: { S: 85, A: 75, B: 65, C: 55, D: 40 } });
  A.equal(G.cut(86, cfg), 'S'); A.equal(G.cut(76, cfg), 'A');
  // 순서가 뒤집히면 내림차순으로 고친다
  const bad = G.read({ cuts: { S: 70, A: 80, B: 90, C: 60, D: 45 } });
  A.ok(bad.cuts.S > bad.cuts.A && bad.cuts.A > bad.cuts.B && bad.cuts.B > bad.cuts.C && bad.cuts.C > bad.cuts.D);
});

test('데이트 채점: 표본 부족 상한 · 최근성 · 부정 감점 · 영업/정보 누락 감점 → S~E + 한줄 평', () => {
  const full = { hours: 1, menu: 1, phone: 1, rest: 1, parking: 1 };
  const low = G.dateScore({ kind: 'food', facts: full, infoDate: '2026-12-29', today: '2026-12-29', sample: { posts: 5, rate: 4.8, good: 4, bad: 0, sorry: 0 } }, G.DEFAULT);
  A.ok(low.score <= 58 && low.grade === 'D', '표본 10개 미만은 상한 58·D');
  A.match(low.warn, /평가가 적어 58점까지만/);
  const strong = G.dateScore({ kind: 'food', facts: full, infoDate: '2026-12-29', today: '2026-12-29', sample: { posts: 50, rate: 4.8, good: 35, bad: 1, sorry: 0 } }, G.DEFAULT);
  A.ok(strong.score >= 90 && strong.grade === 'S', strong.score + ' ' + strong.grade);
  A.match(strong.good, /영업시간·메뉴·전화까지 확인/);
  const none = G.dateScore({ kind: 'food', facts: {}, infoDate: null, today: '2026-12-29', sample: null }, G.DEFAULT);
  A.ok(none.score < 55 && none.grade === 'D', '정보가 없으면 낮은 D');
  A.match(none.warn, /영업시간|메뉴/);
  const neg = G.dateScore({ kind: 'food', facts: full, infoDate: '2026-12-29', today: '2026-12-29', sample: { posts: 30, rate: 3.5, good: 5, bad: 5, sorry: 3 } }, G.DEFAULT);
  A.ok(neg.score < strong.score - 15, '부정 반응이 점수를 깎는다');
  A.match(neg.warn, /아쉬운 반응/);
  const old = G.dateScore({ kind: 'food', facts: full, infoDate: '2025-01-01', today: '2026-12-29', sample: null }, G.DEFAULT);
  A.ok(old.score < 70 && old.parts.recency < 0, '오래된 자료는 최근성 감점');
  // 가볼 곳(관광지): 운영 정보(여는 시간·입장료·공연·이용 금액)만 본다
  const play = G.dateScore({ kind: 'date', facts: { open: 1, fee: 1, show: 1, spend: 1 }, infoDate: '2026-12-29', today: '2026-12-29', sample: null }, G.DEFAULT);
  A.ok(play.score > 65 && play.grade === 'C' || play.grade === 'B', play.score + ' ' + play.grade);
  A.match(play.good, /여는 시간·입장료/);
  // 가중치·감점·상한을 바꾸면 점수가 바뀐다
  const tuned = G.read({ date: { sampleCap: 40, dInfoMissing: 20, wRate: 25 } });
  A.ok(G.dateScore({ kind: 'food', facts: full, infoDate: '2026-12-29', today: '2026-12-29', sample: { posts: 5, rate: 4.8, good: 4, bad: 0, sorry: 0 } }, tuned).score <= 40);
  A.ok(G.dateScore({ kind: 'food', facts: full, infoDate: '2026-12-29', today: '2026-12-29', sample: { posts: 50, rate: 4.8, good: 35, bad: 1, sorry: 0 } }, tuned).score >= strong.score, '반응 가중치를 올리면 S 기준 점수가 오른다');
});

test('부동산 채점: 연식 · 소규모 · 역/학교 도보 · 거래절벽/변동성 감점 · 근거 부족 상한', () => {
  const good = G.estateScore({ yr: 2021, hh: 1500, stationMin: 4, schoolMin: 6, deals12: 8, lastDealDays: 20, vol: .03, today: '2026-12-29' }, G.DEFAULT);
  A.ok(good.score >= 95 && good.grade === 'S', good.score + ' ' + good.grade);
  A.match(good.good, /역 도보 4분/); A.match(good.warn, /뚜렷한 결점 없음/);
  const thin = G.estateScore({ yr: 2021, hh: 1500, stationMin: 4, schoolMin: 6, deals12: 1, lastDealDays: 200, vol: 0, today: '2026-12-29' }, G.DEFAULT);
  A.ok(thin.capped && thin.score <= 58 && thin.grade === 'D', '최근 1년 거래 2건 미만이면 상한 58');
  A.match(thin.warn, /최근 1년 거래 1건뿐|상한 58/);
  const old = G.estateScore({ yr: 1995, hh: 120, stationMin: 28, schoolMin: 25, deals12: 0, lastDealDays: null, vol: 0, today: '2026-12-29' }, G.DEFAULT);
  A.ok(old.score < 45 && old.grade === 'E', old.score + ' ' + old.grade);
  A.match(old.warn, /1995년 준공|소규모|역 도보 28분/);
  const vol = G.estateScore({ yr: 2015, hh: 800, stationMin: 8, schoolMin: 10, deals12: 4, lastDealDays: 40, vol: .25, today: '2026-12-29' }, G.DEFAULT);
  const calm = G.estateScore({ yr: 2015, hh: 800, stationMin: 8, schoolMin: 10, deals12: 4, lastDealDays: 40, vol: .02, today: '2026-12-29' }, G.DEFAULT);
  A.ok(vol.score < calm.score, '거래 가격 변동성이 크면 감점');
  A.match(vol.warn, /출렁/);
  const tuned = G.read({ estate: { evidenceCap: 40, dAge: 25 } });
  A.ok(G.estateScore({ yr: 2021, hh: 1500, stationMin: 4, schoolMin: 6, deals12: 1, lastDealDays: 200, vol: 0, today: '2026-12-29' }, tuned).score <= 40);
  A.ok(G.estateScore({ yr: 1995, hh: 800, stationMin: 8, schoolMin: 10, deals12: 4, lastDealDays: 40, vol: .02, today: '2026-12-29' }, tuned).score < G.estateScore({ yr: 1995, hh: 800, stationMin: 8, schoolMin: 10, deals12: 4, lastDealDays: 40, vol: .02, today: '2026-12-29' }, G.DEFAULT).score);
});

test('실데이터 분포(자동갱신 요약): 너무 후하지 않다 — 부동산 S 3% 이내 · S+A 15% 이내', () => {
  const S = JSON.parse(root('app/hist/grade-summary.json'));
  for (const k of ['date', 'estate']) {
    const c = S[k].counts, sum = ['S', 'A', 'B', 'C', 'D', 'E'].reduce((a, g) => a + c[g], 0);
    A.equal(sum, S[k].total, k + ' 등급 합 = 전체');
    A.ok(Array.isArray(S[k].sample) && S[k].sample.length > 100, k + ' 미리보기 표본');
  }
  A.ok(S.estate.total > 30000, '전국 아파트 단지 실데이터');
  A.ok(S.date.total > 20000, '관광공사 장소 실데이터');
  const e = S.estate.counts, et = S.estate.total;
  A.ok(e.S / et <= 0.03, '부동산 S 3% 이내: ' + (e.S / et * 100).toFixed(1) + '%');
  A.ok((e.S + e.A) / et <= 0.15, '부동산 S+A 15% 이내: ' + ((e.S + e.A) / et * 100).toFixed(1) + '%');
  A.ok(e.E > 0, '근거 매우 취약(E)이 실제로 있다');
  // 저장 자료 표본으로 관리자 미리보기를 다시 세면 같은 엔진으로 분포가 나온다
  const rows = S.date.sample.map(r => {
    const [kc, mask, age, posts, rate10, good10, bad10, sorry, meas] = r, kind = kc ? 'date' : 'food', F = {};
    for (const [k, b] of (kind === 'date' ? [['open', 1], ['fee', 2], ['show', 4], ['spend', 8]] : [['hours', 1], ['menu', 2], ['phone', 4], ['rest', 8], ['parking', 16]])) if (mask & b) F[k] = true;
    const sample = meas ? { posts, rate: rate10 >= 0 ? rate10 / 10 : null, good: good10 / 10, bad: bad10 / 10, sorry, userN: 0, userAvg: null } : null;
    return G.dateScore({ kind, facts: F, infoAgeDays: age >= 0 ? age : null, sample }, G.DEFAULT);
  });
  const d = G.distribution(rows);
  A.equal(d.total, rows.length); A.ok(d.D > d.A, '데이트 저장 자료는 표본이 없어 엄격하게 낮다');
});

test('관리자 전용: 마이 → 점수 기준 · S~E 등급 관리 (비관리자·비로그인은 그리지 않는다)', () => {
  A.ok(pc.includes('function gdEntryHTML(){ if(!isAdmin)return \'\';'), '마이 입구는 관리자만');
  A.ok(pc.includes('function gdAdminHTML(){\n const G=GGrade();if(!isAdmin||!G)return \'\';'), '패널은 관리자만');
  A.ok(pc.includes('function renderAdmin(){if(!isAdmin)return;'));
  A.ok(pc.includes('gdEntryHTML()'), '마이 화면에 관리자 입구가 붙는다');
  A.ok(pc.includes('else if(b.dataset.gdopen&&isAdmin)') && pc.includes('else if(b.dataset.gdsave&&isAdmin)') && pc.includes('else if(b.dataset.gdreset&&isAdmin)'), '관리자만 여닫고 저장한다');
  // 조정 항목: 데이터이트/부동산 가중치·감점·상한 + S~E 컷라인 + 분포 미리보기 + 복원 + 저장
  for (const k of ['wSample', 'wRate', 'wInfo', 'sampleCap', 'dNeg', 'dRecency', 'dInfoMissing', 'minSample']) A.ok(pc.includes(k + ":'"), '데이트 항목 ' + k);
  for (const k of ['wAge', 'wWalk', 'wScale', 'wDeal', 'dAge', 'dSmall', 'dWalk', 'dCliff', 'evidenceCap', 'evidenceMin']) A.ok(pc.includes(k + ":'"), '부동산 항목 ' + k);
  A.ok(pc.includes('data-gd="') && pc.includes('type="range"'));
  A.ok(pc.includes('data-gdcut="') && pc.includes('type="number"'));
  A.ok(pc.includes('data-gdreset') && pc.includes('data-gdsave'));
  A.ok(pc.includes("id=\"gdPrev\"") && pc.includes('gdRefreshPreview()'), '조정 즉시 분포 미리보기');
  A.ok(pc.includes('gdPrevLine') && pc.includes('S:${c.S}') && pc.includes('A:${c.A}'), 'S: N곳 · A: N곳 미리보기');
  A.ok(pc.includes("db.doc('meta/grade').set") && pc.includes("db.doc('meta/grade').get"), '관리자 계정이면 pub/grade에 저장·불러오기');
  A.ok(R('firestore.rules').includes('allow write: if adm()'), 'pub는 관리자만 쓴다(규칙 그대로)');
  A.ok(pc.includes('function gdPull(){\n if(!isAdmin||!db||!me||!GGrade())return;'), '관리자만 서버 기준을 불러온다');
  A.ok(pc.includes("$('usv').innerHTML=whoPick()+myTop(fd(incCard()+benCard()+loanCard()))+setHTML()+gdEntryHTML();"));
  A.ok(html.includes('점수 기준 · S~E 등급 관리'), '관리자 화면에 패널이 붙는다');
});

test('화면 연결: 데이트 점수·등급·한줄 평 (ShopRate) + 부동산 카드·창 배지', () => {
  global.GaboniGrade = G;
  const S = require('../app/shop-rate.js');
  const full = { info: { t: '11:00~21:00', m: '메뉴', c: '02-000-0000', r: '연중무휴', p: '가능', o: [660, 1260, []] }, infoAt: '2026-12-29' };
  const x = { id: '12345', name: '테스트집', group: 'food' };
  const strong = S.line(null, { n: 50, rate: 4.8, good: 35, bad: 1, say: { sorry: 0 } }, full, null, x);
  A.match(strong, /<b class="srS b">\d+점<\/b><em class="gdB gS"/);
  A.match(strong, /<span class="gdOne">/);
  const low = S.line(null, { n: 4, rate: null, good: 1, bad: 0 }, full, null, x);
  A.match(low, /<em class="gdB gD"/);
  // 대표값이 없으면(옛 호출) 그대로 — 기존 시험과 호환
  A.match(S.line(null, { n: 32, rate: 4.1, good: 10, bad: 2 }), /<b class="srS b">80점<\/b>/);
  A.match(S.box(null, { n: 50, rate: 4.8, good: 35, bad: 1 }, full, x), /<p class="srH">.*<em class="gdB gS".*<div class="gdBox"><p class="g"><b>강점<\/b>/);
  A.ok(sr.includes("x = { id, name, addr, jb, lat, lng, url, phone, group }"), '등급 계산에 group을 쓴다');
  A.ok(sr.includes("x.group === 'date'") && sr.includes('out.play = p[1]'), '가볼 곳은 운영 정보를 읽는다');
  A.ok(sr.includes('strictGrade') && sr.includes('G.loadConfig()'), '엔진과 관리자 설정을 그대로 쓴다');
  // 부동산: 카드와 상세 창에 배지·한줄 평
  A.ok(pc.includes('function estateG(a){const G=GGrade();') && pc.includes('G.estateScore(estateInp(a),G.loadConfig())'));
  A.ok(pc.includes('${eg?`<em class="gdB g${eg.grade}"') && pc.includes('${eg?`<span class="gdOne"><b>${eg.grade}등급 ${eg.score}점</b>'));
  A.ok(pc.includes('<div class="gdBox"><div class="gdH"><b>${eg.score}점</b><em class="gdB g${eg.grade}">'));
  A.ok(pc.includes("if(a.w!=null&&Number.isFinite(+a.w))st=+a.w;") && pc.includes('walkOf(a)') && pc.includes("schoolOf(a,'초')"), '역·학교 도보 거리 실자료');
  A.ok(pc.includes('c12++;V.push(+t[2])'), '최근 1년 거래 수·변동성');
  A.ok(pc.includes('gdCss();') && pc.includes("c.textContent=S.CSS+(window.GaboniGrade?.CSS||'')"), '등급 CSS 주입');
  A.ok(pc.includes("srSlot(x)+nearMine(x)") && !pc.includes("'</small>'+(c==='date'?'':srSlot(x))+nearMine(x)"), '가 볼 곳 목록에도 등급 자리');
});

test('매일 자동 갱신: 워크플로우 · 스크립트 · 반응 스냅샷', () => {
  const wf = root('auto/grade-refresh.workflow.yml');
  A.match(wf, /schedule:/); A.match(wf, /cron: '\d+ \d+ \* \* \*'/); A.match(wf, /workflow_dispatch:/);
  A.match(wf, /run: node auto\/grade\.js/);
  A.match(wf, /app\/hist\/grade-summary\.json/);
  // 워크플로우 권한이 없어도 매일 새벽 자동 갱신: hist.yml → auto/hist.py(refresh_grade) 가 하루 한 번 대신 계산한다
  const histPy = root('auto/hist.py');
  A.ok(histPy.includes('def refresh_grade():') && histPy.includes("['node','auto/grade.js']") && histPy.includes('refresh_grade()'), 'hist.py 새벽 등급 갱신');
  A.ok(histPy.includes("get('day')==day"), '하루 한 번만');
  A.ok(pc.includes("fetch('hist/grade-summary.json'"), '관리자 미리보기는 hist/grade-summary.json');
  A.match(wf, /permissions:\s*\n\s*contents: write/);
  const script = root('auto/grade.js');
  A.ok(script.includes("OUT_DIR = process.env.GRADE_OUT_DIR || 'app/hist'"), '결과는 app/hist');
  A.ok(script.includes("require(path.join(ROOT, 'app/grade.js'))"), '앱과 같은 엔진');
  for (const t of ['app/facts/tour', 'app/facts/shop', 'app/facts/cost/play.json', 'app/nat/sg', 'app/facts/walk.json', 'app/facts/school']) A.ok(script.includes(t), t);
  A.ok(script.includes('grade-reactions.json') && script.includes('GRADE_NO_FETCH') && script.includes('GRADE_FETCH_MAX'));
  A.ok(script.includes('uriteo-photos.geunhyukyang.workers.dev') && script.includes('Origin: ORIGIN'), '중계 서버 블로그 반응');
  A.ok(fs.existsSync(path.join(__dirname, '../app/hist/grade-reactions.json')));
  const cache = JSON.parse(root('app/hist/grade-reactions.json'));
  A.ok(Object.keys(cache.items).length >= 100, '실제로 받은 반응 ' + Object.keys(cache.items).length + '곳');
  const live = JSON.parse(root('app/data/grade-live-sample.json'));
  A.equal(live.rows.length, 30);
  // 저장 요약의 live 표본은 실제 반응으로 채점된 것
  const S = JSON.parse(root('app/hist/grade-summary.json'));
  A.ok(S.date.live && S.date.live.total === 30);
});
