// app/meal.js — 점심과 저녁에 음식 셋 가운데 하나를 누르는 칸.
// 같은 끼니에는 누가 어디서 열어도 같은 셋이 나온다. 그래서 떨어져 있어도 함께 고를 수 있다. 상대가 고른 것은 나도 고른 뒤에 보인다.
// 며칠째 같은 숫자나 놓치면 잃는 것은 만들지 않는다. 안 고르면 다음 끼니에 새 셋이 나올 뿐이다.
// 브라우저에서는 window.Meal, Node 시험에서는 require()로 쓴다.
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else if (root) root.Meal = api;
})(typeof window !== 'undefined' ? window : null, function () {
  'use strict';

  const ALL = ['김치찌개', '제육볶음', '비빔밥', '초밥', '돈가스', '파스타', '피자', '햄버거', '짜장면', '짬뽕', '마라탕', '쌀국수', '카레', '떡볶이', '김밥', '삼겹살', '닭갈비', '치킨', '족발', '덮밥', '텐동'];
  // 추울 때와 더울 때만 끼는 음식. 우리가 고른 것이라 "인기"라고 적지 않는다.
  const COLD = ['칼국수', '국밥', '샤브샤브', '곰탕', '만두', '라멘'], HOT = ['냉면', '막국수', '콩국수', '삼계탕', '물회', '메밀국수'], MILD = ['칼국수', '냉면', '샤브샤브', '브런치', '국밥', '막국수'];
  const hash = t => { let x = 2166136261; for (const c of String(t)) { x ^= c.charCodeAt(0); x = Math.imul(x, 16777619); } x ^= x >>> 15; x = Math.imul(x, 2246822507); return (x ^ x >>> 13) >>> 0; };
  const listOf = month => ALL.concat(month === 12 || month < 3 ? COLD : month > 5 && month < 9 ? HOT : MILD);

  // 지금의 끼니(한국 시간). 점심은 10시부터 14시, 저녁은 16시부터 21시까지이고 그 밖의 때에는 null.
  function now(ms) {
    const d = new Date((ms == null ? Date.now() : ms) + 324e5), h = d.getUTCHours(), noon = h >= 10 && h < 14;
    if (!noon && !(h >= 16 && h < 21)) return null;
    const day = d.toISOString().slice(0, 10);
    // 목록을 섞어 셋씩 나눠 내고, 다 나오면 다시 섞는다.
    const L = listOf(d.getUTCMonth() + 1), n = Math.floor(Date.parse(day) / 864e5) * 2 + (noon ? 0 : 1), per = L.length / 3, round = Math.floor(n / per), at = n % per * 3;
    const mixed = L.map(x => [hash(round + x), x]).sort((a, b) => a[0] - b[0] || (a[1] < b[1] ? -1 : 1)).map(x => x[1]);
    return { k: day + (noon ? '-1' : '-2'), name: noon ? '점심' : '저녁', foods: mixed.slice(at, at + 3) };
  }
  // 이번 끼니에 고른 것만 친다. 지난 끼니의 것이나 목록에 없는 것은 없는 것으로 본다.
  const pickOf = (m, v) => m && v && v.k === m.k && m.foods.includes(v.f) ? v.f : '';
  // 둘이 다르게 골랐을 때 하나로 정한다. 두 사람의 화면에서 같은 답이 나온다.
  const settle = (m, a, b) => [a, b].sort()[hash(m.k + [a, b].sort().join()) % 2];

  // o: {m, mine, peer(상대가 고른 것), pair(연결됨), name(상대 이름), set(하나로 정했는지), here(동네를 골랐는지), esc}
  function html(o) {
    const { m, mine, pair, esc } = o, peer = pair ? o.peer : '', same = !!mine && mine === peer, apart = !!mine && !!peer && !same;
    const go = same ? mine : apart ? (o.set ? settle(m, mine, peer) : '') : mine;
    const title = same ? '둘 다 ' + mine : go && apart ? '오늘은 ' + go : m.name + ' 뭐 먹지?';
    const line = !mine ? (peer ? o.name + ' 님은 골랐어요' : '') : same ? '' : apart ? '나는 ' + mine + ', ' + o.name + ' 님은 ' + peer : pair ? o.name + ' 님이 고르면 여기에 보여요' : '';
    return '<h2 class="uhD">' + esc(title) + '</h2>' + (line ? '<p class="mealL" role="status">' + esc(line) + '</p>' : '') +
      '<div class="dKs mealF" role="group" aria-label="' + m.name + ' 고르기">' + m.foods.map(f => '<button type="button" data-meal="' + esc(f) + '" aria-pressed="' + (f === mine) + '">' + esc(f) + '</button>').join('') + '</div>' +
      (!mine ? '' : '<div class="dBtns">' + (apart && !o.set ? '<button type="button" class="dNo" data-mealset>하나로 정하기</button>' : '<button type="button" class="dNo" data-mealask>' + (same || apart ? '보내기' : pair ? '물어보기' : '같이 고르기') + '</button>' +
        '<button type="button" class="dNo" data-mealgo="' + esc(go) + '">' + (o.here ? '근처 ' + esc(go) : '동네 선택') + '</button>') + '</div>');
  }
  // 대화창에 보낼 글. 연결된 상대가 아직 안 골랐으면 내가 고른 것은 적지 않는다.
  function text(o, url) {
    const { m, mine, pair } = o, peer = pair ? o.peer : '';
    if (mine && peer) return m.name + '은 ' + (mine === peer || !o.set ? mine : settle(m, mine, peer)) + ' 어때?';
    return m.name + ' 뭐 먹지?\n' + m.foods.join(' · ') + '\n' + (pair ? '나는 골랐어. 너도 골라 줘' : '나는 ' + mine + '. 너는?') + '\n' + url;
  }
  return { now, pickOf, settle, html, text, listOf };
});
