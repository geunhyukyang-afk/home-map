const test=require('node:test'),A=require('node:assert'),fs=require('fs'),path=require('path');
const R=f=>fs.readFileSync(path.join(__dirname,'../app',f),'utf8'),s=R('priv/core.js'),css=R('style.css'),html=R('index.html');
test('두 손가락으로 글씨를 키울 수 있다',()=>{const vp=/<meta name="viewport" content="([^"]+)"/.exec(html)[1];A.doesNotMatch(vp,/user-scalable|maximum-scale/);A.ok(css.includes('html,body{touch-action:pan-x pan-y pinch-zoom}'));A.ok(css.includes('main,#sheet{touch-action:pan-y pinch-zoom}'))});
test('화면을 채운 지도와 사진에서는 화면이 커지지 않고, 닫으면 다시 풀린다',()=>{A.ok(s.includes("contains('mapView')||!!document.querySelector('body>.mapWide,body>.usBig,body>.usEd')"));A.ok(s.includes("vp.content=own?V+', maximum-scale=1':V"));A.ok(css.includes('html.own2,html.own2 :is(body,main,#sheet){touch-action:pan-x pan-y}'))});
test('키워 둔 동안에는 한 손가락 밀기가 화면을 바꾸거나 창을 닫지 않는다',()=>{A.ok(s.includes('e.touches.length===1&&!PZ.on()&&!hard(e.target)'));A.ok(R('sheet.js').includes('(window.visualViewport?.scale||1)>1.02?null:find(e.target)'))});
test('마이를 열 때 전국 집을 다시 셈하지 않는다',()=>{const f=s.slice(s.indexOf('function myTop('),s.indexOf('const bkHTML='));A.ok(f.length>200);A.doesNotMatch(f,/X_rtPre|benList/);A.ok(R('priv/notice.js').includes('NX.recTop(XBG.aAll(NX.APT.filter(inRg)))'))});
test('흐린 회색 글씨를 쓰지 않는다',()=>A.doesNotMatch(css+R('big.css'),/#8A837F/i));
