// app/weather-food.js — 고른 자리의 날씨 예보에 어울리는 음식을 고르고, 이미 찾은 맛집 가운데 그 음식을 파는 곳을 앞에 세운다.
// 날씨는 기상청 단기예보(공공누리 1유형)를 전국 칸으로 미리 받아 둔 파일 하나다. 통째로 받아 기기 안에서 고르므로 자리가 밖으로 나가지 않는다.
// 음식과 날씨를 잇는 것은 우리가 고른 것이라 "인기"나 "많이 찾는"이라고 적지 않는다.
// 브라우저에서는 window.WeatherFood, Node 시험에서는 require()로 쓴다.
(function (root, factory) {
  const api = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = api;
  else if (root) root.WeatherFood = api;
})(typeof window !== 'undefined' ? window : null, function (root) {
  'use strict';

  const SRC = 'https://raw.githubusercontent.com/geunhyukyang-afk/home-map/weather/weather.json', HOUR = 3600000;
  // 화면에 적을 출처.
  const CREDIT = '기상청 단기예보';

  // [보일 이름, 찾을 말, 가게 갈래나 이름에 있으면 맞는 말]
  const FOOD = {
    kal: ['칼국수', '칼국수', /칼국수|수제비|(^|[^쌀콩막])국수/], jeon: ['파전', '파전', /파전|빈대떡|부침|전집/], jjam: ['짬뽕', '짬뽕', /짬뽕|중국요리|중식/],
    gukbap: ['국밥', '국밥', /국밥|해장국|순대/], jjigae: ['찌개', '찌개 전골', /찌개|전골|부대/], shabu: ['샤브샤브', '샤브샤브', /샤브/], ramen: ['라멘', '라멘', /라멘|일본식라면/],
    gom: ['곰탕', '곰탕 설렁탕', /곰탕|설렁탕|갈비탕/], gamja: ['감자탕', '감자탕', /감자탕|뼈해장국/], mandu: ['만두', '만두', /만두/],
    naeng: ['냉면', '냉면', /냉면/], milmyeon: ['막국수', '막국수', /막국수|밀면|메밀|소바/], samgye: ['삼계탕', '삼계탕', /삼계탕|백숙/], kong: ['콩국수', '콩국수', /콩국수/], hoe: ['초밥', '초밥', /초밥|스시|회덮밥|물회/],
    pasta: ['파스타', '파스타', /파스타|이탈리안|이태리/], brunch: ['브런치', '브런치', /브런치|샌드위치/], pizza: ['피자', '피자', /피자/], gogi: ['고기구이', '고기집', /육류|고깃집|갈비(?!탕)|삼겹/], pho: ['쌀국수', '쌀국수', /쌀국수|베트남/], donka: ['돈가스', '돈가스', /돈까스|돈가스/]
  };
  const FIT = {
    snow: ['shabu', 'gom', 'jjigae', 'mandu', 'ramen', 'gukbap'], coldrain: ['kal', 'jjam', 'gukbap', 'shabu', 'jeon', 'pho'], rain: ['jeon', 'kal', 'jjam', 'pho', 'mandu'],
    hotrain: ['jeon', 'kal', 'naeng', 'pho'], hot: ['naeng', 'milmyeon', 'kong', 'hoe', 'samgye'], cold: ['gukbap', 'gom', 'jjigae', 'shabu', 'gamja', 'ramen', 'mandu'],
    cool: ['kal', 'donka', 'gogi', 'jjigae', 'pasta', 'ramen'], mild: ['pasta', 'gogi', 'brunch', 'pizza', 'hoe', 'milmyeon']
  };
  const DAY = { snow: '눈 오는 날', coldrain: '비 오는 날', rain: '비 오는 날', hotrain: '비 오는 날', hot: '더운 날', cold: '추운 날', cool: '쌀쌀한 날', mild: '포근한 날' };

  const kst = ms => new Date(ms + 9 * HOUR), two = n => String(n).padStart(2, '0');
  const hourMs = h => Date.parse(h.slice(0, 4) + '-' + h.slice(4, 6) + '-' + h.slice(6, 8) + 'T' + h.slice(8) + ':00:00+09:00');
  const kindOf = ([t, , p]) => p === 2 || p === 3 ? 'snow' : p ? (t < 12 ? 'coldrain' : t >= 27 ? 'hotrain' : 'rain') : t >= 27 ? 'hot' : t <= 7 ? 'cold' : t < 16 ? 'cool' : 'mild';
  const skyOf = ([, s, p]) => ({ 1: '비', 2: '비나 눈', 3: '눈', 4: '소나기' })[p] || (s === 1 ? '맑음' : s === 3 ? '구름 많음' : '흐림');

  // 자리(ll)와 때(when, 밀리초)의 예보. 자료가 하루 넘게 묵었거나 가까운 칸이나 때가 없으면 null이고, 그때는 날씨 자리를 비운다.
  function at(doc, ll, when, now) {
    now = now || Date.now(); when = when || now;
    if (!doc?.cells || !Array.isArray(doc.hours) || !Array.isArray(ll) || !ll.every(Number.isFinite)) return null;
    const age = now - Date.parse(doc.at); if (!(age > -HOUR && age < 24 * HOUR)) return null;
    let i = -1, gap = 2 * HOUR; doc.hours.forEach((h, k) => { const g = Math.abs(hourMs(h) - when); if (g < gap || (i < 0 && g === gap)) { gap = g; i = k; } });
    if (i < 0) return null;
    // 그 칸이 비었으면 바로 옆 칸까지만 본다.
    const a = Math.floor(ll[0] * 4 + 1e-6), o = Math.floor(ll[1] * 4 + 1e-6); let hit = null, best = Infinity;
    for (let x = -1; x < 2; x++) for (let y = -1; y < 2; y++) {
      const v = doc.cells[(a + x) + '_' + (o + y)]?.[i], far = x || y ? Math.hypot((a + x + .5) / 4 - ll[0], ((o + y + .5) / 4 - ll[1]) * .8) : -1;
      if (v && far < best) { best = far; hit = v; }
    }
    if (!hit) return null;
    const kind = kindOf(hit), D = kst(hourMs(doc.hours[i]));
    return { t: hit[0], sky: skyOf(hit), pop: hit[3], wet: !!hit[2], kind, day: DAY[kind], hour: D.getUTCHours(), line: (s => ({ '맑음': '맑고', '구름 많음': '구름 많고', '흐림': '흐리고' })[s] || s + ' 오고')(skyOf(hit)) + ' ' + hit[0] + '도', credit: CREDIT };
  }

  // 그날의 음식 n가지. 같은 날씨가 이어져도 날마다 차례가 바뀐다.
  function foods(w, n, now) {
    const L = FIT[w?.kind]; if (!L) return [];
    const d = Math.floor(((now || Date.now()) + 9 * HOUR) / (24 * HOUR)) % L.length;
    return [...L.slice(d), ...L.slice(0, d)].slice(0, n || 3).map(k => ({ id: k, name: FOOD[k][0], q: FOOD[k][1] }));
  }
  const sells = (x, f) => FOOD[f.id].slice(-1)[0].test((x?.cat || '') + ' ' + (x?.name || ''));
  // 이미 찾은 맛집에서 음식마다 맞는 곳. 거리나 받은 차례는 그대로 둔다. 하나도 없는 음식은 뺀다.
  const pick = (list, w, n, now) => foods(w, 99, now).map(f => ({ ...f, places: (list || []).filter(x => sells(x, f)) })).filter(f => f.places.length).slice(0, n || 3);

  let kept = null, since = 0;
  // 앱을 켜 둔 동안 한 시간에 한 번만 받는다. 못 받으면 null.
  function load() {
    if (!kept || Date.now() - since > HOUR) { since = Date.now(); kept = root.fetch(SRC, { credentials: 'omit' }).then(r => r.ok ? r.json() : null).catch(() => null).then(d => { if (!d) kept = null; return d; }); }
    return kept;
  }
  // 한 번에: 자리와 때를 주면 {t, line, day, foods, …} 또는 null.
  async function here(ll, when) { const w = at(await load(), ll, when); return w && { ...w, foods: foods(w) }; }

  return { at, foods, pick, sells, load, here, kindOf, FOOD, FIT, DAY, CREDIT };
});
