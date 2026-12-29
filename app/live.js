// app/live.js — 이 집에서 살면 무엇이 편하고 무엇이 아쉬운지를 자료로만 정한다. 셈만 하고, 자료를 받거나 화면을 그리지 않는다.
// 쓰는 자료: 집 둘레의 가게 수와 가까운 곳(auto/facts/life.py), 큰길과 땅 위 철길, 활주로 방향(auto/facts/noise.py), 동마다 향(auto/facts/face.py), 관리사무소가 적은 부대시설, 역과 학교까지 걷는 시간.
// 집 위치는 60m쯤 어긋날 수 있고 소리를 잰 값이 아니라, 소리는 늘 "짐작"이라고 적고 조용하다고 못 박지 않는다.
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else if (root) root.LiveFit = api;
})(typeof window !== 'undefined' ? window : null, function () {
  'use strict';
  // life = [밥집 300m, 카페 300m, 유흥주점·노래방 150m, 다른 술집 150m, 마트, 의원, 약국, 공원, 큰 매장]. 앞의 넷은 수, 뒤의 다섯은 50m 눈금(0은 1.5km 안에 없음).
  // noise = [고속도로, 큰길, 그 길의 차로 수, 땅 위 철길, 활주로]. 앞은 m(0은 400m 안에 없음), 활주로는 km.
  // 큰길 옆: 환경소음의 "도로변지역"은 도로 끝에서 차로 수 × 10m, 고속도로와 자동차 전용 도로는 150m 안이다(환경정책기본법 시행령 별표 1, 환경부 해석). 철길과 술집은 정해진 거리가 없어 우리가 정했다.
  const LIM = { fast: 150, fast2: 300, rail: 80, rail2: 150, night: 5, night2: 2, bar2: 10, mart: 6, martFar: 16, large: 12, care: 6, park: 4, eat: 80, busy: 60, eatFew: 5, stn: 8, stnFar: 20, school: 8 };
  const ok = (v, n) => Array.isArray(v) && v.length >= n && v.every(Number.isFinite), within = (v, n) => v > 0 && v <= n;

  // 소리: 2 시끄러울 수 있음, 1 조금 들릴 수 있음, 0 큰 소리 날 곳이 가까이에 없음, null 모름.
  function sound(noise, life) {
    if (!ok(noise, 5)) return null;
    const [fast, road, lanes, rail, air] = noise, out = [], add = (lv, k, t) => out.push({ lv, k, t });
    if (within(fast, LIM.fast2)) add(fast <= LIM.fast ? 2 : 1, '자동차 전용 도로', fast);
    if (road > 0 && road <= lanes * 20) add(road <= lanes * 10 ? 2 : 1, lanes > 12 ? '아주 넓은 큰길' : '왕복 ' + lanes + '차로 큰길', road);
    if (within(rail, LIM.rail2)) add(rail <= LIM.rail ? 2 : 1, '땅 위 철길', rail);
    if (air > 0) add(1, '비행기', air);
    if (ok(life, 9)) { const [, , n, b] = life; if (n >= LIM.night) add(2, '술집과 노래방', n); else if (n >= LIM.night2 || b >= LIM.bar2) add(1, '술집', n + b); }
    out.sort((x, y) => y.lv - x.lv);
    return { lv: out[0]?.lv || 0, why: out };
  }
  const jo = (w, a, b) => { const c = w.charCodeAt(w.length - 1) - 0xAC00; return w + (c >= 0 && c < 11172 && c % 28 ? a : b); };
  const soundSay = s => !s ? '' : !s.lv ? '큰길과 철길에서 떨어져 조용한 편일 거예요' : s.lv === 2 ? (s.why[0].k === '술집과 노래방' ? '술집과 노래방이 많아 밤에 시끄러울 수 있어요' : jo(s.why[0].k, '이', '가') + ' 가까워 시끄러울 수 있어요')
    : (s.why[0].k === '비행기' ? '비행기' : s.why[0].k.replace(/^(왕복 \d+차로|아주 넓은) /, '').replace('땅 위 ', '')) + ' 소리가 조금 들릴 수 있어요';
  // 고른 조건에 맞는지. 모르면 null.
  const quietFit = (noise, life) => { const s = sound(noise, life); return s ? s.lv < 2 : null; };
  // 상권 가까운 곳: 장보기, 병원, 약국이 모두 가깝고 밥집과 카페도 많은 곳. 전국 단지의 열에 넷쯤이다(2026-12-29 셈).
  // 생활시설 기준(국가도시재생기본방침)의 소매점은 걸어서 10분이라, 직선거리 300m면 넉넉히 든다.
  const handy = v => (within(v[4], LIM.mart) || within(v[8], LIM.large)) && within(v[5], LIM.care) && within(v[6], LIM.care) && v[0] + v[1] >= LIM.busy;
  const shopFit = life => ok(life, 9) ? handy(life) : null;

  // 단지 안에서 누릴 만한 것만. 관리사무소, 놀이터처럼 거의 모든 단지에 있는 것은 근거에만 적는다.
  const NICE = [['수영장', '수영장'], ['헬스장', '헬스장'], ['골프장', '골프 연습장'], ['보육시설', '어린이집'], ['스쿼시장', '스쿼시장'], ['테니스장', '테니스장'], ['탁구장', '탁구장'], ['문고', '작은 도서관']];
  const nice = fac => Array.isArray(fac) ? NICE.filter(([k]) => fac.includes(k)).map(x => x[1]) : [];
  const and = L => L.length < 2 ? L.join('') : jo(L[0], '과', '와') + ' ' + L[1];

  // 가게는 누구나 아는 이름만 부른다. 상가 자료의 이름은 "롯데쇼핑롯데슈퍼쌍문점주"처럼 적힌 것이 많다.
  const shop = n => (/롯데슈퍼|롯데마트|이마트에브리데이|이마트트레이더스|트레이더스|이마트|더프레시|하나로마트|노브랜드|코스트코/.exec(String(n || '').replace(/\s/g, '')) || [''])[0].replace('더프레시', 'GS더프레시');
  // 이름이 길거나 없으면 종류로 부른다.
  const name = (n, t) => jo(n && n.length <= 13 ? n : t, '이', '가');

  // x = {life, noise, fac, stn(역까지 걷는 분), stnFar(30분 안에 역이 없음), slope(평지, 오르막…), school(초등학교까지 걷는 분), dong(동 수), big, mart, park(가장 가까운 대형마트, 마트, 공원의 이름)}
  function sum(x) {
    const v = ok(x.life, 9) ? x.life : null, s = sound(x.noise, v), good = [], bad = [], F = nice(x.fac);
    const g = (k, t, w) => good.push({ k, t, w }), b = (k, t, w) => bad.push({ k, t, w });
    if (v) {
      const [eat, cafe, , , mart, doc, drug, park, large] = v;
      // 마트와 병원은 도시의 집 열에 여덟이 가깝다. 이름 있는 곳만 앞에 두고, 나머지는 한 줄로 묶어 이 집만의 점에 자리를 준다.
      const care = within(doc, LIM.care) && within(drug, LIM.care), brand = x.big && within(large, LIM.large) ? shop(x.big) || '대형마트' : within(mart, LIM.mart) ? shop(x.mart) : '';
      if (brand) g('장보기', jo(brand, '이', '가') + ' 가까워 장보기 편해요', 9);
      else if (within(mart, LIM.mart)) care ? g('장보기', '마트, 병원, 약국이 모두 가까워요', 5.8) : g('장보기', '마트가 가까워 장보기 편해요', 5.2);
      else if (!within(mart, LIM.martFar)) b('장보기', '마트가 멀어 장보기 불편할 수 있어요', 7);
      if (care) (brand || !within(mart, LIM.mart)) && g('병원', '병원과 약국이 가까워 아플 때 편해요', 5);
      else if (!within(doc, LIM.martFar) || !within(drug, LIM.martFar)) b('병원', '병원이나 약국이 멀어요', 6);
      if (eat + cafe >= LIM.eat && cafe >= 5) g('먹거리', '밥집과 카페가 많아 나가 먹기 좋아요', 6);
      else if (eat + cafe < LIM.eatFew) b('먹거리', '걸어갈 만한 밥집이 적어요', 3);
      if (within(park, LIM.park)) g('공원', name(/\d|어린이|소공원/.test(x.park || '') ? '' : x.park, '공원') + ' 가까워 산책하기 좋아요', 4);
    }
    if (x.stn > 0 && x.stn <= LIM.stn) g('역', '역이 걸어서 ' + x.stn + '분' + (x.slope?.steep ? '이에요' : '이라 다니기 편해요'), 8.5);
    else if (x.stnFar || x.stn > LIM.stnFar) b('역', '역이 멀어 차나 버스를 타야 해요', 6.5);
    if (x.slope?.steep) b('오르막', (x.stn > 0 ? '역에서' : '정류장에서') + ' 오는 길이 가팔라요', 8);
    if (x.school > 0 && x.school <= LIM.school) g('학교', '초등학교가 걸어서 ' + x.school + '분이에요', 3);
    if (F.length) g('단지', '단지에 ' + jo(and(F.slice(0, 2)), '이', '가') + ' 있어요', 6.2);
    if (s) (s.lv ? b : g)('소리', !s.lv && x.dong >= 8 && within(x.noise[1], 250) ? '큰길 쪽 동만 아니면 조용한 편일 거예요' : soundSay(s), s.lv ? s.lv * 4.5 : 8.2);
    good.sort((p, q) => q.w - p.w); bad.sort((p, q) => q.w - p.w);
    // 소리는 좋든 나쁘든 늘 보인다. 아쉬운 점은 하나만, 소리가 아니면 소리까지 둘.
    const B = bad.filter((q, i) => !i || q.k === '소리');
    return { good: good.slice(0, 3), bad: B, sound: s, nice: F, known: !!v || !!s };
  }
  // 목록에 덧붙이는 짧은 말 둘까지. 소리가 먼저다.
  function tags(life, noise) {
    const v = ok(life, 9) ? life : null, s = sound(noise, v), T = [];
    if (s && s.lv !== 1) T.push(s.lv ? '소리 날 수 있음' : '조용한 편');
    if (v && (within(v[4], LIM.mart) || within(v[8], LIM.large)) && within(v[5], LIM.care) && within(v[6], LIM.care)) T.push(v[0] + v[1] >= LIM.busy ? '상권 가까움' : '장보기 편함');
    return T.slice(0, 2);
  }
  // 향: 동의 모양으로 어림한다. v = [동 수, 남향 동, 남동향 동, 남서향 동, 동향이나 서향 동]. 뒤의 넷은 동 번호를 띄어 적은 글이다.
  // 길쭉한 판 모양의 동만 정한다. 중개사무소가 적은 향과 견준 20개 단지 35동이 모두 맞았다(2026-12-29). 나머지 동은 모름이다.
  const WAYS = ['남향', '남동향', '남서향', '동향이나 서향'];
  function face(v) {
    if (!Array.isArray(v) || !(v[0] > 0)) return null;
    const D = WAYS.map((k, i) => ({ k, L: String(v[i + 1] || '').split(' ').filter(Boolean) })).filter(x => x.L.length);
    const side = D.filter(x => x.k === WAYS[3]).reduce((n, x) => n + x.L.length, 0), known = D.reduce((n, x) => n + x.L.length, 0), south = known - side;
    if (!known) return null;
    const S = D.filter(x => x.k !== WAYS[3]), one = S.length === 1 ? S[0].k : '남향 쪽';
const thin = known * 2 < v[0], few = (k, n) => k + ' ' + n + '개 동';
    // 반도 모르면 아는 동만 말하고 나머지는 모른다고 적는다.
    const say = !side || !south ? (k => thin ? few(k, known) + ' 추정, 나머지 모름' : k + ' 추정' + (v[0] > 1 ? ' · ' + v[0] + '개 동 ' + (known < v[0] ? '중 ' + known + '개' : '모두') : ''))(side ? WAYS[3] : one)
      : few(one, south) + ', ' + few(WAYS[3], side) + ' 추정' + (thin ? ', 나머지 모름' : '');
    return { n: v[0], known, south, side, D, say };
  }
  // 남향 쪽 동이 대부분인지. 동의 반도 모르면 정하지 않는다(null).
  const southFit = v => { const f = face(v); return !f || f.known * 2 < f.n ? null : f.south >= f.known * .8; };
  return { LIM, face, southFit, tags, sound, soundSay, quietFit, shopFit, sum, nice };
});
