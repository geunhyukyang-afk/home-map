require('./_page');
// 앱을 다시 열 때 데이트 화면 틀을 먼저 보인다: 언제 보이고 언제 여는 그림 그대로인지, 먼저 누른 단추를 이어 주는지 본다.
const test=require('node:test'),A=require('node:assert'),fs=require('fs'),path=require('path');
const h=fs.readFileSync(path.join(__dirname,'../app/index.html'),'utf8'),c=fs.readFileSync(path.join(__dirname,'../app/core.js'),'utf8'),src=/<script id="splash-shell">([\s\S]*?)<\/script>/.exec(h)[1];
const run=(store,{search='',hash='',on=null,ms=0}={})=>{
 let click=null,later=[],pressed=[],pend=false,ev={};const S={className:'',innerHTML:'여는 그림',isConnected:true,classList:{contains:()=>false},addEventListener:(k,f)=>{click=f}},window={};
 const document={getElementById:id=>id==='hcSplash'?S:{click:()=>pressed.push(id)},querySelector:()=>({}),documentElement:{hasAttribute:()=>pend}};
 new Function('window','document','localStorage','sessionStorage','location','setTimeout','addEventListener',src)(window,document,{getItem:k=>store[k]??null},{getItem:()=>on},{search,hash},(f,t)=>t?later.push([f,t]):f(),(k,f)=>{ev[k]=f});
 later.filter(x=>x[1]<=ms).forEach(x=>x[0]());return {S,window,pressed,shown:()=>S.className==='hsS',tap:id=>click({target:{closest:q=>q==='[data-go]'?{dataset:{go:id},closest:()=>null,classList:{add(){}}}:null}}),pend:v=>pend=v,ev}
};
const M={'izip-member':'1','hc-account':'u','hc-space':'c'};
test('로그인해 쓰던 사람이 데이트로 열 때 틀을 바로 보인다',()=>{const r=run(M);A.ok(r.shown());for(const t of ['맛집','카페','가 볼 곳','하루 코스','데이트','캘린더','피드','부동산','마이'])A.ok(r.S.innerHTML.includes(t),t);A.ok(run({...M,'hc-tab':'"apt"','hc-avw':'"list"','hc-uhou':'0'}).shown())});
test('다른 화면으로 열리거나 로그인, 초대, 첫 입력이 필요하면 여는 그림 그대로다',()=>{
 for(const [s,o] of [[{...M,'hc-tab':'"us"'},{on:'1'}],[{...M,'hc-tab':'"cal"'}],[{...M,'hc-avw':'"map"'}],[{...M,'hc-uhou':'1'}],[{...M,'hc-first':'u'}],[M,{search:'?invite=1'}],[M,{hash:'#a'}],[{'izip-member':'1'}],[{'izip-member':'1','hc-account':'u'}],[{...M,'izip-left':String(Date.now()-36e5),'hc-tabs':JSON.stringify(Array(6).fill('map'))}]])A.ok(!run(s,o).shown(),JSON.stringify(s));
 A.ok(run({...M,'hc-tab':'"us"','izip-left':String(Date.now()-36e5)}).shown(),'오래 나갔다 오면 데이트부터');A.ok(run({...M,'hc-tab':'"us"','izip-left':String(Date.now()-60000)}).shown(),'마이에서 끄고 새로 열면 데이트부터')});
test('처음 온 사람은 여는 그림을 먼저 보고, 0.7초가 지나도 덜 열렸으면 틀을 본다',()=>{A.ok(!run({}).shown());A.ok(run({},{ms:700}).shown())});
test('화면이 뜨기 전에 누른 단추는 화면이 준비된 뒤에 한 번 눌러 준다',()=>{
 let r=run(M);r.tap('tb-cal');r.window.hcShell.done();r.window.hcShell.done();A.deepEqual(r.pressed,['tb-cal']);
 r=run(M);r.pend(true);r.tap('bigS');r.window.hcShell.done();A.deepEqual(r.pressed,[]);r.ev['couple-ready']();A.deepEqual(r.pressed,['bigS']);r.window.hcShell.brand();A.equal(r.S.innerHTML,'여는 그림')});
test('틀의 이름은 실제 아래 메뉴와 같고, 사람마다 다른 것은 적지 않는다',()=>{const nav=/<nav class="bnav[\s\S]*?<\/nav>/.exec(h)[0];for(const [,id,t] of nav.matchAll(/id="tb-(\w+)"[\s\S]*?<span>([^<]+)<\/span>/g))A.ok(src.includes("['"+id+"','"+t+"'"),t);for(const id of ['bigS','nbell','bigP'])A.ok(h.includes('id="'+id+'"'));A.ok(!/hc-pro|hc-who|izip-guest/.test(src))});
test('화면 코드를 먼저 돌리는 것은 같은 계정, 같은 방일 때뿐이고 다르면 새로 연다',()=>{
 const f=c.slice(c.indexOf('  const mediaName='),c.indexOf('  function waitUser(){')),go=(store,u='u',x={})=>{let n=0;const w={};new Function('window','localStorage','location','privRun','GUEST','incoming','badLink',f+';privSoon({uid:"'+u+'"})')(w,{getItem:k=>store[k]??null},{search:x.search||'',hash:''},()=>n++,!!x.guest,x.incoming||'',false);return [n,w.hcMediaName?.('p')]};
 A.deepEqual(go(M),[1,'p/u/c']);A.deepEqual(go(M,'v'),[0,undefined]);A.equal(go({'hc-account':'u'})[0],0);A.equal(go(M,'u',{incoming:'A'})[0],0);A.equal(go(M,'u',{search:'?x=1'})[0],0);A.equal(go(M,'u',{guest:1})[0],0);
 A.match(c,/if\(privP&&!same\)\{window\.hcReload\(\);return\}/)});
