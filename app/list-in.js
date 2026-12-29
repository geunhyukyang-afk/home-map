// app/list-in.js — 네이버 지도에 저장해 둔 내 목록을 옮겨 오는 부품: 본인이 붙여 넣은 글에서 가게 이름과 주소를 읽는다.
// 링크는 열지 않는다. 네이버에는 아무것도 묻지 않고, 로그인도 받지 않는다. 읽은 것만 돌려주고 지어내지 않는다.
// 브라우저에서는 window.ListIn, Node 시험에서는 require()로 쓴다.
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else if (root) root.ListIn = api;
})(typeof window !== 'undefined' ? window : null, function () {
  'use strict';

  // 네이버 약관을 확인할 때까지 가져오기를 꺼 둔다(2026-12-30). 켤 때는 true로 바꾼다. 이미 가져온 곳을 보고 지우는 것은 꺼 두어도 된다.
  const ON = false;
  const MAX = 1000, LONG = 200000;
  const SD = '서울|부산|대구|인천|광주|대전|울산|세종|경기|강원|충북|충남|전북|전남|경북|경남|제주|충청북|충청남|전라북|전라남|경상북|경상남';
  // 시도로 시작하고 바로 뒤에 시군구가 오거나, 동이나 길 이름에 번호가 붙은 곳부터 줄 끝까지를 주소로 본다.
  const ADDR = new RegExp('(?:^|[\\s,(·|])((?:' + SD + ')(?:특별자치시|특별자치도|특별시|광역시|도|시)?\\s+(?:[가-힣]+(?:시|군|구)(?=\\s|$)|[가-힣0-9·]+(?:읍|면|동|로|길|가|리)\\s*(?:산\\s*)?\\d).*)$');
  // 목록 화면에 함께 적혀 있는 단추와 상태. 가게 이름이 아니다.
  const NOISE = /^(?:\[?네이버\s*지도\]?|저장(?:됨|한 장소|하기)?|공유(?:하기)?|더\s*보기|접기|닫기|삭제|편집|수정|메모(?: ?추가)?|길찾기|출발|도착|경유|예약|주문|전화|거리뷰|홈|주변|지도|목록|리스트|전체|정렬|최신순|최근 저장순|등록순|이름순|거리순|공개|비공개|일부 ?공개|네이버페이|쿠폰|톡톡|이미지|사진|별점.*|리뷰.*|방문자 ?리뷰.*|블로그 ?리뷰.*|영업 ?(?:중|종료|전|시작).*|곧 영업.*|브레이크 ?타임.*|라스트 ?오더.*|오늘 휴무.*|정기 ?휴무.*|폐업.*|정보 ?없음|위치가 변경된.*|\d{1,2}:\d{2}.*|장소\s*[\d,]+.*|[\d,.]+\s*(?:개|곳|건|명|km|m|점|\+)?|\d{4}[.\-/]\s?\d{1,2}[.\-/]\s?\d{1,2}\.?|0\d{1,3}-\d{3,4}-\d{4}|[^가-힣a-z0-9]+)$/i;
  // 이름 아래에 따로 적히는 업종.
  const KIND = /^(?:음식점|한식|양식|중식|일식|분식|아시아음식|베트남음식|태국음식|인도음식|멕시코,?남미음식|이탈리아음식|프랑스음식|스페인음식|한정식|백반,?가정식|육류,?고기요리|소고기구이|돼지고기구이|닭갈비|치킨,?닭강정|닭요리|족발,?보쌈|곱창,?막창,?양|국밥|국수|칼국수,?만두|만두|냉면|찌개,?전골|감자탕|해장국|곰탕,?설렁탕|삼계탕|추어탕|해물,?생선요리|생선회|초밥,?롤|일본식라면|돈가스|덮밥|우동,?소바|샤브샤브|이자카야|오뎅,?꼬치|스테이크,?립|피자|햄버거|브런치|샌드위치|패스트푸드|뷔페|카페|카페,?디저트|디저트|베이커리|도넛|와플|케이크전문|아이스크림|빙수|차|바\(BAR\)|요리주점|맥주,?호프|와인|술집|포장마차|종합분식|떡볶이|김밥|도시락,?컵밥|죽|장어,?먹장어요리|조개요리|게요리|아귀찜,?해물찜|낙지요리|오리요리|양갈비|양꼬치|두부요리|한식뷔페|다이어트,?샐러드|공원|도시공원|근린공원|전시관|미술관|박물관|영화관|노래방|만화방|방탈출카페|테마파크|유원지|관광농원|호텔|모텔|펜션|게스트하우스|캠핑,?야영장|글램핑장|관람,?체험|복합문화공간|서점|소품샵|전통시장|백화점|수목원,?식물원|해수욕장,?해변|호수|산|기타)$/;

  const tidy = s => String(s == null ? '' : s).replace(/[\u200b-\u200f\u202a-\u202e\u2060\ufeff]/g, '').replace(/[\u00a0\u3000]/g, ' ').replace(/\s+/g, ' ').trim();
  const same = s => tidy(s).toLowerCase().replace(/[^가-힣a-z0-9\u3040-\u30ff\u4e00-\u9fff]/g, '');
  const name = s => tidy(s).replace(/^(?:\d{1,4}[.)]\s+|[-•·*▪️✓☑]+\s*)/, '').replace(/[\s,|·:-]+$/, '').slice(0, 60);
  const addr = s => tidy(s).replace(/\s*(?:복사|지도|지번|도로명)\s*$/, '').slice(0, 120);

  // 표로 옮긴 글: 첫 줄에 이름 칸의 제목이 있고 쉼표나 탭으로 나뉘어 있다.
  function table(text) {
    const at = text.indexOf('\n'), head = at < 0 ? '' : text.slice(0, at), cut = head.includes('\t') ? '\t' : ',';
    const H = cells(head, cut)[0] || [], find = re => H.findIndex(h => re.test(tidy(h)));
    const n = find(/^(?:이름|장소명?|상호명?|가게(?: ?이름)?|업체명?|name|title)$/i);
    if (H.length < 2 || n < 0) return null;
    let a = find(/^(?:도로명 ?주소)$/); if (a < 0) a = find(/주소|address/i);
    const c = find(/^(?:분류|카테고리|업종|종류|category)$/i);
    return cells(text.slice(at + 1), cut).map(R => ({ n: name(R[n]), a: a < 0 ? '' : addr(R[a]), c: c < 0 ? '' : tidy(R[c]).slice(0, 40) })).filter(x => x.n);
  }
  function cells(text, cut) {
    const R = []; let row = [], v = '', q = false;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (q) { if (ch === '"') { if (text[i + 1] === '"') { v += '"'; i++; } else q = false; } else v += ch; }
      else if (ch === '"' && !v) q = true;
      else if (ch === cut) { row.push(v); v = ''; }
      else if (ch === '\n') { row.push(v); R.push(row); row = []; v = ''; }
      else if (ch !== '\r') v += ch;
    }
    if (v || row.length) { row.push(v); R.push(row); }
    return R;
  }

  // 화면에서 긁은 글: 주소가 나올 때마다 바로 앞의 이름과 묶는다. 앞줄이 메모일 수도 있어 다른 후보(alt)도 남긴다.
  function lines(text) {
    const out = [], loose = []; let wait = [], kind = '', any = false;
    for (const raw of text.split(/\n/)) {
      const s = tidy(raw.replace(/https?:\/\/\S+/gi, ' ').replace(/\t/g, ' ')).replace(/^\[네이버\s*지도\]\s*/, '');
      if (!s || NOISE.test(s)) continue;
      const m = s.match(ADDR);
      if (m) {
        any = true;
        const before = name(s.slice(0, m.index)), L = [...(before && !NOISE.test(before) && !KIND.test(before) ? [before] : []), ...wait.slice().reverse()];
        if (L.length) out.push({ n: L[0], a: addr(m[1]), c: kind, ...(L.length > 1 ? { alt: L.slice(1, 3) } : {}) });
        loose.push(...wait.slice(0, -1)); wait = []; kind = '';
      } else if (KIND.test(s)) { if (wait.length) kind = s; }
      else { const n = name(s); if (n && !NOISE.test(n)) wait.push(n); }
    }
    // 주소가 하나도 없는 글은 한 줄을 한 곳으로 본다. 주소가 있는 글에서 남은 줄은 메모일 때가 많아 버린다.
    return any ? out : wait.map(n => ({ n, a: '', c: '' }));
  }

  // 글 → { items:[{n 이름, a 주소, c 업종, alt 다른 이름 후보}], link 링크만 있는지, more 넘쳐서 뺀 수 }
  function read(text) {
    const t = String(text == null ? '' : text).slice(0, LONG).replace(/\r\n?/g, '\n').replace(/^\ufeff/, ''), url = /https?:\/\/\S+/i.test(t);
    const seen = new Set(), all = (table(t.trim()) || lines(t)).filter(x => { const k = same(x.n) + '|' + same(x.a); if (!same(x.n) || seen.has(k)) return false; seen.add(k); return true; });
    // 목록 링크를 공유하면 목록 이름과 링크만 온다. 목록 이름을 가게로 읽지 않는다.
    const link = url && !all.some(x => x.a) && all.length < 2;
    return { items: link ? [] : all.slice(0, MAX), link, more: link ? 0 : Math.max(0, all.length - MAX) };
  }

  // 지도에 물을 주소: 건물 이름과 층, 호를 뗀 도로명이나 지번까지.
  function spot(a) {
    const s = addr(a).replace(/\([^)]*\)/g, ' ').replace(/,.*$/, '');
    const m = s.match(/^(.*?(?:로|길)\s*(?:지하\s*)?\d+(?:-\d+)?)(?!\d|-\d|번?[가-힣]?길)/) || s.match(/^(.*?(?:동|리|가|읍|면)\s+(?:산\s*)?\d+(?:-\d+)?)(?!\d|-\d)/);
    return tidy(m ? m[1] : s);
  }
  const exact = a => /(?:로|길)\s*(?:지하\s*)?\d|(?:동|리|가|읍|면)\s+(?:산\s*)?\d/.test(addr(a));

  // 지점 이름을 뗀 이름. 지도에는 지점 없이 적힌 가게가 있다.
  const stem = s => tidy(s).replace(/\s+\S*점$/, '');

  // 찾은 곳들 가운데 같은 가게를 고른다. 번지까지 아는 곳(near 2)은 한쪽 이름이 다른 쪽을 품으면 가장 가까운 곳, 동네만 아는 곳(1)은 이름이 똑같은 곳, 주소를 모르면 똑같은 이름이 하나뿐일 때만 맞다고 본다.
  function match(it, L, near) {
    const N = [it.n, ...(it.alt || [])].map(same).filter(Boolean), P = (L || []).filter(p => p && p.id);
    for (const n of N) {
      const E = P.filter(p => same(p.name) === n);
      if (near ? E.length : E.length === 1) return E[0];
      if (near > 1 && n.length > 1) { const H = P.filter(p => { const m = same(p.name); return m.length > 1 && (m.startsWith(n) || n.startsWith(m)); }); if (H.length) return H.sort((a, b) => (a.dist || 0) - (b.dist || 0))[0]; }
    }
    return null;
  }

  // 같은 곳이면 늘 같은 번호가 나온다. 두 번 붙여 넣어도 겹치지 않는다.
  function key(it) {
    let a = 0x811c9dc5, b = 5381; const s = same(it.n) + '|' + same(spot(it.a));
    for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 16777619) >>> 0; b = (Math.imul(b, 33) + c) >>> 0; }
    return 'nv' + a.toString(36) + b.toString(36);
  }

  // 업종 글 → 맛집, 카페, 숙소, 나들이, 장소
  function group(c, fallback) {
    const t = tidy(c);
    if (/호텔|모텔|숙박|펜션|리조트|게스트하우스|글램핑|캠핑/.test(t)) return 'stay';
    if (/카페|디저트|베이커리|커피|도넛|빙수|아이스크림|케이크|와플|^차$/.test(t) && !/만화|방탈출|보드/.test(t)) return 'cafe';
    if (/공원|전시|미술관|박물관|영화관|노래방|만화|방탈출|테마파크|유원지|관광|체험|복합문화|서점|시장|수목원|해변|호수|^산$/.test(t)) return 'date';
    if (/음식|한식|양식|중식|일식|분식|요리|고기|구이|국밥|국수|만두|냉면|전골|탕|초밥|회$|라면|돈가스|덮밥|소바|샤브|이자카야|꼬치|스테이크|피자|햄버거|브런치|샌드위치|패스트푸드|뷔페|주점|술집|호프|와인|BAR|포장마차|떡볶이|김밥|죽|치킨|족발|곱창|닭|샐러드|백반/i.test(t)) return 'food';
    return fallback || 'etc';
  }

  return { ON, MAX, read, stem, spot, exact, match, key, group, same };
});
