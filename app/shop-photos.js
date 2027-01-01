// app/shop-photos.js — 가게 이름으로 다음 블로그 글의 작은 사진과 동네 맛집 영상을 그때그때 찾아 보인다.
// 사진의 권리는 글쓴이에게 있다. 카카오가 준 작은 사진(가로세로 130)보다 키워 보이지 않고, 누르면 원래 글로 간다. 저장하지 않고, 공유하는 그림이나 맨 위 큰 사진에도 쓰지 않는다.
// 글쓴이는 사진 아래 '사진 내리기 요청'로 빼 달라고 할 수 있다(mailto, 앱은 아무것도 받지 않는다). 요청이 오면 HIDE에 적는다.
// 블로그 이름은 가게 설명처럼 읽히지 않게 사진에 붙이지 않는다. 가게 화면에서는 사진 바로 아래에 '사진 출처: 이름'으로, 여러 가게를 늘어놓은 화면에서는 맨 아래 '사진 출처'에 모아 원래 글 링크와 함께 밝힌다(저작권법 제37조).
// 가게 하나를 보는 화면은 물론, 가까운 가게 목록과 첫 화면 추천에도 가게마다 한 장에서 세 장까지 쓸 수 있다고 카카오가 답했다(2026-12-28, https://devtalk.kakao.com/t/thumbnail/153899).
// 묻고 허락받은 조건이라 꼭 지킨다: 사진마다 블로그 이름과 원래 글 링크, 저장하지 않기. 글의 문장은 묻지 않았으므로 옮기지 않고 제목과 링크만 보인다(https://devtalk.kakao.com/t/daum-api/151770).
// 글 제목에 가게 이름이 있고 제목이나 글에 동네 이름이 있으며, 그 가게가 주인공인 글일 때만 그 가게 사진으로 본다. 아니면 비워 둔다.
// 브라우저에서는 window.ShopPhotos, Node 시험에서는 require()로 쓴다.
(function (root, factory) {
  const api = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = api;
  else if (root) root.ShopPhotos = api;
})(typeof window !== 'undefined' ? window : null, function (root) {
  'use strict';

  // 중계 주소(worker/photos, photo-relay.yml이 올린다. 공개돼도 된다). 비어 있으면 아무것도 찾지 않고 자리도 보이지 않는다.
  const RELAY = 'https://uriteo-photos.geunhyukyang.workers.dev';
  // 카카오가 다음 검색을 끝내는 때(2027년 4월 2일 0시, https://devtalk.kakao.com/t/daum-api-daum-search-api-new-usage-suspension-and-end-of-service/152877). 그때부터 저절로 묻지 않고
  // 한국관광공사 사진만 쓴다.
  const END = Date.parse('2027-04-02T00:00:00+09:00');
  // 글쓴이가 빼 달라고 한 글이나 블로그의 주소. 여기 적으면 그 글은 사진도 제목도 안 보인다. 블로그 주소만 적으면 그 블로그의 글이 모두 빠진다.
  const HIDE = [];
  const bare = u => String(u || '').replace(/^https?:\/\/(?:www\.|m\.)?/i, '').replace(/[?#].*$/, '').replace(/\/+$/, '').toLowerCase();
  const hidden = u => api.HIDE.some(h => { const a = bare(u), b = bare(h); return !!b && (a === b || a.startsWith(b + '/')); });
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const text = s => String(s || '').replace(/<[^>]*>/g, '').replace(/&(lt|gt|quot|amp|#0?39);/g, (m, k) => ({ lt: '<', gt: '>', quot: '"', amp: '&' })[k] || "'").trim();
  const plain = s => text(s).toLowerCase().replace(/[^0-9a-z가-힣]/g, '');
  const relay = () => Date.now() < END ? api.RELAY.replace(/\/$/, '') : '';

  // "서울 성동구 성수동1가 685" → ['성수', '성동구']. 한 글자만 남는 이름(중구)은 그대로 쓴다.
  // "이동읍"의 이동처럼 흔한 낱말이 되는 이름은 줄이지 않는다. 다른 지역 글의 "이동"과 맞아 버린다.
  const WORD = /^(이동|자동|활동|운동|행동|공동|감동|작동|출동|충동|노동|아동|변동|연동|가동|거리|정리|처리|관리|요리|자리|우리|소리|유리|방면|정면|측면|전면|화면|표면)$/;
  function areas(addr) {
    const t = String(addr || '').split(/\s+/), cut = (w, re) => { const s = w.replace(re, ''); return s.length > 1 && !WORD.test(s) ? s : w; };
    return [...t.filter(w => /[가-힣]\d*(동|동\d*가|읍|면|리)$/.test(w)).map(w => cut(w, /\d*(동\d*가?|읍|면|리)$/)), ...t.filter(w => /[가-힣](구|군|시)$/.test(w) && !/(특별|광역)/.test(w))].filter((w, i, a) => w.length > 1 && a.indexOf(w) === i);
  }
  // 길 주소에는 동 이름이 없어 지번 주소(jb)를 함께 본다.
  const where = p => [p?.jb, p?.addr].filter(Boolean).join(' ');
  const query = p => [areas(where(p))[0], text(p.name)].filter(Boolean).join(' ').slice(0, 80);
  // 그 가게가 주인공인 글만 쓴다. 제목에 이름이 있어도 옆집을 찾아가는 길잡이거나("삼청동수제비 옆 …"), 여러 곳을 묶은 글이면 사진이 다른 가게의 것일 수 있어 뺀다.
  const MANY = /투어|코스|모음|총정리|베스트|리스트|나들이|산책|당일치기|브이로그|vlog|하루|쉬는 방법|에서.{1,14}까지|(?:top|best)\s*\d|\d+\s*(?:곳|군데|선)(?![가-힣])/i;
  function own(title, name) {
    const N = [...plain(name)], t = text(title), m = N.length > 1 && t.match(new RegExp(N.map(c => c.replace(/[a-z]/, z => '[' + z + z.toUpperCase() + ']')).join('[^0-9a-zA-Z가-힣]*')));
    if (!m) return true;
    const a = t.slice(m.index + m[0].length), b = t.slice(0, m.index), rest = plain(b + ' ' + a);
    return !(/^["'”’)\]\s]*(?:바로\s*)?(?:옆|뒤|앞|맞은편|건너편|근처|인근|주변|지나)/.test(a) || /^\s*(?:에서\s*)?(?:먹고|갔다가|들렀다|들러|찍고)/.test(a) || /^(?:이랑|랑|하고)\s/.test(a) ||
      /^\s*(?:[&+→>]|,[^,]{1,20},)\s*\S/.test(a) || /[&+→>]\s*$/.test(b) || MANY.test(rest) || MANY.test(b + a));
  }
  // 제목이 다른 시군구의 가게라고 밝힌 글은 이름이 같아도 남의 가게다("홍성 맛집 장어촌"). 우리 동네 이름도 함께 있으면 그대로 본다.
  const CITY = '가평 강릉 강진 강화 거제 거창 경산 경주 계룡 고령 고성 고양 고창 고흥 곡성 공주 과천 광명 광양 광주 괴산 구례 구리 구미 군산 군위 군포 금산 기장 김제 김천 김포 김해 나주 남양주 남원 남해 논산 단양 달성 담양 당진 동두천 동해 목포 무안 무주 문경 밀양 보령 보성 보은 봉화 부안 부여 부천 사천 산청 삼척 상주 서귀포 서산 서천 성남 성주 속초 수원 순창 순천 시흥 신안 아산 안동 안산 안성 안양 양구 양산 양양 양주 양평 여수 여주 연천 영광 영덕 영동 영암 영양 영월 영주 영천 예산 예천 오산 옥천 옹진 완도 완주 용인 울릉 울주 울진 원주 음성 의령 의성 의왕 의정부 이천 익산 인제 임실 장성 장수 장흥 전주 정선 정읍 제주 제천 증평 진도 진안 진주 진천 창녕 창원 천안 철원 청도 청송 청양 청주 춘천 충주 칠곡 태백 태안 통영 파주 평창 평택 포천 포항 하남 하동 함안 함양 함평 합천 해남 홍성 홍천 화성 화순 화천 횡성 서울 부산 대구 인천 대전 울산 세종'.split(' ');
  function away(title, p) {
    const t = ' ' + text(title).split(text(p?.name)).join(' ') + ' ', W = where(p), at = c => new RegExp('(^|[^가-힣])' + c + '(시|군|읍|역|시내)?(?=[^가-힣]|맛집|카페)').test(t);
    if (areas(W).some(a => t.includes(a))) return false;
    return CITY.some(c => !W.includes(c) && at(c));
  }
  function pick(docs, p, max) {
    const n = plain(p?.name), A = areas(where(p)).map(plain), out = [], seen = new Set();
    if (n.length < 2 || !A.length) return out;
    for (const d of Array.isArray(docs) ? docs : []) {
      const title = plain(d.title), img = String(d.img || '').replace(/^http:/, 'https:'), url = String(d.url || '');
      if (!title.includes(n) || !own(d.title, p.name) || away(d.title, p) || !A.some(a => (title.replace(n, ' ') + ' ' + plain(d.text)).includes(a))) continue;
      if (!/^https:\/\/[a-z0-9.-]+\.(kakaocdn|daumcdn)\.net\/[^\s"'<>]+$/i.test(img) || !/^https?:\/\/[^\s"'<>]+$/i.test(url) || hidden(url) || seen.has(img)) continue;
      seen.add(img); out.push({ img, url, by: text(d.by) || '블로그', title: text(d.title) });
      if (out.length >= (max || 8)) break;
    }
    return out;
  }

  // 앱을 켜 둔 동안만 기억한다. 못 받은 것은 기억하지 않아 다음에 다시 찾는다.
  const kept = new Map();
  let off = 0;
  function ask(way, q) {
    const u = relay() + (/\/exec$/.test(relay()) ? '?way=' + way + '&q=' : '/' + way + '?q=') + encodeURIComponent(q);
    if (!relay() || q.length < 2 || Date.now() < off) return Promise.resolve([]);
    if (!kept.has(u)) kept.set(u, root.fetch(u, { cache: 'no-store', credentials: 'omit' }).then(r => {
      // 하루 횟수를 다 쓰면 한동안 묻지 않는다.
      if (!r.ok) return { error: r.status }; return r.json();
    }).then(L => {
      if (L?.error === 503) off = Date.now() + 30 * 60000;
      if (L?.error === 429) off = Date.now() + 60000;
      if (!Array.isArray(L)) throw Error(L?.error); return L;
    }).catch(() => { kept.delete(u); return []; }));
    return kept.get(u);
  }
  const find = async (p, max) => pick(await ask('blog', query(p)), p, max);
  // 다녀온 글. 느낌이 담긴 글을 골라 제목과 블로그 이름, 원래 글로 가는 길만 보인다. 문장(t)은 고르는 데만 쓰고 화면에 옮기지 않는다.
  // 협찬 글은 빼고, 아쉽다는 글이 있으면 하나는 꼭 넣는다. 저장하지 않는다.
  const LIKE = /맛있|존맛|꿀맛|친절|분위기|또 ?(가|올|방문)|재방문|최고|만족|훌륭|푸짐|신선|깔끔|부드럽|부드러|촉촉|바삭|감동|추천/, SORRY = /별로|실망|아쉬|아쉽|불친절|비추|맛없|노맛|최악|불쾌|그저 ?그|기대 ?이하/, PAID = /협찬|제공 ?받|체험단|원고료|소정의|지원 ?받|무상 ?제공|서포터즈|초대 ?받/;
  // 주소·영업 안내만 늘어놓은 문장(예: "경기도 성남시 … 1층 113호")은 실제 감상 문장보다 뒤로 미룬다.
  const ADDR = /(?:특별시|광역시|특별자치시|특별자치도|[가-힣]{1,4}도)\s+[가-힣]{1,6}(?:시|군|구)|[가-힣]{1,6}(?:시|군|구)\s+[가-힣0-9]{1,8}(?:읍|면|동|가|리)(?:\s|\d)|[가-힣]{1,8}(?:로|길)\s*\d+(?:-\d+)?|[가-힣0-9]{1,8}(?:번지|층|호)(?:\s|$|[.,·)])|(?:영업\s?시간|브레이크\s?타임|휴무일|주차\s?(?:가능|불가|요망|장)|예약\s?(?:문의|필수)|전화\s?(?:문의|예약|번호)|오시는\s?길|찾아오시는\s?길)/;
  function lines(docs, p, max) {
    const n = plain(p?.name), A = areas(where(p)).map(plain), seen = new Set(), all = [];
    if (n.length < 2 || !A.length) return all;
    for (const d of Array.isArray(docs) ? docs : []) {
      const title = plain(d.title), body = text(d.text), url = String(d.url || '');
      if (!title.includes(n) || !own(d.title, p.name) || away(d.title, p) || !A.some(a => (title.replace(n, ' ') + ' ' + plain(body)).includes(a)) || !/^https?:\/\/[^\s"'<>]+$/i.test(url) || hidden(url) || seen.has(url) || PAID.test(title + body.replace(/\s+/g, ' '))) continue;
      const S = body.replace(/([.!?~])\s+/g, '$1\n').split(/\s{2,}|…|\.{2,}|\n/).map(s => s.trim()).filter(s => s.length >= 8 && s.length <= 90 && !/https?:|\d{2,4}-\d{3,4}-\d{4}|#|@/.test(s));
      const pickLine = L => L.find(s => SORRY.test(s)) || L.find(s => LIKE.test(s) && !SORRY.test(s));
      const t = pickLine(S.filter(s => !ADDR.test(s))); if (!t) continue;
      seen.add(url); all.push({ t, title: text(d.title), url, by: text(d.by) || '블로그', bad: SORRY.test(t) });
    }
    const k = max || 3, B = all.filter(x => x.bad), G = all.filter(x => !x.bad), b = G.length >= k ? B.slice(0, 1) : B;
    return [...G.slice(0, k - b.slice(0, 1).length), ...b].slice(0, k);
  }
  // 후기 자리에 보일 글 제목. 느낌이 담긴 글을 먼저 쓰고, 모자라면 협찬이 아닌 다른 글의 제목으로 채운다. 가게 이름뿐인 제목은 후기가 아니라 뺀다.
  function titles(docs, p, max) {
    const n = plain(p?.name), A = areas(where(p)).map(plain), out = [], seen = new Set(), add = x => { const t = plain(x.title); if (out.length < max && t.length > n.length + 5 && !seen.has(t)) { seen.add(t); out.push({ title: x.title, url: x.url, by: x.by }); } };
    if (n.length < 2 || !A.length) return out;
    lines(docs, p, max).forEach(add);
    for (const d of Array.isArray(docs) ? docs : []) { const t = plain(d.title), url = String(d.url || ''); if (t.includes(n) && own(d.title, p.name) && !away(d.title, p) && A.some(a => (t.replace(n, ' ') + ' ' + plain(d.text)).includes(a)) && /^https?:\/\/[^\s"'<>]+$/i.test(url) && !hidden(url) && !PAID.test(text(d.title) + text(d.text))) add({ title: text(d.title), url, by: text(d.by) || '블로그' }); }
    return out;
  }
  const says = async (p, max) => lines(await ask('blog', query(p)), p, max);
  // 목록 카드에 붙일 한 벌: 같은 블로그 검색 한 번에서 사진과 다녀온 글 하나를 함께 꺼낸다(저장하지 않는다).
  async function evidence(p, max) {
    const docs = await ask('blog', query(p));
    return { pics: pick(docs, p, max || 3), lines: lines(docs, p, 1), says: titles(docs, p, 2) };
  }
  // 재생할 수 있는 유튜브 영상만, 받은 차례 그대로. DateMedia.clipsHTML에 그대로 넣는다.
  async function clips(area) {
    const L = await ask('video', String(area || '') + ' 맛집');
    return L.map(x => ({ v: root.ShareIn?.readLink(x.url), title: text(x.title), by: text(x.by) })).filter(x => x.v?.site === 'youtube' && x.v.id && x.title).slice(0, 8).map(x => ({ id: x.v.id, title: x.title, by: x.by }));
  }

  // 이름과 자리가 모두 맞는 관광공사 사진 한 장. 자료가 아직 없으면 빈 글자.
  async function tour(p) {
    const M = root.DateMedia, ll = [+p.lat, +p.lng];
    if (!M || !p.lat || !p.lng || !ll.every(Number.isFinite)) return '';
    const hit = M.match(p, Object.values(await M.places(ll)).flat());
    return hit ? '<span class="dmCard spTour">' + M.photo(hit) + '</span>' : '';
  }

  // 사진 자리. 관광공사 사진을 먼저, 이어서 블로그 사진을 넣는다. 안에 링크가 들어가므로 단추 안에 넣지 않는다. 화면에 넣은 뒤 fill()을 부른다.
  const slot = (p, max) => relay() || (root?.DateMedia && p.lat && p.lng) ? '<span class="spSlot' + (relay() ? ' may' : '') + '" data-la="' + esc(p.lat) + '" data-ln="' + esc(p.lng) + '" data-sn="' + esc(p.name) + '" data-sa="' + esc(where(p)) + '" data-max="' + (max || 1) + '"></span>' : '';
  const photosHTML = L => L.map(x => '<a class="spPic" href="' + esc(x.url) + '" target="_blank" rel="noopener noreferrer" aria-label="' + esc(x.title) + ' 글 보기"><img src="' + esc(x.img) + '" alt="" decoding="async" referrerpolicy="no-referrer" onerror="this.parentNode.remove()"></a>').join('');
  // 사진 출처 한 줄. 목록에서는 감추고(big.css) 화면 맨 아래 '사진 출처'가 이것을 모아 보인다. url이 없으면 한국관광공사다.
  const KTO = { by: '한국관광공사' };
  // 내려 달라는 메일. 어느 가게의 어느 글인지 미리 적어 둔다.
  const offMail = (name, L) => 'mailto:geunhyukyang@gmail.com?subject=' + encodeURIComponent('[가보니] 블로그 사진 내리기 요청') + '&body=' + encodeURIComponent((name ? '가게: ' + name + '\n' : '') + '내릴 사진이 있는 글 주소:\n' + (L || []).filter(x => x.url).map(x => x.url).join('\n'));
  const byHTML = (L, name) => L.length ? '<p class="phBy" data-n="' + esc(name) + '">사진 출처: ' + L.map(x => x.url ? '<a href="' + esc(x.url) + '" target="_blank" rel="noopener noreferrer">' + esc(x.by) + '</a>' : '<span>' + esc(x.by) + '</span>').join(' ') + (L.some(x => x.url) ? '<a class="phOff" href="' + esc(offMail(name, L)) + '">사진 내리기 요청</a>' : '') + '</p>' : '';
  // 눈에 들어온 자리만 찾는다. 맞는 사진이 없으면 none이 붙어 자리가 사라진다.
  let eye = null;
  async function load(el) {
    const d = el.dataset, max = +d.max || 1, p = { name: d.sn, addr: d.sa, lat: d.la, lng: d.ln };
    const T = await tour(p).catch(() => ''), L = T && max < 2 ? [] : await find(p, max - (T ? 1 : 0));
    el.innerHTML = T + photosHTML(L); el.insertAdjacentHTML('afterend', byHTML([...(T ? [KTO] : []), ...L], p.name)); el.classList.add(T || L.length ? 'on' : 'none');
  }
  function fill(box) {
    eye = eye || (root.IntersectionObserver ? new root.IntersectionObserver(E => E.forEach(e => { if (e.isIntersecting) { eye.unobserve(e.target); load(e.target); } }), { rootMargin: '200px' }) : { observe: load });
    (box || root.document).querySelectorAll('.spSlot:not([data-on])').forEach(el => { el.dataset.on = 1; eye.observe(el); });
  }

  const CSS = '.spSlot{display:flex;gap:4px;overflow-x:auto;scrollbar-width:none}.spSlot.may{min-height:130px}.spSlot::-webkit-scrollbar{display:none}.spSlot.none{display:none}' +
    '.spPic{flex:none;width:130px;color:#716B67;text-decoration:none}' +
    '.dmCard.spTour{width:130px;color:#716B67}.spTour .dmPic{height:130px;border-radius:0}' +
    '.spPic img{display:block;width:130px;height:130px;object-fit:cover;background:#EFF1F4}';
  const api = { RELAY, END, HIDE, hidden, offMail, rest: () => Math.max(0, off - Date.now()), areas, query, own, pick, find, lines, titles, says, evidence, clips, slot, photosHTML, byHTML, KTO, fill, CSS };
  return api;
});
