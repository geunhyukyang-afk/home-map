// 가게 찜: 집 찜과 같은 자리에 번호와 찾은 말만 둔다. 둘 다 찜한 곳이 앞에 온다.
const test=require('node:test'),A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'../app/index.html'),'utf8'),cut=(a,b)=>{const i=html.indexOf(a),j=html.indexOf(b,i);A.ok(i>0&&j>i,a);return html.slice(i,j)};
const run=(marks,peer)=>new Function('marks','peer',"const me='a',peerOf=()=>peer,mk=(u,i)=>marks[u]?.[i]||{},DCK={food:'맛집',cafe:'카페',etc:'장소'},esc=x=>String(x),nm=u=>'상대가';"+cut('const plLoved=','const plHeart=')+cut('function plLoveRail(){','function plLoveOpen(){')+"return {L:plLoves(),h:plLoveRail(),who:plLoves().map(plWho)}")(marks,peer);
test('찜한 곳이 없으면 줄을 만들지 않는다',()=>A.equal(run({a:{'apt-1':{i:'yes'}}},null).h,''));
test('두 사람 것을 합치고 둘 다 찜한 곳을 앞에 둔다',()=>{
  const r=run({a:{'pl-1':{i:'yes',q:'가',c:'food',at:9},'pl-2':{i:'yes',q:'나',c:'cafe',at:1}},b:{'pl-2':{i:'yes',q:'나',c:'cafe',at:2},'pl-3':{i:'yes',q:'다',c:'x',at:3}}},'b');
  A.deepEqual(r.L.map(o=>o.q),['나','가','다']);A.deepEqual(r.who,['둘 다 찜','내가 찜','상대가 찜']);A.ok(r.h.includes('찜한 곳 <small>3</small>'));
});
test('주소와 전화번호는 적지 않는다',()=>{const s=cut("const s=x?plStop(x):null,v=","PLSEEN.set(id,{...x,dist:0});");A.equal(/addr|phone/.test(s),false)});
