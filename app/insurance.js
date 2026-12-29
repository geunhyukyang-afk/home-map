// app/insurance.js — 보험 글이나 사진에서 읽은 글을 보험 목록으로 정리한다.
// 규칙: 읽지 못한 칸은 비워 둔다(추측하지 않는다). 저장은 사용자가 확인한 뒤에만 한다.
// 브라우저에서는 window.HCIns, Node 시험에서는 require()로 쓴다. 개인 자료는 여기에 넣지 않는다.
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.HCIns = api;
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : null), function () {
  'use strict';

  // 흔히 쓰는 보험회사 이름. 긴 이름부터 찾는다.
  const COMPANIES = [
    '메리츠화재해상보험', '메리츠화재', '메리츠생명', '메리츠',
    '삼성화재해상보험', '삼성화재', '삼성생명',
    '현대해상화재보험', '현대해상', '현대생명',
    'DB손해보험', 'DB생명', '디비손해보험',
    'KB손해보험', 'KB라이프생명', 'KB라이프', 'KB생명',
    '한화손해보험', '한화생명', '한화손보',
    '라이나손해보험', '라이나생명', '라이나', '처브라이프', '처브', 'Chubb', 'CHUBB',
    '흥국화재해상보험', '흥국화재', '흥국생명',
    'NH농협손해보험', 'NH농협생명', '농협손해보험', '농협생명', 'NH농협',
    '신한EZ손해보험', '신한라이프생명', '신한라이프', '신한생명',
    '교보생명', '교보라이프플래닛', '교보악사',
    '동양생명', '미래에셋생명', 'ABL생명', 'AIA생명', '에이아이에이생명',
    '롯데손해보험', '하나손해보험', '캐롯손해보험', '카카오페이손해보험', '카카오페이',
    '토스손해보험', '하나생명', 'IBK연금보험', '우체국보험', '푸르덴셜생명',
    'BNP파리바카디프생명', '카디프생명', 'AIG손해보험', '에이아이지손해보험'
  ].sort((a, b) => b.length - a.length);

  const GENERIC_CO = /([가-힣A-Za-z][가-힣A-Za-z0-9]{1,10}(?:화재해상보험|손해보험|생명보험|라이프|화재|생명|손보|생보))/;

  const UNIT = { '억': 10000, '천만': 1000, '백만': 100, '만': 1, '천': 1000 };

  function toNum(s) { return Number(String(s || '').replace(/,/g, '').replace(/\s/g, '')); }

  // "5,000만", "1억 2,000만", "3천만" → 만원 단위 숫자. 못 읽으면 null.
  function amountToMan(str) {
    const s = String(str || '').replace(/,/g, '').replace(/\s+/g, '');
    if (!s) return null;
    const re = /(\d+(?:\.\d+)?)(억|천만|백만|만|천)/g;
    let m, t = 0, hit = false;
    while ((m = re.exec(s))) { hit = true; t += Number(m[1]) * UNIT[m[2]]; }
    if (!hit) return null;
    return Math.round(t * 100) / 100;
  }

  // 주민등록번호·전화번호·계좌번호처럼 보이는 부분을 가린다. (사진에서 읽은 글을 화면에 둘 때)
  function maskSensitive(text) {
    let s = String(text || '');
    s = s.replace(/(\d{6})\s*[-–]\s*(\d{7})/g, '$1-*******');
    s = s.replace(/\b(01[016789])[-.\s]?(\d{3,4})[-.\s]?(\d{4})\b/g, '$1-****-****');
    s = s.replace(/\b(0[2-6]\d?|0?70)[-.\s](\d{3,4})[-.\s](\d{4})\b/g, '$1-****-$3');
    s = s.replace(/\b\d{2,6}(?:[-–]\s?\d{2,6}){2,4}\b/g, (m) => {
      const digits = m.replace(/\D/g, '');
      if (digits.length < 10) return m;
      if (/^(19|20)\d\d[-–](0?\d|1[0-2])[-–](0?\d|[12]\d|3[01])$/.test(m)) return m; // 날짜는 그대로
      return '[계좌·번호 가림]';
    });
    return s;
  }

  function findCompany(t) {
    const m = String(t || '').match(/(?:보험사|보험회사|보험\s*사)\s*[:：]\s*([^\n|·,]{2,20})/);
    if (m) {
      const v = m[1].trim();
      const known = COMPANIES.find(c => v.includes(c));
      return (known || v).slice(0, 20);
    }
    for (const c of COMPANIES) {
      if (String(t || '').includes(c)) return c;
    }
    const g = String(t || '').match(GENERIC_CO);
    return g ? g[1] : '';
  }

  function cleanName(s) {
    s = String(s || '').replace(/[`"'“”‘’]/g, '').replace(/\s+/g, ' ').trim();
    s = s.replace(/^[·•,:：\-–—]+/, '').trim();
    s = s.replace(/^\(\s*무\s*\)\s*/, '').replace(/^무배당\s*/, '');
    s = s.replace(/\s*(?:월|보험료|납입|갱신(?:형|여부)?)\s*$/, '').trim();
    s = s.replace(/\s*\([^()]{0,30}\)\s*$/, '').trim();
    return s.slice(0, 60);
  }

  function findProduct(t, co) {
    t = String(t || '');
    const lab = t.match(/상품\s*명?\s*[:：]\s*([^\n|·]{2,60})/);
    if (lab) return cleanName(lab[1]);
    const quoted = t.match(/[`“"「『']([^`”"」』'\n]{2,60})[`”"」』']/);
    if (quoted) return cleanName(quoted[1]);
    if (co) {
      const i = t.indexOf(co);
      if (i >= 0) {
        let s = t.slice(i + co.length).replace(/^[\s:：·|\-—]+/, '');
        s = s.split(/[|·,\t]|\s{2,}|(?=\d[\d,]*\s*(?:원|만|억))|월\s*보험료|보험료\s*[:：]|\d{1,4}\s*(?:회|차)?\s*\/\s*\d{1,4}/)[0] || '';
        s = cleanName(s);
        if (s.length >= 2) return s;
      }
    }
    const m = t.match(/(?:\(무\)|무\)|무배당)\s*([^\s|·,{}\[\]]{2,40})/);
    if (m) return cleanName(m[0]);
    const k = t.match(/([가-힣A-Za-z0-9()·+\-]{2,20}\s*(?:보험|실손|종신|연금|저축보험)[가-힣A-Za-z0-9()·+\-]{0,12})/);
    return k ? cleanName(k[1]) : '';
  }

  function wonOf(num, suffix) {
    const n = toNum(num);
    if (!isFinite(n) || n <= 0) return null;
    return /만/.test(suffix || '') ? Math.round(n * 10000) : Math.round(n);
  }

  function findMonthly(t) {
    t = String(t || '');
    let m = t.match(/(?:월\s*(?:보험료|납입액|납입료|납입금|납부액|보험\s*료)|보험료|납입액)\s*[:：]?\s*([0-9][0-9,\.]*)\s*(만\s*원|원)?/);
    if (m) { const v = wonOf(m[1], m[2]); if (v != null) return v; }
    m = t.match(/월\s*([0-9][0-9,\.]*)\s*(만\s*원|원)/);
    if (m) { const v = wonOf(m[1], m[2]); if (v != null) return v; }
    const re = /(연|년|총)\s*([0-9][0-9,\.]*)\s*원|([0-9][0-9,\.]*)\s*원/g;
    let mm;
    while ((mm = re.exec(t))) {
      if (mm[1]) continue; // 연·년·총 이 앞에 있으면 연간 금액이라 건너뛴다
      const v = wonOf(mm[3], '원');
      if (v != null && v >= 1000) return v;
    }
    m = t.match(/(?:월\s*보험료|보험료|월\s*납입)\s*[:：]?\s*([0-9][0-9,\.]*)\s*만?\s*원?/);
    if (m) { const v = wonOf(m[1], '만'); if (v != null) return v; }
    return null;
  }

  function findPaid(t) {
    t = String(t || '');
    let m = t.match(/(\d{1,4})\s*(?:회|차)?\s*\/\s*(\d{1,4})\s*(?:회|차)/);
    if (m) { const a = +m[1], b = +m[2]; if (a > 0 && b > 0 && a <= b) return { paid: a, tot: b }; }
    const tt = t.match(/총\s*(\d{1,4})\s*회/);
    const p = t.match(/(\d{1,4})\s*(?:회|차)\s*(?:납입|납부|냄|완료)/);
    return { paid: p ? +p[1] : null, tot: tt ? +tt[1] : null };
  }

  function findRenew(t) {
    t = String(t || '');
    let m = t.match(/갱신\s*여부\s*[:：]?\s*([^\n|·,]{1,16})/);
    if (m) return m[1].trim().slice(0, 20);
    if (/비갱신/.test(t)) return /위주|일부/.test(t) ? '비갱신 (일부 갱신)' : '비갱신';
    if (/갱신형|갱신\s*됨|\bR형\b|R형/.test(t)) return '갱신형';
    return '';
  }

  const DATE_RE = /((?:19|20)\d{2})\s*[.\-\/]\s*(\d{1,2})\s*[.\-\/]\s*(\d{1,2})/g;
  function findDates(t) {
    t = String(t || '');
    const ds = []; let m; DATE_RE.lastIndex = 0;
    while ((m = DATE_RE.exec(t))) ds.push({ i: m.index, v: m[1] + '.' + String(+m[2]).padStart(2, '0') + '.' + String(+m[3]).padStart(2, '0') });
    let payEnd = '', covEnd = '';
    for (let i = 0; i < ds.length; i++) {
      const d = ds[i];
      const pre = t.slice(Math.max(0, d.i - 28), d.i);
      const clause = pre.split(/[·•\n|,]/).pop() || pre;
      const rangeEnd = /~\s*`?\s*$/.test(clause);
      if (/보장|담보/.test(clause)) { covEnd = d.v; continue; }
      if (/납입|납부|만기/.test(clause)) { payEnd = d.v; continue; }
      if (rangeEnd) {
        if (i > 0 && covEnd === ds[i - 1].v) covEnd = d.v;
        else if (i > 0 && payEnd === ds[i - 1].v) payEnd = d.v;
        else if (!payEnd) payEnd = d.v;
        else if (!covEnd) covEnd = d.v;
      }
    }
    if (!covEnd && ds.length >= 2 && /~/.test(t.slice(ds[0].i, ds[1].i))) covEnd = ds[1].v;
    return { payEnd, covEnd };
  }

  // "암 5,000만(유사암 1,000만) · 뇌졸중 3,000만/뇌혈관 1,000만" → [['암',5000,''], ['유사암',1000,''], ...]
  // 이름 안의 / 와 () 는 이름의 일부다: "골드/간접충전", "도수/충격파/증식", "비급여MRI/MRA", "수술비(1~7종)"
  // 금액 뒤에 바로 붙은 ( 나 / 는 다음 항목의 시작으로 보고 앞쪽에서만 떼어 낸다.
  function parseCoverage(t) {
    t = String(t || '');
    const out = [], seen = new Set();
    const re = /(\d[\d,]*(?:\.\d+)?)\s*(억|천만|백만|만|천)\s*(?:(\d[\d,]*(?:\.\d+)?)\s*만)?\s*원?/g;
    let m, prev = 0;
    while ((m = re.exec(t))) {
      const before = t.slice(prev, m.index);
      prev = re.lastIndex;
      let name = before.split(/[·•,|;\n\r:：]/).pop().replace(/^[\s\-–~`*()\[\]\/·•,|;:：]+/, '').replace(/[*`]/g, '').replace(/\s+/g, ' ').trim();
      name = name.replace(/^(?:핵심\s*보장|보장\s*항목|보장)\s*/, '').trim();
      if (!name || name.length > 24) continue;
      if (/보험료|납입|총액|합계|계약\s*\d/.test(name)) continue;
      if (/^\d+$/.test(name)) continue;
      if (/^월\s/.test(name)) continue;
      const v = amountToMan(m[1] + m[2] + (m[3] ? (' ' + m[3] + '만') : ''));
      if (v == null || v <= 0) continue;
      if (seen.has(name)) continue;
      seen.add(name);
      out.push([name, v, '']);
    }
    return out;
  }

  // 보장 항목 저장 모양은 [['보장', [[이름, 금액, 메모], ...]]] 하나다.
  // Firestore는 배열 안의 배열을 받지 않으므로, 저장할 때만 g를 JSON 글자로 바꾼다(toStore).
  // 예전 자료(배열 안의 배열) · JSON 글자 · 평평한 객체 {groups:[{name,items:[{k,v,note}]}]} 모두 이 모양으로 맞춘다.
  function normG(g) {
    if (typeof g === 'string') { try { g = JSON.parse(g) } catch (e) { g = [] } }
    if (!g) return [];
    if (!Array.isArray(g) && typeof g === 'object') {
      const gs = Array.isArray(g.groups) ? g.groups : (Array.isArray(g.items) ? [{ name: '보장', items: g.items }] : []);
      g = gs.map(x => [x.name || '보장', (x.items || []).map(it => Array.isArray(it) ? it : [it.k || it.name || '', it.v != null ? it.v : (it.amount != null ? it.amount : null), it.note || ''])]);
    }
    if (!Array.isArray(g)) return [];
    if (g.some(x => Array.isArray(x) && Array.isArray(x[1]))) {
      return g.filter(x => Array.isArray(x) && Array.isArray(x[1])).map(([n, items]) => [n || '보장', items.filter(Array.isArray).map(it => [it[0], it[1], it[2] || ''])]);
    }
    if (g.length && Array.isArray(g[0]) && !Array.isArray(g[0][1])) return [['보장', g.map(it => [it[0], it[1], it[2] || ''])]];
    return [];
  }

  function covItems(p) {
    const out = [];
    normG(p && p.g).forEach(g => { if (g && Array.isArray(g[1])) g[1].forEach(it => { if (it && it[0]) out.push(it) }); });
    return out;
  }

  function setCovItems(p, items) {
    p.g = items && items.length ? [['보장', items]] : [];
    return p;
  }

  // Firestore에 넣을 수 있는 모양으로 바꾼다. 배열 안의 배열(g)은 JSON 글자로 만든다.
  function toStore(ins) {
    const cur = JSON.parse(JSON.stringify(ins || {}));
    for (const w of Object.keys(cur)) {
      const I = cur[w];
      if (!I || typeof I !== 'object' || !Array.isArray(I.pol)) continue;
      I.pol = I.pol.map(p => {
        if (!p || typeof p !== 'object') return p;
        const q = { ...p };
        if (q.g !== undefined) q.g = JSON.stringify(normG(q.g));
        return q;
      });
    }
    return cur;
  }

  // Firestore나 기기에 저장된 값을 화면이 쓰는 모양으로 되돌린다. 구 형식과 새 형식 모두 읽는다.
  function fromStore(data) {
    const cur = JSON.parse(JSON.stringify(data || {}));
    for (const w of Object.keys(cur)) {
      const I = cur[w];
      if (!I || typeof I !== 'object' || !Array.isArray(I.pol)) continue;
      I.pol = I.pol.map(p => {
        if (!p || typeof p !== 'object') return p;
        return { ...p, g: normG(p.g) };
      });
    }
    return cur;
  }

  // 저장할 때 보장 칸: 고치지 않은 칸(value===defaultValue)은 초안에서 읽어 둔 보장을 그대로 지킨다.
  // (붙여넣기로 막 읽은 보험은 아직 저장 목록(base)에 없어서 applyEdits가 이어 받지 못한다.)
  function savedCoverage(covTxt, defTxt, srcPolicy) {
    const txt = String(covTxt == null ? '' : covTxt).trim(), def = String(defTxt == null ? '' : defTxt).trim();
    if (txt && txt === def) {
      const it = covItems(srcPolicy);
      if (it.length) return [['보장', it]];
    }
    if (!txt) return [];
    const c = parseCoverage(txt);
    return c.length ? [['보장', c]] : [];
  }

  // "5,000만" 처럼 다시 적는다. (편집 칸에 보여 줄 때)
  function coverageText(p) {
    return covItems(p).map(([n, v]) => v != null ? n + ' ' + (v >= 10000 ? (Math.round(v / 100) / 100) + '억' : Number(v).toLocaleString('ko-KR') + '만') : n).join(' · ');
  }

  function hasValue(v) { return !(v == null || v === '' || (typeof v === 'number' && !isFinite(v))); }

  function normKey(s) { return String(s || '').toLowerCase().replace(/\(무\)|무배당|[\s·,.\-()\[\]{}`"'’]/g, ''); }
  function policyKey(p) {
    if (!p) return '';
    const co = normKey(p.co), nm = normKey(p.nm);
    return co || nm ? co + '|' + nm : '';
  }
  function samePolicy(a, b) { const k = policyKey(a); return !!k && k === policyKey(b); }

  // 보관하던 목록(a)에 새로 읽은 목록(b)을 합친다. 보험사·상품명이 같으면 한 건으로 묶고, 새로 읽은 값으로 채운다.
  function mergePolicies(a, b) {
    const out = (a || []).filter(Boolean).map(x => JSON.parse(JSON.stringify(x)));
    for (const raw of (b || [])) {
      if (!raw) continue;
      const p = JSON.parse(JSON.stringify(raw));
      const k = policyKey(p);
      const q = k ? out.find(x => policyKey(x) === k) : null;
      if (!q) { out.push(p); continue; }
      for (const f of ['co', 'nm', 'renew', 'payEnd', 'covEnd']) if (p[f]) q[f] = p[f];
      for (const f of ['mo', 'paid', 'tot']) if (hasValue(p[f])) q[f] = p[f];
      const inCov = covItems(p);
      if (inCov.length) {
        const map = new Map(), order = [];
        for (const it of covItems(q)) { if (!map.has(it[0])) order.push(it[0]); map.set(it[0], it); }
        for (const it of inCov) { if (!map.has(it[0])) order.push(it[0]); map.set(it[0], it); }
        setCovItems(q, order.map(n => map.get(n)));
      }
    }
    return out;
  }

  // 사용자가 고친 목록(edited)을 저장할 최종 목록으로 만든다. 보관하던 값에서 날짜처럼 안 고친 칸은 이어 받는다.
  function applyEdits(base, edited) {
    const B = (base || []), E = (edited || []).filter(Boolean);
    return E.map((p, i) => {
      const o = B.find(x => samePolicy(x, p)) || (E.length === B.length ? B[i] : null);
      const q = JSON.parse(JSON.stringify(p));
      if (!covItems(q).length && o && covItems(o).length) setCovItems(q, covItems(o));
      for (const k of ['payEnd', 'covEnd']) if (!q[k] && o && o[k]) q[k] = o[k];
      return q;
    });
  }

  function extract(blockText) {
    const t = String(blockText || '');
    const co = findCompany(t) || '';
    const nm = findProduct(t, co) || '';
    const mo = findMonthly(t);
    const pt = findPaid(t) || {};
    const renew = findRenew(t);
    const { payEnd, covEnd } = findDates(t);
    const cov = parseCoverage(t);
    const p = { co, nm, mo: mo == null ? null : mo, paid: pt.paid == null ? null : pt.paid, tot: pt.tot == null ? null : pt.tot, renew, payEnd, covEnd, g: [] };
    if (cov.length) setCovItems(p, cov);
    return p;
  }

  const HAS_CO = (ln) => !!(findCompany(ln) || /\(무\)|무배당/.test(ln));
  const HAS_MONTHLY = (ln) => /(?:보험료|납입액|납입료|월\s*납입)/.test(ln) && /[0-9][0-9,\.]*\s*(?:원|만)/.test(ln) || /[0-9][0-9,]{2,}\s*원/.test(ln);

  // 붙여넣은 글을 보험 한 건씩 나눠 읽는다.
  function parseText(text) {
    const src = String(text || '').replace(/\r\n?/g, '\n');
    if (!src.trim()) return [];
    const lines = src.split('\n');
    const blocks = [];
    let cur = '';
    const flush = () => { if (cur.trim()) blocks.push(cur.trim()); cur = ''; };
    const looksComplete = (s) => { const co = findCompany(s), nm = findProduct(s, co); return !!(co && nm) || HAS_MONTHLY(s); };

    for (const raw0 of lines) {
      const raw = raw0.trim();
      if (!raw) { flush(); continue; }
      if (/^[\s|:*_=\-—]+$/.test(raw)) continue;           // 구분선
      if (/^#{1,6}\s/.test(raw)) { flush(); continue; }      // 제목 줄
      if (/^\|?\s*[-:|\s]+\|?\s*$/.test(raw)) continue;     // 표 구분 줄

      if (raw.includes('|')) {
        const cells = raw.split('|').map(s => s.trim()).filter(Boolean);
        if (cells.length >= 2) {
          // 머리줄은 이름표만 늘어놓은 줄이다. 콜론(:)이나 숫자·원·회 값이 있으면 값이 든 자료 줄이므로 버리지 않는다.
          const isHeader = /(보험사|상품명)/.test(raw) && /(보험료|보장|납입|갱신)/.test(raw)
            && !/[:：]/.test(raw) && !/[0-9]/.test(raw) && !/(원|회|만|억)/.test(raw);
          if (isHeader) { flush(); continue; }
          const row = cells.join(' · ');
          if (HAS_CO(row) || HAS_MONTHLY(row)) {
            flush();
            if (looksComplete(row)) { blocks.push(row); continue; }
            cur = row; continue;
          }
          if (cur) cur += ' · ' + row; else cur = row;
          continue;
        }
      }

      const lab = raw.match(/^(보험사|보험회사|상품명?|보험료|월\s*보험료|월\s*납입|납입료|납입\s*회차|갱신\s*여부|보장\s*항목|가입\s*일|만기)\s*[:：]/);
      if (lab) {
        if (/^(보험사|보험회사)$/.test(lab[1]) && cur && /(상품\s*명?|보험료|보장\s*항목|납입)\s*[:：]/.test(cur)) flush();
        cur += (cur ? ' · ' : '') + raw;
        continue;
      }

      const isStart = HAS_CO(raw) || HAS_MONTHLY(raw);
      if (!cur) { cur = raw; continue; }
      if (isStart) {
        // 앞의 글이 이미 한 건으로 끝난 모양이면 새 보험으로 나눈다.
        if (looksComplete(cur)) { flush(); cur = raw; continue; }
        if (HAS_MONTHLY(raw) && findMonthly(cur) != null) { flush(); cur = raw; continue; }
      }
      cur += ' · ' + raw;
    }
    flush();

    const out = [];
    for (const b of blocks) {
      const p = extract(b);
      if (!p.co && !p.nm) continue;
      out.push(p);
    }
    return mergePolicies([], out);
  }

  // 다크모드 캡처(토스 등 검은 배경)처럼 어두운 사진은 평균 밝기가 120 미만이면 색을 반전하고 흑백 대비를 올려 글자를 읽기 쉽게 만든다.
  const DARK_AVG = 120;
  function luma(r, g, b) { return 0.299 * r + 0.587 * g + 0.114 * b; }
  function invertLevel(v) { const x = (255 - v - 128) * 1.6 + 128; return x < 0 ? 0 : x > 255 ? 255 : x; }
  // 사진을 캔버스에 올려 평균 밝기를 재고, 어두우면 반전·흑백·대비 보정한 그림을 돌려준다. 밝은 사진은 원본 그대로.
  async function prepForOcr(file) {
    if (typeof document === 'undefined') return null;
    let src;
    if (typeof createImageBitmap === 'function') { try { src = await createImageBitmap(file) } catch (e) {} }
    if (!src) src = await new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = URL.createObjectURL(file) });
    const w0 = src.width || src.naturalWidth || 0, h0 = src.height || src.naturalHeight || 0;
    if (!w0 || !h0) { if (src.close) { try { src.close() } catch (e) {} } return null; }
    const k = Math.min(1, 2400 / Math.max(w0, h0)), w = Math.max(1, Math.round(w0 * k)), h = Math.max(1, Math.round(h0 * k));
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const x = c.getContext('2d', { willReadFrequently: true });
    if (!x) { if (src.close) { try { src.close() } catch (e) {} } return null; }
    x.drawImage(src, 0, 0, w, h);
    if (src.close) { try { src.close() } catch (e) {} }
    const im = x.getImageData(0, 0, w, h), d = im.data, step = Math.max(1, Math.floor(Math.sqrt(w * h / 4000)));
    let sum = 0, n = 0;
    for (let i = 0; i < d.length; i += 4 * step) { sum += luma(d[i], d[i + 1], d[i + 2]); n++; }
    const avg = n ? sum / n : 255;
    if (avg >= DARK_AVG) return { src: file, avg, dark: false };
    for (let i = 0; i < d.length; i += 4) {
      const v = invertLevel(luma(d[i], d[i + 1], d[i + 2]));
      d[i] = d[i + 1] = d[i + 2] = v;
    }
    x.putImageData(im, 0, 0);
    const blob = await new Promise(res => { try { c.toBlob(res, 'image/png') } catch (e) { res(null) } });
    return { src: blob || c, avg, dark: true };
  }

  // 사진에서 글자를 읽는다. ① 기기 안의 글자 인식(TextDetector) → ② 브라우저 안에서 도는 Tesseract(처음 한 번만 내려받음).
  // 사진은 어디에도 올리지 않는다. 못 읽으면 {ok:false, reason:'unsupported'}로 솔직하게 알린다.
  let tessP = null, workerP = null, ocrProg = null;
  const DOC = typeof document !== 'undefined' ? new URL('doc/', (document.currentScript && document.currentScript.src) || location.href).href : '';
  const ocrSimd = () => { try { return WebAssembly.validate(new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0, 1, 5, 1, 96, 0, 1, 123, 3, 2, 1, 0, 10, 10, 1, 8, 0, 65, 0, 253, 15, 253, 98, 11])); } catch (e) { return false; } };
  function loadScript(src) {
    return new Promise((res, rej) => {
      const s = document.createElement('script'); s.src = src; s.async = true;
      s.onload = () => res(); s.onerror = () => rej(new Error('load')); document.head.append(s);
    });
  }
  async function readImage(file, onProgress) {
    const g = typeof window !== 'undefined' ? window : null;
    if (!g) return { ok: false, text: '', reason: 'unsupported' };
    // 어두운 배경 사진은 반전·보정한 그림으로 읽는다. 밝은 사진은 원본 그대로.
    let prep = null;
    try { prep = await prepForOcr(file); } catch (e) { prep = null; }
    const input = prep && prep.dark ? prep.src : file;
    if (typeof g.TextDetector === 'function') {
      try {
        const bmp = (typeof HTMLCanvasElement !== 'undefined' && input instanceof HTMLCanvasElement) ? input : (typeof createImageBitmap === 'function' ? await createImageBitmap(input) : await new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = URL.createObjectURL(input) }));
        const det = new g.TextDetector();
        const L = await det.detect(bmp);
        if (bmp !== input) { try { bmp.close && bmp.close(); } catch (e) {} }
        const text = (L || []).map(x => x.rawText || '').join('\n');
        if (text.trim()) return { ok: true, engine: 'ondevice', text };
      } catch (e) { /* 다음 방법으로 */ }
    }
    if (g.navigator && g.navigator.onLine === false) return { ok: false, text: '', reason: 'offline' };
    try {
      onProgress && onProgress('글자 읽기 준비 중…');
      // 읽는 도구와 한글 자료는 앱 안의 것(app/doc)만 쓴다. 바깥 서버의 파일을 실행하지 않는다.
      if (!ocrSimd()) return { ok: false, text: '', reason: 'unsupported' };
      if (!tessP) tessP = (g.Tesseract ? Promise.resolve() : loadScript(DOC + 'tesseract.min.js')).then(() => g.Tesseract).catch(() => { tessP = null; throw new Error('load'); });
      const T = await tessP;
      if (!T) throw new Error('load');
      ocrProg = onProgress;
      if (!workerP) workerP = T.createWorker('kor', 1, { workerPath: DOC + 'worker.min.js', corePath: DOC + 'tesseract-core-simd-lstm.wasm.js', langPath: DOC.replace(/\/$/, ''), workerBlobURL: false, gzip: true, cacheMethod: 'none', logger: m => { if (m && m.status === 'recognizing text' && ocrProg) ocrProg('글자 읽는 중… ' + Math.round((m.progress || 0) * 100) + '%'); } }).catch(e => { workerP = null; throw e; });
      const w = await workerP;
      const r = await w.recognize(input);
      return { ok: true, engine: 'browser', text: (r && r.data && r.data.text) || '' };
    } catch (e) {
      return { ok: false, text: '', reason: 'unsupported' };
    }
  }

  return {
    parseText, parseCoverage, amountToMan, maskSensitive, mergePolicies, applyEdits,
    policyKey, samePolicy, coverageText, covItems, normG, toStore, fromStore, savedCoverage,
    findCompany, findProduct, findMonthly,
    findPaid, findRenew, findDates, readImage, prepForOcr, luma, invertLevel, DARK_AVG, COMPANIES
  };
});
