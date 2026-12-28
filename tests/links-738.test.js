// 화면끼리 잇기: 피드의 글에서 가게 창으로 한 번에, 집에서 둘레 맛집·카페·가 볼 곳으로 한 번에.
const test=require('node:test'),A=require('node:assert/strict'),fs=require('fs'),path=require('path'),R=f=>fs.readFileSync(path.join(__dirname,'../app',f),'utf8'),html=require('./_full.js')(),feed=R('open-feed.js');
const cut=(a,b)=>{const i=html.indexOf(a),j=html.indexOf(b,i);A.ok(i>=0&&j>i,a);return html.slice(i,j)};
const eat=new Function('ridePoint','esc','window',cut('const eatNear=','window.X_eatNear')+';return eatNear')(L=>Array.isArray(L)&&L.length===2,String,{});
test('집 창에는 맛집, 카페, 가 볼 곳이 한 번에 열리는 단추로 나온다',()=>{const h=eat({ll:[37.5,127],n:'가아파트',id:'1',ar:59});A.deepEqual([...h.matchAll(/data-cat="(\w+)"/g)].map(m=>m[1]),['food','cafe','date']);A.equal((h.match(/data-hid="1"/g)||[]).length,3,'집으로 돌아오는 길')});
test('자리를 모르는 집에는 단추가 없다',()=>A.equal(eat({n:'나'}),''));
test('집 창 두 곳 모두 값 아래에 있다',()=>{A.ok(html.includes("window.X_vsNotice(a)}\n  ${eatNear(a)}"));A.ok(html.includes("${pick?'':window.X_eatNear({...a,ar:u.ar})}\n  </div>"))});
test('내 글과 전체 공개 글의 가게 이름을 누르면 가게 창이 열린다',()=>{A.ok(html.includes("(recShopOn(c)?'data-recshop':'data-rhopen')"));A.ok(html.includes('shop:ofShop'));A.match(feed,/if\(k==='shop'\)\{const p=[^\n]*await x\.shop\(p\)/);A.match(feed,/p\.pid&&p\.place&&x\.shop&&!p\.stops/)});
