require('./_page');
// 사장님 가게 등록: 정한 칸만 나가고, 확인이 끝나면 등록번호와 등록증이 지워진다.
const {test}=require('node:test'),A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const S=require('../app/shop-info.js'),read=f=>fs.readFileSync(path.join(__dirname,'../app',f),'utf8');
const PIC='data:image/jpeg;base64,AAAA',FV={delete:()=>'__del',serverTimestamp:()=>'__now'};
// 문서만 흉내 내는 작은 서버.
function fake(){
  const M=new Map(),put=(p,v,o)=>{const b=o?.merge?structuredClone(M.get(p)||{}):{};const mix=(a,x)=>{for(const k in x)if(x[k]==='__del')delete a[k];else if(o&&x[k]&&typeof x[k]==='object'&&!Array.isArray(x[k]))mix(a[k]||={},x[k]);else a[k]=x[k];return a};M.set(p,mix(b,v))};
  const snap=p=>({id:p.split('/')[1],exists:M.has(p),data:()=>M.get(p)}),doc=p=>({p,get:async()=>snap(p)});
  const q=(c,F=[])=>({where:(k,o,v)=>q(c,[...F,x=>o==='in'?v.includes(x[k]):x[k]===v]),limit:()=>q(c,F),get:async()=>({docs:[...M.keys()].filter(p=>p.startsWith(c+'/')&&F.every(f=>f(M.get(p)))).map(snap)})});
  const w=()=>{const J=[];return{set:(r,v,o)=>J.push(()=>put(r.p,v,o)),update:(r,v)=>J.push(()=>{if(!M.has(r.p))throw Error('no doc');put(r.p,v,{merge:true})}),delete:r=>J.push(()=>M.delete(r.p)),commit:async()=>J.forEach(f=>f())}};
  return{M,doc,collection:c=>q(c),batch:w,runTransaction:async f=>{const t=w();let wrote=false;for(const k of ['set','update','delete']){const g=t[k];t[k]=(...a)=>{wrote=true;g(...a)}}t.get=r=>{A.ok(!wrote,'읽기는 쓰기보다 먼저');return r.get()};const r=await f(t);await t.commit();return r}}
}
const SHOP={id:'12345',name:'가게',addr:'서울'},INFO={open:'11:00',close:'21:00',off:['월'],menu:[{n:'국수',p:9000}],type:'food'},PROOF={bno:'1208147521',docs:{biz:PIC,open:PIC}};
test('사업자등록번호는 마지막 자리까지 맞아야 한다',()=>{
  A.equal(S.bno('120-81-47521'),'1208147521');for(const x of ['1208147522','123','0000000000',''])A.equal(S.bno(x),'')
});
test('정한 칸만 남기고 위험한 글은 화면에서 힘을 잃는다',()=>{
  const c=S.clean({say:'<img src=x onerror=1>',link:'javascript:alert(1)',menu:[{n:'"><b>',p:1000},{n:'값 없음'}],off:['월','x'],open:'25:00',close:'10:00',bno:'1',park:'?'});
  A.deepEqual(Object.keys(c).sort(),['close','link','menu','off','open','park','reg','rest','say','tel','type']);A.equal(c.link,'');A.equal(c.menu.length,1);A.equal(c.open+c.close,'');
  const h=S.html({info:{...c},pics:['https://evil.test/a.jpg','data:image/svg+xml;base64,AA'],at:1});A.ok(!/<img|<b>"|onerror=1>/.test(h.replace(/&#\d+;/g,'')),h);
});
test('한쪽만 적은 칸은 말없이 버리지 않고 알려 준다',()=>{
  A.equal(S.wrong({open:'11:00',close:''})[0],'open');A.equal(S.wrong({menu:[{n:'국수',p:''}]})[0],'menu0');A.equal(S.wrong({link:'http://a.b'})[0],'link');A.equal(S.wrong({menu:[{n:'',p:''}]}),null)
});
test('영업시간은 밤을 넘기면 다음 날이라고 적는다',()=>{A.equal(S.hours(S.clean({open:'18:00',close:'02:00',off:'none'})),'18:00~다음 날 02:00 · 쉬는 날 없음');A.equal(S.hours(S.clean(INFO)),'11:00~21:00 · 월 휴무')});
test('신청, 승인, 수정, 내리기를 거치면 등록번호와 등록증, 남은 조각이 없다',async()=>{
  const F=fake();let t=1e12;const O=S.owner(F,'u1',()=>++t),K=S.keeper(F,FV,()=>++t);
  await O.send(SHOP,{info:INFO,pics:[PIC],own:true,proof:PROOF});A.equal((await O.list())[0].st,'wait');
  await O.send(SHOP,{info:INFO,pics:[PIC,PIC],own:true,proof:PROOF});let W=await K.waiting();A.equal(W.length,1,'다시 보내면 옛 신청은 지운다');A.equal(F.M.size,5);
  A.equal(await K.proof(W[0],'open'),PIC);await K.approve(W[0],await K.pics(W[0]));
  A.deepEqual([...F.M.keys()].sort(),['pub/shop_12345','pub/shops','reports/'+W[0].id].sort());A.ok(!JSON.stringify([...F.M]).includes('1208147521'));
  A.deepEqual(Object.keys(F.M.get('pub/shop_12345')).sort(),['addr','at','by','info','name','pics','rid']);
  const s=(await O.list())[0];A.equal(s.st,'live');A.equal(await K.left(s.live),false);
  await O.send(SHOP,{info:{...INFO,say:'새 글'},pics:[],own:true,proof:null});A.equal((await O.list())[0].st,'wait');A.equal((await O.list())[0].live.info.say,'','확인 전에는 전에 올린 것이 보인다');
  W=await K.waiting();await K.approve(W[0],[]);A.equal(F.M.get('pub/shop_12345').info.say,'새 글');A.equal(F.M.size,3,'옛 신청은 지운다');
  await O.send(SHOP,{off:true});A.equal((await O.list())[0].st,'off');W=await K.waiting();await K.remove('12345',W[0]);
  A.deepEqual([...F.M.keys()],['pub/shops']);A.deepEqual(F.M.get('pub/shops').ids,{});A.deepEqual(await O.list(),[])
});
test('남의 가게는 등록증 없이 바꾸거나 내리지 못하고, 돌려보내면 등록증만 지운다',async()=>{
  const F=fake();let t=1e12;const a=S.owner(F,'u1',()=>++t),b=S.owner(F,'u2',()=>++t),K=S.keeper(F,FV,()=>++t);
  await a.send(SHOP,{info:INFO,pics:[],own:true,proof:PROOF});await K.approve((await K.waiting())[0],[]);
  await b.send(SHOP,{info:INFO,pics:[],own:true,proof:null});await A.rejects(K.approve((await K.waiting())[0],[]),/proof/);
  await b.send(SHOP,{off:true});await A.rejects(K.remove('12345',(await K.waiting())[0]),/owner/);
  await b.send(SHOP,{info:INFO,pics:[PIC],own:true,proof:PROOF});const r=(await K.waiting())[0];await K.refuse(r,'상호가 달라요');
  const s=(await b.list())[0];A.equal(s.st,'back');A.equal(s.last.reply,'상호가 달라요');A.ok(!s.last.proof&&!F.M.has('reports/'+r.id+'_cbiz')&&!F.M.has('reports/'+r.id+'_copen')&&F.M.has('reports/'+r.id+'_p0'));A.equal(F.M.get('pub/shop_12345').by,'u1');
  await A.rejects(K.approve(r,[]),/changed/,'이미 끝난 신청은 다시 올리지 못한다');
  for(const k of [...F.M.keys()])if(F.M.get(k).uid==='u1')F.M.delete(k);A.equal(await K.left(await K.live('12345')),true,'탈퇴한 사람의 가게를 찾는다')
});
test('업종마다 칸과 서류가 다르고, 업종을 바꾸면 그 업종의 서류를 다시 받는다',async()=>{
  A.deepEqual([S.typeFor('FD6'),S.typeFor('CE7'),S.typeFor('AG2'),S.typeFor('')],['food','food','home','etc']);A.equal(S.clean({type:'constructor'}).type,'etc');
  const h=S.clean({...INFO,type:'home',reg:'11200-2024-00001'});A.equal(h.menu.length,0);A.equal(h.reg,'11200-2024-00001');A.equal(S.clean({...INFO,reg:'11200-2024-00001'}).reg,'');
  A.equal(S.wrong({type:'home',reg:'모름'})[0],'reg');A.equal(S.wrong({type:'home',reg:h.reg,menu:[{n:'국수',p:''}]}),null);
  const F=fake();let t=1e12;const O=S.owner(F,'u1',()=>++t),K=S.keeper(F,FV,()=>++t);
  await O.send(SHOP,{info:INFO,proof:{bno:'1208147521',docs:{biz:PIC}}});await A.rejects(K.approve((await K.waiting())[0],[]),/proof/,'영업신고증이 빠졌다');
  await O.send(SHOP,{info:INFO,proof:PROOF});await K.approve((await K.waiting())[0],[]);
  await O.send(SHOP,{info:h});await A.rejects(K.approve((await K.waiting())[0],[]),/proof/,'부동산으로 바꾸려면 자격증이 있어야 한다');
  await O.send(SHOP,{info:h,proof:{bno:'1208147521',docs:{biz:PIC,lic:PIC,open:PIC}}});const r=(await K.waiting())[0];A.deepEqual(r.proof.docs,['biz','lic'],'필요 없는 서류는 보내지 않는다');
  await K.approve(r,[]);A.ok(![...F.M.keys()].some(k=>/_c/.test(k)));A.match(S.html(F.M.get('pub/shop_12345')),/11200-2024-00001/)
});
test('사진은 써도 된다는 확인이 있어야 보내고 올린다',async()=>{
  const F=fake(),O=S.owner(F,'u1'),K=S.keeper(F,FV);await A.rejects(O.send(SHOP,{info:INFO,pics:[PIC],proof:PROOF}),/own/);A.equal(F.M.size,0);
  await O.send(SHOP,{info:INFO,pics:[PIC],own:true,proof:PROOF});const r=(await K.waiting())[0];A.ok(r.own>0);await A.rejects(K.approve({...r,own:0},[PIC]),/own/)
});
test('가게 창은 등록된 가게만 서버에 묻는다',async()=>{
  const L=[],r=S.reader(async p=>{L.push(p);return p==='pub/shops'?{ids:{12345:1}}:{info:INFO}});
  A.equal(await r('999'),null);A.equal(await r('abc'),null);A.ok(await r('12345'));await r('12345');A.deepEqual(L,['pub/shops','pub/shop_12345'])
});
test('켜기 전에는 앱에 흔적이 없고, 켤 때는 개인정보 안내에도 적혀 있어야 한다',()=>{
  const h=require('./_full.js')();A.ok(h.includes("if(!siOn()||!me||!db||window.hcGuest?.()")&&read('sw.js').includes("'shop-info.js'"));
  A.match(read('shop/index.html'),/noindex/);if(S.ON)for(const t of [h,read('privacy.html')])for(const k of ['사업자등록번호','중개사무소 등록번호',...Object.values(S.DOCS)])A.ok(t.includes(k),'개인정보 안내에 적혀 있다: '+k)
});
