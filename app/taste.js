// app/taste.js — 취향 게임. 둘이 따로 반쪽을 누르고, 둘 다 끝내면 함께 열린다.
// 퍼센트는 다섯 개 가운데 같은 답의 비율일 뿐이다. 궁합이나 성격처럼 말하지 않는다. 다른 답은 이야깃거리로 먼저 보인다.
// 결혼, 아이, 부모님, 빚, 소득은 묻지 않는다.
// 브라우저에서는 window.Taste, Node 시험에서는 require()로 쓴다.
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else if (root) root.Taste = api;
})(typeof window !== 'undefined' ? window : null, function () {
  'use strict';

  // 한 판은 다섯 개. [한쪽, 다른 쪽, 다르게 골랐을 때의 이야깃거리]. 차례를 바꾸면 저장된 답의 뜻이 달라지니 바꾸지 않는다.
  const SETS = [
    { k: 'home', t: '집', q: [
      ['역 앞 작은 집', '조용한 동네 넓은 집', '살아 보고 싶은 동네를 하나씩 말해 봐요'],
      ['높은 층 전망', '낮은 층 마당', '창밖에 꼭 보였으면 하는 게 있어요?'],
      ['큰 거실', '큰 부엌', '거기서 제일 하고 싶은 건 뭐예요?'],
      ['작아도 새 집', '오래돼도 넓은 집', '한 군데만 고친다면 어디예요?'],
      ['배달 많은 동네', '산책길 좋은 동네', '지금 동네에서 좋은 점은 뭐예요?']] },
    { k: 'date', t: '데이트', q: [
      ['줄 서는 맛집', '바로 앉는 단골집', '다시 가고 싶은 집이 있어요?'],
      ['계획 짠 하루', '발길 닿는 하루', '다음에는 누가 정해 볼까요?'],
      ['차 타고 멀리', '걸어서 동네', '한 시간 안에 가 보고 싶은 곳은요?'],
      ['사진 백 장', '눈에만 담기', '제일 좋아하는 사진 한 장을 골라 봐요'],
      ['둘이서만', '친구들이랑 같이', '같이 보고 싶은 친구가 있어요?']] },
    { k: 'money', t: '돈 쓰기', q: [
      ['맛있는 한 끼', '오래 쓸 물건', '요즘 제일 잘 산 건 뭐예요?'],
      ['큰 여행 한 번', '작은 나들이 여러 번', '다음에 가고 싶은 곳은요?'],
      ['깜짝 선물', '같이 고른 선물', '받고 제일 좋았던 선물은요?'],
      ['좋은 숙소', '좋은 식당', '기억에 남는 여행을 하나 말해 봐요'],
      ['마음에 들면 바로', '며칠 두고 보기', '지금 장바구니에는 뭐가 있어요?']] },
    { k: 'rest', t: '쉬는 날', q: [
      ['늦잠', '아침 산책', '일어나서 제일 먼저 뭐 해요?'],
      ['집에서 영화', '영화관', '같이 보고 싶은 영화가 있어요?'],
      ['직접 요리', '배달 주문', '제일 자신 있는 메뉴는요?'],
      ['따로 또 같이', '하루 종일 같이', '혼자 있을 때는 뭐가 좋아요?'],
      ['바다', '산', '같이 가 본 바다나 산이 있어요?']] }];
  const setOf = k => SETS.find(s => s.k === k) || null;
  const KO = ['영', '한', '두', '세', '네', '다섯'];

  // 다섯 개를 모두 0이나 1로 고른 것만 끝난 것으로 본다.
  const full = p => Array.isArray(p) && p.length === 5 && p.every(x => x === 0 || x === 1);
  function match(k, a, b) {
    const s = setOf(k); if (!s || !full(a) || !full(b)) return null;
    const same = [], apart = [];
    s.q.forEach((q, i) => a[i] === b[i] ? same.push(q[a[i]]) : apart.push({ me: q[a[i]], peer: q[b[i]], talk: q[2] }));
    return { n: same.length, pct: same.length * 20, same, apart, line: same.length === 5 ? '다섯 개가 모두 같아요' : same.length ? '다섯 개 중 ' + KO[same.length] + ' 개가 같아요' : '다섯 개를 모두 다르게 골랐어요' };
  }

  // o: {mine:{판:답}, peerOn:{판:때}, pair, seen:{판:1}}. 판마다 지금 어디까지 왔는지.
  // new 아직 안 고름, turn 상대는 골랐고 내 차례, wait 나는 골랐고 상대를 기다림, open 둘 다 고름, half 혼자 고름
  const stateOf = (k, o) => {
    const me = full(o.mine?.[k]), peer = !!o.pair && !!o.peerOn?.[k];
    return me ? peer ? 'open' : o.pair ? 'wait' : 'half' : peer ? 'turn' : 'new';
  };
  // 먼저 볼 것: 막 열린 것, 내 차례, 아직 한 번도 안 했으면 첫 판. 그 밖에는 목록.
  function next(o) {
    const S = SETS.map(s => [s.k, stateOf(s.k, o)]), pick = f => S.find(f)?.[0];
    const fresh = pick(([k, v]) => v === 'open' && !o.seen?.[k]); if (fresh) return { v: 'open', k: fresh };
    const turn = pick(([, v]) => v === 'turn'); if (turn) return { v: 'turn', k: turn };
    if (S.every(([, v]) => v === 'new')) return { v: 'first', k: S[0][0] };
    return { v: 'list', k: '' };
  }
  const after = (k, o) => { const i = SETS.findIndex(s => s.k === k), R = SETS.slice(i + 1).concat(SETS.slice(0, i)); return R.find(s => /^(turn|new)$/.test(stateOf(s.k, o))) || null; };

  // 가보니 하트. 왼쪽 빨강이 나, 오른쪽 살구가 상대. 비어 있는 쪽은 선으로만 그린다.
  const HP = 'M12 20.8S2.8 15.3 2.8 8.9A5 5 0 0 1 12 6.1a5 5 0 0 1 9.2 2.8c0 6.4-9.2 11.9-9.2 11.9Z', LEFT = 'M12 20.8S2.8 15.3 2.8 8.9A5 5 0 0 1 12 6.1', RIGHT = 'M12 20.8S21.2 15.3 21.2 8.9A5 5 0 0 0 12 6.1';
  const heart = (l, r, px) => '<svg class="tgH" viewBox="2 3 20 19" width="' + px + '" height="' + Math.round(px * .95) + '" aria-hidden="true">' + (l && r ? '' : '<path d="' + (l ? RIGHT : r ? LEFT : HP) + '" fill="none" stroke="#FFC09C" stroke-width="' + (px > 100 ? .5 : 1.2) + '" stroke-linejoin="round"/>') + (l ? '<path d="' + LEFT + 'Z" fill="#FF4F38"/>' : '') + (r ? '<path d="' + RIGHT + 'Z" fill="#FFC09C"/>' : '') + '</svg>';

  // 내 기록 맨 위 한 줄. 이름은 이미 안전하게 바꾼 글을 받는다.
  function row(o, name) {
    const n = next(o), S = SETS.map(s => stateOf(s.k, o)), c = v => S.filter(x => x === v).length, t = setOf(n.k)?.t;
    const [l, r, b, s] = n.v === 'open' ? [1, 1, t + ' 하트가 열렸어요', '둘이 고른 답을 볼 수 있어요'] :
      n.v === 'turn' ? [0, 1, name + ' 님이 ' + t + ' 다섯 개를 골랐어요', '나도 고르면 열려요'] :
      n.v === 'first' ? [0, 0, '우리 취향 맞춰 보기', '좋은 쪽을 다섯 번 고르면 돼요'] :
      c('open') ? [1, 1, '취향 하트 ' + c('open') + '개', c('wait') ? name + ' 님을 기다리는 판 ' + c('wait') + '개' : c('new') ? '아직 안 고른 판 ' + c('new') + '개' : '네 판을 모두 맞춰 봤어요'] :
      [1, 0, '취향 하트 반쪽 ' + (c('wait') + c('half')) + '개', o.pair ? name + ' 님이 고르면 열려요' : '같이 할 사람이 고르면 열려요'];
    return '<button type="button" class="tgRow" data-tggo>' + heart(l, r, 34) + '<span><b>' + b + '</b><small>' + s + '</small></span></button>';
  }

  const top = (at, dots) => '<header class="tgTop"><button type="button" class="tgX" data-tgx aria-label="닫기"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button>' + (dots ? '<span class="tgDots" role="img" aria-label="다섯 개 중 ' + KO[at + 1] + ' 번째">' + [0, 1, 2, 3, 4].map(i => '<i' + (i <= at ? ' class="on"' : '') + '></i>').join('') + '</span>' : '') + '</header>';
  const play = (k, at) => { const q = setOf(k).q[at]; return '<div class="tgPlay" role="group" aria-label="' + setOf(k).t + ', 어느 쪽이 좋아요?">' + [0, 1].map(i => '<button type="button" data-tgp="' + i + '"><b>' + q[i] + '</b></button>').join('') + '</div>' + top(at, true); };
  const foot = (b, L) => '<footer class="tgFoot">' + (L.length ? '<p>' + L.map(([a, t]) => '<button type="button" class="tgLink" ' + a + '>' + t + '</button>').join('') + '</p>' : '') + (b ? '<button type="button" class="tgGo" ' + b[0] + '>' + b[1] + '</button>' : '') + '</footer>';
  // late: 둘 다 골랐는데 상대 답을 아직 받지 못한 때
  function wait(k, o, name, late) {
    const n = after(k, o), more = n ? [['data-tgn="' + n.k + '"', '다음은 ' + n.t]] : [['data-tgl', '하트 모아 보기']];
    return top() + '<div class="tgWait">' + heart(1, 0, 210) + '<h2>' + (late ? '하트를 여는 중이에요' : o.pair ? '이제 ' + name + ' 님 차례예요' : '하트 반쪽이 생겼어요') + '</h2><p role="status">' + (late ? '인터넷이 느리면 조금 걸려요' : o.pair ? '둘 다 고르면 같이 열려요' : '나머지는 같이 다닐 사람이 채워요') + '</p></div>' +
      (late ? foot(['data-tgretry', '다시 열기'], more) : foot(o.pair ? ['data-tgask', name + ' 님에게 알리기'] : ['data-tginv', '같이 할 사람 부르기'], [['data-tgn="' + k + '"', '내 답 고치기'], ...more]));
  }
  function result(k, o, peer, name) {
    const m = match(k, o.mine[k], peer), n = after(k, o); if (!m) return '';
    return top() + '<div class="tgRes"><div class="tgPct">' + heart(1, 1, 86) + '<div><h2>' + (m.n ? m.pct + '%' : setOf(k).t) + '</h2><p>' + m.line + '</p></div></div>' +
      (m.apart.length ? '<h3>다르게 골랐어요</h3>' + m.apart.map(x => '<dl><div><dt>나</dt><dd>' + x.me + '</dd></div><div><dt>' + name + '</dt><dd>' + x.peer + '</dd></div></dl>').join('') + '<p class="tgTalk">' + m.apart[0].talk + '</p>' : '') +
      (m.same.length ? '<h3>둘 다 골랐어요</h3><ul>' + m.same.map(x => '<li>' + heart(1, 1, 20) + x + '</li>').join('') + '</ul>' : '') + '</div>' +
      foot(n ? ['data-tgn="' + n.k + '"', '다음은 ' + n.t] : ['data-tgl', '하트 모아 보기'], []);
  }
  function list(o, peers, name) {
    return top() + '<div class="tgList"><h2>취향 하트</h2>' + SETS.map(s => {
      const v = stateOf(s.k, o), m = v === 'open' ? match(s.k, o.mine[s.k], peers[s.k]) : null;
      return '<button type="button" data-tgo="' + s.k + '">' + heart(/^(open|wait|half)$/.test(v), /^(open|turn)$/.test(v), 44) + '<span><b>' + s.t + '</b><small>' + (v === 'open' ? m ? m.line : '둘 다 골랐어요' : v === 'turn' ? '내 차례예요' : v === 'wait' ? name + ' 님 차례예요' : v === 'half' ? '반쪽이 있어요' : '다섯 개 고르기') + '</small></span></button>';
    }).join('') + '</div>';
  }
  // 대화창에 보낼 글. 내가 고른 답은 적지 않는다.
  const askText = (k, url) => '나는 ' + setOf(k).t + ' 취향 다섯 개를 골랐어. 너는 어느 쪽이야?\n둘 다 고르면 같이 열려.\n' + url;
  return { SETS, setOf, full, match, stateOf, next, after, heart, row, play, wait, result, list, askText };
});
