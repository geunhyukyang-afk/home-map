// 105.772 앱을 여는 화면: 만들다 만 회색 칸 대신 로고와 이름만 보이고, 데이트 첫 목록이 나온 뒤에 걷힌다.
const {test}=require('node:test'),A=require('node:assert/strict'),html=require('./_full.js')();
const src=/<script id="splash">([\s\S]*?)<\/script>/.exec(html)[1];
function run({rank=true}={}){
 let now=0,ob;const T=[],cls=new Set(),meta={content:'#F7F4F2'},S={isConnected:true,classList:{add:x=>cls.add(x),remove:x=>cls.delete(x),contains:x=>cls.has(x)},remove(){S.isConnected=false}},gate={hidden:false},st={boot:true,rank};
 const document={body:{prepend(){S.isConnected=true}},querySelector:q=>q.startsWith('meta')?meta:st.rank?null:{offsetParent:{}},getElementById:id=>id==='hcSplash'?S:id==='gate'?gate:id==='hcBoot'?st.boot&&{}:null};
 class MO{constructor(f){ob=f}observe(){}}
 new Function('window','document','MutationObserver','addEventListener','performance','setTimeout','clearTimeout',src)({},document,MO,()=>{},{now:()=>now},(f,ms)=>T.push({f,at:now+ms}),i=>{if(T[i-1])T[i-1].f=null});
 const go=ms=>{const end=now+ms;for(;;){const t=T.filter(x=>x.f&&x.at<=end).sort((a,b)=>a.at-b.at)[0];if(!t)break;now=Math.max(now,t.at);const f=t.f;t.f=null;f()}now=end};
 return {S,cls,meta,st,gate,go,look:()=>ob()}
}
test('준비가 끝나고 목록이 있으면 바로 걷고 위쪽 색을 되돌린다',()=>{const r=run();A.equal(r.meta.content,'#FF4F38');r.go(3000);A.ok(!r.cls.has('go'));r.st.boot=false;r.gate.hidden=true;r.look();r.go(40);A.ok(r.cls.has('go'));A.equal(r.meta.content,'#F7F4F2');r.go(400);A.equal(r.S.isConnected,false)});
test('첫 목록이 늦으면 기다리되 1.2초를 넘기지 않는다',()=>{const r=run({rank:false});r.st.boot=false;r.gate.hidden=true;r.look();r.go(900);A.ok(!r.cls.has('go'));r.st.rank=true;r.go(80);A.ok(r.cls.has('go'));const q=run({rank:false});q.st.boot=false;q.gate.hidden=true;q.look();q.go(1300);A.ok(q.cls.has('go'))});
test('로그인 화면이 나오면 걷고, 다시 준비하면 다시 덮는다',()=>{const r=run();r.st.boot=false;r.look();A.ok(r.cls.has('go'));r.go(400);A.equal(r.S.isConnected,false);r.st.boot=true;r.look();A.ok(r.S.isConnected&&!r.cls.has('go'))});
test('준비하는 동안 앱을 가리는 규칙이 여는 화면은 가리지 않는다',()=>{A.match(html,/html\[data-hc-pending\] body > :not\(#gate\):not\(#hcSplash\)/);A.ok(!html.includes('bootOne'))});
