// app/share-in.js — 다른 앱에서 "공유"로 보낸 링크 받기 · 영상 공식 재생 창
// 저장하는 것은 본인이 보낸 링크와 본인이 쓴 글뿐이다. 영상, 썸네일, 제목은 받아 오지도 저장하지도 않는다.
// 재생 창은 누른 뒤에만 연다. 누르기 전에는 유튜브나 틱톡에 아무것도 보내지 않는다.
// 브라우저에서는 window.ShareIn, Node 시험에서는 require()로 쓴다.
(function (root, factory) {
  const api = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = api;
  else if (root) { root.ShareIn = api; api.capture(); root.document?.addEventListener('click', e => { const b = e.target.closest?.('.siPlay'); if (b) api.play(b); }); }
})(typeof window !== 'undefined' ? window : null, function (root) {
  'use strict';

  const KEY = 'hc-share-in', KEEP_MS = 60 * 60 * 1000, PARAMS = ['share_title', 'share_text', 'share_url'];
  const SITE = { youtube: '유튜브', tiktok: '틱톡', instagram: '인스타그램', naver: '네이버', kakao: '카카오맵', google: '구글 지도', web: '링크' };
  const is = (host, base) => host === base || host.endsWith('.' + base);

  function firstUrl(text) {
    const m = String(text || '').match(/https?:\/\/[^\s<>"'`]+/i);
    if (!m) return null;
    try {
      const u = new URL(m[0].replace(/[)\],.;!?]+$/, ''));
      // 상대에게 보일 링크라, 로그인 열쇠나 추적 값은 떼고 남긴다.
      for (const k of [...u.searchParams.keys()]) if (/token|secret|passw|session|^auth|signature|^utm_|^(fbclid|gclid|igsh|igshid)$/i.test(k)) u.searchParams.delete(k);
      if (/(token|secret|session|passw)[^=]*=/i.test(u.hash)) u.hash = '';
      return u.href.length <= 500 && !u.username && !u.password ? u : null;
    } catch { return null; }
  }

  // 링크 하나를 읽는다. id가 있으면 앱 안에서 재생할 수 있는 영상이다. 못 읽으면 null.
  function readLink(text) {
    const u = firstUrl(text);
    if (!u) return null;
    const h = u.hostname.toLowerCase(), p = u.pathname;
    const out = (site, kind, id, url) => ({ site, name: SITE[site], kind, id: id || '', url: url || u.href });
    if (is(h, 'youtube.com') || h === 'youtu.be' || is(h, 'youtube-nocookie.com')) {
      const raw = h === 'youtu.be' ? p.split('/')[1] : (p.match(/^\/(?:shorts|embed|live)\/([^/]+)/) || [])[1] || (p === '/watch' ? u.searchParams.get('v') : '');
      if (!/^[A-Za-z0-9_-]{11}$/.test(raw || '')) return out('youtube', 'link');
      const short = p.startsWith('/shorts/');
      return { ...out('youtube', 'video', raw, 'https://www.youtube.com/' + (short ? 'shorts/' : 'watch?v=') + raw), tall: short };
    }
    if (is(h, 'tiktok.com')) {
      const m = p.match(/^\/(@[A-Za-z0-9._-]+)\/video\/(\d{8,25})(?:\/|$)/);
      return m ? { ...out('tiktok', 'video', m[2], 'https://www.tiktok.com/' + m[1] + '/video/' + m[2]), tall: true } : out('tiktok', 'link');
    }
    if (is(h, 'instagram.com')) {
      const m = p.match(/^\/(?:[A-Za-z0-9._]+\/)?(p|reels?|tv)\/([A-Za-z0-9_-]{5,40})(?:\/|$)/);
      return m ? out('instagram', 'link', '', 'https://www.instagram.com/' + (m[1] === 'reels' ? 'reel' : m[1]) + '/' + m[2] + '/') : out('instagram', 'link');
    }
    if (h === 'naver.me' || is(h, 'map.naver.com') || is(h, 'place.naver.com')) return out('naver', 'place');
    if (h === 'kko.to' || h === 'kko.kakao.com' || is(h, 'map.kakao.com')) return out('kakao', 'place');
    if (h === 'maps.app.goo.gl' || h === 'maps.google.com' || (/^(www\.)?google\.(com|co\.kr)$/.test(h) && p.startsWith('/maps'))) return out('google', 'place');
    return out('web', 'link');
  }

  // 안드로이드는 링크를 url이 아니라 text에 담아 보내는 일이 많아 셋을 모두 본다.
  function readShare(o) {
    const v = o || {}, all = [v.url, v.text, v.title].map(x => String(x || '').slice(0, 2000));
    for (const s of all) { const r = readLink(s); if (r) return { ...r, memo: memoOf(all) }; }
    return null;
  }
  function memoOf(all) {
    const t = [all[2], all[1]].map(s => s.replace(/https?:\/\/\S+/gi, ' ').replace(/\s+/g, ' ').trim()).filter(Boolean);
    return (t[0] === t[1] ? t[0] || '' : t.join(' ')).slice(0, 200);
  }

  function playerUrl(link) {
    if (!link || link.kind !== 'video') return '';
    if (link.site === 'youtube' && /^[A-Za-z0-9_-]{11}$/.test(link.id)) return 'https://www.youtube-nocookie.com/embed/' + link.id + '?playsinline=1&rel=0&autoplay=1';
    if (link.site === 'tiktok' && /^\d{8,25}$/.test(link.id)) return 'https://www.tiktok.com/player/v1/' + link.id + '?autoplay=1&rel=0';
    return '';
  }

  // 주소에 실려 온 것을 잠깐 담아 두고 주소에서는 바로 지운다. 로그인 화면을 거쳐도 남는다.
  function capture() {
    try {
      const u = new URL(root.location.href);
      if (!PARAMS.some(k => u.searchParams.has(k))) return null;
      const got = readShare({ title: u.searchParams.get(PARAMS[0]), text: u.searchParams.get(PARAMS[1]), url: u.searchParams.get(PARAMS[2]) });
      PARAMS.forEach(k => u.searchParams.delete(k));
      root.history.replaceState(root.history.state, '', u.pathname + u.search + u.hash);
      root.sessionStorage.setItem(KEY, JSON.stringify({ at: Date.now(), link: got }));
      return got;
    } catch { return null; }
  }
  // 받은 것이 없으면 null. 공유는 받았는데 링크가 없으면 { empty:true }.
  function take() {
    try {
      const s = JSON.parse(root.sessionStorage.getItem(KEY) || 'null');
      root.sessionStorage.removeItem(KEY);
      if (!s || !(Date.now() - s.at < KEEP_MS)) return null;
      return s.link || { empty: true };
    } catch { return null; }
  }
  // 아이폰용: 단추를 누른 순간에만 부른다. 거절하거나 링크가 없으면 null.
  async function paste() {
    try { return readShare({ text: await root.navigator.clipboard.readText() }); } catch { return null; }
  }

  // 재생 단추나 그 앱으로 가는 단추. 누르기 전에는 바깥에 아무것도 부르지 않는다.
  const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  function html(link) {
    if (!link || !/^https?:\/\//i.test(link.url || '')) return '';
    const open = '<a class="siOpen" href="' + esc(link.url) + '" target="_blank" rel="noopener noreferrer">' + (link.site === 'web' ? '링크 열기' : esc(link.name) + '에서 보기') + '</a>';
    return (playerUrl(link) ? '<button type="button" class="siPlay" data-si="' + esc(link.url) + '">▶ ' + esc(link.name) + ' 영상 보기</button>' : '') + open;
  }
  function play(b) {
    const link = readLink(b.dataset.si), src = playerUrl(link), d = b.ownerDocument;
    if (!src) return;
    // 한 화면에서 영상은 하나만 재생한다. 앞의 것은 단추로 되돌린다.
    d.querySelectorAll('.siFrame').forEach(f => { if (f.siBtn) f.replaceWith(f.siBtn); });
    const f = d.createElement('iframe');
    f.className = 'siFrame' + (link.tall ? ' tall' : ''); f.title = link.name + ' 영상'; f.siBtn = b;
    f.allow = 'autoplay; encrypted-media; fullscreen; picture-in-picture';
    f.referrerPolicy = 'strict-origin-when-cross-origin';
    f.src = src;
    b.replaceWith(f);
  }

  return { SITE, readLink, readShare, playerUrl, capture, take, paste, html, play };
});
