// 105.773 다녀온 곳: 넓게 보면 숫자로 묶이고, 좁히면 하나씩, 더 좁히면 이름까지
const {test}=require('node:test'),A=require('node:assert/strict'),S=require('./_full.js')();
const at=(a,b)=>{const i=S.indexOf(a);A.ok(i>=0,a);return S.slice(i,S.indexOf(b,i))};
const f=new Function(at('const recR=lv=>','// 묶음을 누르면')+at('const recSplit=','const recSize')+';return {recGroups,recAt,recSplit}')();
let sd=7;const R=()=>(sd=(sd*16807)%2147483647)/2147483647,L=Array.from({length:700},(_,i)=>{const s=i%4;return {id:'c'+i,name:'가게'+i,lat:[37.55,37.5,35.16,38.07][s]+R()*.1,lng:[127,127.05,129.1,128.6][s]+R()*.1}});
const sum=G=>G.reduce((n,g)=>n+g.n,0);
test('어느 배율에서도 한 곳도 빠지지 않고, 좁힐수록 더 나뉜다',()=>{let was=0;for(const lv of [13,11,9,7,5,3,1]){const G=f.recGroups(L,lv);A.equal(sum(G),700);A.ok(G.length>=was,lv+'');was=G.length}A.ok(f.recGroups(L,13).length<=4);A.ok(f.recGroups(L,1).length>680)});
test('배율 하나를 묶는 데 오래 걸리지 않고, 같은 배율은 다시 세지 않는다',()=>{const t=performance.now();for(const lv of [12,9,6,3])f.recGroups(L,lv);A.ok(performance.now()-t<400);A.equal(f.recAt(L,7),f.recAt(L,7));A.notEqual(f.recAt(L,7),f.recAt([...L],7))});
test('묶음을 누르면 처음 나뉘는 배율로 가고, 같은 자리면 0이다',()=>{const g=f.recGroups(L,13)[0],l=f.recSplit(g,13);A.ok(l>0&&l<13&&f.recGroups(g.L,l).length>1);const same=f.recGroups([{id:'a',lat:37,lng:127},{id:'b',lat:37,lng:127}],5)[0];A.equal(same.n,2);A.equal(f.recSplit(same,5),0)});
test('비호감뿐인 묶음만 회색이다',()=>{const g=f.recGroups([{id:'a',lat:37,lng:127,bad:true},{id:'b',lat:37,lng:127}],5)[0];A.equal(g.bad,false);A.equal(f.recGroups([{id:'a',lat:37,lng:127,bad:true}],5)[0].bad,true)});
test('넓게 볼 때 찾은 곳의 핀은 쉬고, 긴 목록은 나눠 붙인다',()=>{A.ok(S.includes('.rhMiniPins.far .rhNPin:not(.sel){display:none!important}'));A.ok(at('function rhNearRest(){','// 맛집에서').includes('rhNearEnd()'))});
test('볼 종류를 고르면 하트도 그 종류로 다녀온 곳만 남고, 같은 고르기는 다시 거르지 않는다',()=>{const RH={catList:c=>c==='all'?['all']:c.split('+')},v=new Function('RH',at('let RECCAT=null;','\n')+';return recCatView')(RH),A1=[{group:'food'},{group:'cafe'},{group:'etc'}];A.equal(v(A1,'all'),A1);A.deepEqual(v(A1,'food').map(x=>x.group),['food']);A.equal(v(A1,'food'),v(A1,'food'));A.equal(v(A1,'food+cafe').length,2);A.equal(v(A1,'lot').length,0)});
test('다녀온 곳은 종류 줄의 하트와 볼 곳 창에서 켜고, 지도 위에 따로 떠 있지 않다',()=>{A.ok(at('function rhNearCatsHTML(){','\nfunction ').includes('data-recmap'));A.ok(at('const rhCatMoreIn=','\nfunction ').includes('data-rhcatrec'));A.ok(!at('function rhNearMapView(){','\n}').includes('data-recmap'))});
test('목록만 바꾼 뒤에는 화면 전체를 다시 그린다(다녀온 곳을 껐다 켜도 목록이 따라온다)',()=>{A.ok(at('function rhAfterCenter(){','rhMiniMount()').includes('p.__lh=null'))});
