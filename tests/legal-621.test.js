// 법 점검(2026-12-27)에서 고친 것이 되돌아가지 않게 막는다.
import test from 'node:test';
import A from 'node:assert/strict';
import fs from 'node:fs';
import {createRequire} from 'node:module';
const NAME=JSON.parse(fs.readFileSync(new URL('../app/manifest.json',import.meta.url),'utf8')).name;
const read=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
const html=createRequire(import.meta.url)('./_full.js')(),priv=read('app/privacy.html'),feed=read('app/open-feed.js');
const cut=(a,b)=>{const i=html.indexOf(a);A.ok(i>=0,a);return html.slice(i,html.indexOf(b,i))};

test('다른 부동산 앱에서 온 값과 후기를 공개 파일에 두지 않는다',()=>{
  A.ok(!fs.existsSync(new URL('../app/data/meta_apt.json',import.meta.url)));
  const n=JSON.parse(read('app/data/meta_news.json'));
  A.equal(n.v,undefined);A.equal(n.top,undefined);
  A.ok(!html.includes('meta_apt.json')&&!html.includes('후기 원문 (당근 부동산)'));
});
test('체크인은 읽은 좌표를 기록에 넣지 않는다',()=>{
  const f=cut('function rhCheckin(){','\nfunction ');
  A.ok(!/d\.place=/.test(f)&&f.includes('usHere(ll)'));
  const h=cut('function usHere(ll){','\nfunction usSearch');
  A.ok(!/ll:ll|place=/.test(h));
});
test('개인정보 안내는 두 곳이 같고, 확인 중이라는 말이 없다',()=>{
  const body=priv.match(/<section><p>(<b>수집 항목<\/b>[\s\S]*?)<\/p><\/section>/)?.[1];
  A.ok(body&&html.includes(body));
  A.ok(!body.includes('확인 중')&&!body.includes('실제 정보를 입력하지 마세요'));
  A.ok(body.includes('미국')&&body.includes('좌표도 이름 없이 카카오'));
});
test('위치 안내는 앱이 실제로 위치를 읽는 때와 같다',()=>{
  // 앱을 열 때 읽거나 기기에 남기면 안내에도 그렇게 적는다. 읽는 방법을 바꾸면 안내도 함께 바꾼다.
  const opens=/setTimeout\(geoOpen,60\)/.test(html)&&/geoOpen=\(\)=>geoMay\(\)\.then\(ok=>ok\?geoAsk\(\)/.test(html),keeps=html.includes('localStorage.setItem(GEO_KEY');
  for(const t of [priv,html]){
    A.equal(t.includes('앱을 열 때와 내 위치를 누를 때 좌표를 읽어'),opens);
    A.equal(t.includes('마지막 위치는 이 기기에만 남'),keeps);
  }
  if(opens)A.ok(!/단추를 누른 때만 가까운 곳|누를 때만 확인하고 저장하지/.test(html)&&!priv.includes('내 위치 단추를 누르면'));
});
test('중개소 매물 광고는 꼭 적을 것이 비면 올리지 못한다',()=>{
  for(const k of ['price','spec','off','rep','reg','addr','tel'])A.ok(cut('const ADNEED=','function adAdmin').includes("'"+k+"'"),k);
  A.ok(html.includes("toast('매물 광고에 꼭 있어야 해요: '+miss.join(', '));return"));
});
test('공개하기 전에 남의 사진과 대가 표시를 알리고, 내 사진 신고는 바로 가린다',()=>{
  A.ok(feed.includes("['now','내 사진이나 얼굴이에요']")&&feed.includes('맨 앞에 \\"광고\\"')||feed.includes('맨 앞에 "광고"'));
  A.ok(html.includes("' · 사진 한국관광공사'"));
});
test('약관은 한 벌이고, 약속한 30일을 두고 바꾼다: 지금 약관은 접어 두고 새 약관은 시행일과 함께 보인다',()=>{
  const js=read('app/core.js'),tos=js.match(/const AG=\[\['tos','이용약관',1,`([\s\S]*?)`\],/)[1],[now,old]=tos.split('<details class="lawOld">');
  A.ok(now.startsWith('<b>시행일</b> 2027년 1월 31일.'));
  for(let i=1;i<=14;i++)A.ok(now.includes('<b>제'+i+'조 '),i);
  A.ok(old.includes('지금 약관 (2027년 1월 30일까지)')&&old.includes('<b>제13조 게시글 삭제'));
  A.ok(old.includes('<b>제7조 게시물</b> 후기·댓글의 책임은 작성자에게 있습니다.'));
  A.equal(html.split('<b>2027년 1월 31일부터 바뀔 게시물 약속</b>').length-1,1);
  A.ok(html.includes('<summary>이용약관</summary><div id="terms-text"></div>')&&js.includes("t.innerHTML=AG[0][3]"));
  A.ok(!/\[상호|\[변호사|\[보관|초안/.test(tos+priv));
  A.ok(Date.parse('2027-01-31T00:00:00+09:00')-Date.parse('2026-12-29T23:59:00+09:00')>30*864e5);
});
test('새 약관은 시행일 전까지 미룰 수 있고, 메뉴는 이름으로 약관과 개인정보 안내를 연다',()=>{
  const js=read('app/core.js');
  A.ok(js.includes("AGFROM=Date.parse('2027-01-31T00:00:00+09:00')")&&js.includes('Date.now()<AGFROM')&&js.includes('id="aglater"'));
  A.ok(html.includes("k==='terms'?'이용약관':'개인정보 처리 안내'"));
});
test('개인정보 담당의 메일은 두 안내에 같은 값으로 하나만 있다',()=>{
  const m=t=>[...t.matchAll(/mailto:([^"]+)"/g)].map(x=>x[1]);
  A.equal(m(priv).length,1);A.ok(m(html).includes(m(priv)[0]));
  A.ok(priv.includes('개인정보 보호책임자는 운영자 근혁이고'));
});
