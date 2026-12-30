// 데이트 첫 화면: 음식 단추, 우리의 맛집, 동네 맛집 순위가 먼저이고 하루 코스는 마지막 탭이다.
const test=require('node:test'),A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const s=fs.readFileSync(path.join(__dirname,'..','app','priv','core.js'),'utf8');
const cut=(a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i+1);A.ok(i>=0&&j>i,a);return s.slice(i,j)};
test('한 가게는 잘게 나눈 음식 한 곳에만 들고, 세 곳이 안 되는 음식은 단추로 만들지 않는다',()=>{
  const f=new Function(cut('const FKN=','let FKP=')+';return {fkSub,fkSubs}')(),x=(cat,name='가게')=>f.fkSub({cat:'음식점 > '+cat,name});
  for(const [c,id] of [['한식 > 육류,고기 > 삼겹살','bbq'],['한식 > 육류,고기 > 갈비','galbi'],['한식 > 육류,고기 > 곱창,막창','gop'],['양식 > 이탈리안','pasta'],['일식 > 초밥,롤','sushi'],['일식 > 일본식라면','ramen'],['일식 > 돈까스,우동','katsu'],['한식 > 국밥','gukbap'],['한식 > 냉면','cold'],['아시아음식 > 동남아음식 > 베트남음식','pho'],['한식',''],['술집 > 일본식주점','izakaya']])A.equal(x(c),id,c);
  A.equal(x('한식','춘천닭갈비'),'dakg');A.equal(x('한식 > 해장국','왕갈비탕'),'gukbap');
  const P=n=>({id:n,name:n,cat:'음식점 > 일식 > 초밥,롤'}),v={K:[{id:'jp',L:[P('a'),P('b'),P('c')]},{id:'x',L:[P('a'),{id:'z',name:'z',cat:'음식점 > 한식 > 국밥'}]}]};
  A.deepEqual(f.fkSubs(v).map(k=>[k.id,k.L.length]),[['sushi',3]]);
});
test('동네 순위는 음식별 점수를 한 줄로 세우고, 다 나올 때까지 기다린다',()=>{
  const RKS=new Map(),K=[{id:'kor',L:[{id:'a',dist:1},{id:'b',dist:2}]},{id:'jp',L:[{id:'c',dist:3},{id:'a',dist:1}]}],h={ll:[1,2]},v={K};
  const f=new Function('RKS','fkTop','fkKey','fkPics','window','RH',cut('function fkAll(','function fkAllSet(')+';return fkAll')(RKS,v=>v.K,(h,id)=>id,()=>[],{},{});
  const put=(k,pt)=>RKS.set(k,{ids:Object.assign(Object.keys(pt),{pt,known:9,of:10})});
  A.equal(f(h,v),null);put('kor',{a:50,b:70});A.equal(f(h,v),null,'하나라도 아직이면 순위를 말하지 않는다');put('jp',{c:60,a:50});
  A.deepEqual(f(h,v).L.map(o=>[o.x.id,o.pt]),[['b',70],['c',60],['a',50]]);put('jp',{c:99});A.equal(f(h,v).L[0].x.id,'b','보는 동안 차례를 바꾸지 않는다');
  const w={K:[{...K[0],late:1},K[1]]};A.deepEqual(f(h,w).L.map(o=>o.x.id),['c'],'점수를 못 받은 음식은 순위에 넣지 않는다');
});
test('찜과 다녀온 점수를 섞지 않고, 합쳐 세 곳이 되면 맨 위에 선다',()=>{
  const u=cut('function umHTML(){','// 동네 맛집 순위: 1위는');A.match(u,/W\.length\+G\.length<3/);A.match(u,/'다녀온 순위'/);A.match(u,/'가고 싶은 곳'/);
  const m=cut('function fkMainHTML(){','// 목록 위쪽'),at=t=>{const i=m.indexOf(t);A.ok(i>0,t);return i};A.ok(at('fkChips(v)')<at('um+\'<div id="fkR">')&&at('id="fkR"')<at('음식별 순위'));
  A.ok(m.includes('goLine(')&&m.includes('dTop()')&&m.includes('data-mnu="cplm"')&&m.includes('msRow()'),'약속, 상대 소식, 초대, 나만의 맛집은 그대로 있다');
});
test('새로 열면 맛집이 먼저고, 하루 코스는 지우지 않고 마지막 탭으로 둔다',()=>{
  A.ok(s.includes("const dView=()=>store.get('hc-dview','')==='date'?'date':'near';"));A.ok(s.includes("sessionStorage.setItem('hc-dv','1')"));
  const k=cut('const bigKHTML=','const bigLoc=');A.ok(k.indexOf('Object.keys(RKN)')<k.indexOf('하루 코스'));
});
test('세 곳을 코스로 담을 때 만들어 둔 코스를 지우지 않는다',()=>{const f=cut("closest?.('[data-nxgo]')",'});');A.match(f,/S=dcClean\(own\[key\]\)/);A.ok(!/S\.length=0|own\[key\]=\[\]/.test(f));A.match(f,/만들어 둔 코스 뒤에/)});
