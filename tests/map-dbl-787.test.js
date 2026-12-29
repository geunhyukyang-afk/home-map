// 105.787 지도를 두 번 누르면 누른 자리가 한 단계 커진다.
const {test}=require('node:test'),A=require('node:assert/strict'),S=require('./_full.js')();
const src=(()=>{const i=S.indexOf('const DBL={maps');return S.slice(i,S.indexOf("},true);",i)+8)})();
const mk=()=>{const on={},timers=[];let now=1e6;const Z=[],map={l:5,getLevel(){return this.l},setLevel(l,o){this.l=l;Z.push([l,!!o?.anchor])},getNode:()=>({getBoundingClientRect:()=>({left:0,top:0})}),getProjection:()=>({coordsFromContainerPoint:p=>p})};
 const el={dataset:{},classList:{add(){},remove(){}},contains:()=>true,matches:()=>false,closest:q=>q==='[data-dbl]'?el:null},btn={closest:q=>q.startsWith('button')?btn:el};
 const f=new Function('document','window','setTimeout','clearTimeout','Date','DMINI','HMINI',src+';return {dblMap,tapOnce}')({addEventListener:(t,g)=>{on[t]=g},elementFromPoint:()=>null},{kakao:{maps:{Point:class{constructor(x,y){this.x=x;this.y=y}}}}},(g,ms)=>{timers.push([g,now+ms]);return timers.length},i=>{if(timers[i-1])timers[i-1]=null},{now:()=>now},null,null);
 f.dblMap(map,el);const go=ms=>{now+=ms;for(let i=0;i<timers.length;i++)if(timers[i]&&timers[i][1]<=now){const g=timers[i][0];timers[i]=null;g()}};
 const tap=(x,y,t=el)=>{let no=0;on.touchstart({touches:[{clientX:x,clientY:y}],target:t});go(40);on.touchend({touches:[],changedTouches:[{clientX:x,clientY:y}],cancelable:true,preventDefault(){no=1}});return no};return {on,map,Z,go,tap,btn,el,f}};
test('빠르게 두 번 누르면 누른 자리를 지키며 한 단계만 커진다',()=>{const t=mk();A.equal(t.tap(100,100),0);t.go(100);A.equal(t.tap(104,98),1,'화면 확대와 뒤따르는 누르기를 막는다');A.deepEqual(t.Z,[[4,true]]);t.map.l=3;t.go(500);A.equal(t.map.l,4,'지도가 스스로 더 키우면 되돌린다')});
test('천천히, 먼 자리, 핀, 두 손가락은 확대가 아니다',()=>{let t=mk();t.tap(100,100);t.go(500);t.tap(100,100);A.equal(t.Z.length,0);t=mk();t.tap(100,100);t.go(60);t.tap(200,100);A.equal(t.Z.length,0);t=mk();t.tap(9,9,t.btn);t.go(60);t.tap(9,9,t.btn);A.equal(t.Z.length,0);
 t=mk();t.tap(100,100);t.on.touchstart({touches:[{},{}],target:t.el});t.on.touchend({touches:[],changedTouches:[{clientX:100,clientY:100}]});A.equal(t.Z.length,0)});
test('한 번 누른 동작은 두 번째 누름이 없을 때만 한다',()=>{const t=mk();let n=0;const g=t.f.tapOnce(()=>n++);t.tap(5,5);g({});t.go(100);t.tap(5,5);g({});t.go(400);A.equal(n,0);t.go(600);g({});t.go(310);A.equal(n,1)});
test('앱의 카카오 지도는 모두 같은 길을 쓴다',()=>{A.equal((S.match(/disableDoubleClickZoom:true/g)||[]).length,(S.match(/new kk?\.Map\(/g)||[]).length);A.ok(!S.includes('disableDoubleClickZoom:false'))});
