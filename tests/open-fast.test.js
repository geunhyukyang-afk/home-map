// 여는 속도: 다시 열 때 먼저 찾고 먼저 보이는 것이 지켜야 할 것들.
const test=require('node:test'),A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,'../app',f),'utf8'),s=read('priv/core.js'),h=read('index.html'),cut=(a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i);A.ok(i>=0&&j>i,a);return s.slice(i,j)};
test('기기에 두는 것은 시군구 이름, 가게 번호, 화면 제목뿐이다',()=>{
 const place=cut('function dPlace(){','\n');A.ok(!/\bll:|lat:|lng:/.test(place));A.ok(!place.includes('hMidInfo'));
 const keep=cut('function dqKeep(','\n}');A.ok(keep.includes('ids:P.stops.map')&&!/x\.x\.(addr|cat)/.test(keep));A.ok(keep.includes("/^[twg]/.test"));
 const face=cut('function dFace(){','\n}');A.ok(face.includes("m:'rank'")&&!/x\.name|rhTitle|\.src\b(?!\))/.test(face)&&!face.includes('visitkorea'),'제목과 칸 자리만')
});
test('미리 찾은 것은 내 정보가 온 뒤에 가고 싶지 않은 곳을 빼고 쓴다',()=>{
 const near=cut('function dqNear(','\n}'),base=cut('function dqBase(','\n}');A.ok(near.includes('filter(x=>!dqNo(x))'));A.ok(!/dqNo|dqTaste|comments/.test(base),'미리 찾는 것에는 내 기록을 쓰지 않는다');
 A.ok(!/like|taste/.test(cut('function dqKeep(','\n}')),'취향은 적지 않는다');
 A.ok(cut('function dLoad(){','\n}').includes("if(DPK.guess){DPK.guess=0"));A.ok(cut('function dPaint(){','\n}').includes('dHold()'))
});
test('기다림에는 끝이 있다',()=>{A.ok(s.includes("'area'?3500:0"));A.ok(cut('function natLater(){','\n}').includes('t<6000'));A.ok(h.includes('performance.now()+1200'))});
test('집 자료는 데이트 코스 뒤에, 집 화면이면 바로 읽는다',()=>{A.ok(cut('function natLater(){','\n}').includes('!onDate())return false'));A.ok(read('priv/finder.js').includes('window.X_natLater?.()'))});
test('여는 틀은 때가 지난 글을 보이지 않고, 받은 글을 코드로 넣지 않는다',()=>{const f=h.slice(h.indexOf('const face=()=>{'),h.indexOf('화면이 뜨기 전에 누른 단추'));A.ok(f.includes('v.w!==screen.width')&&f.includes('textContent')&&!f.includes('innerHTML'))});
test('맛집으로 열리던 사람에게는 맛집 모양의 틀이 먼저 뜬다',()=>{const f=cut('function dFace(){','\n}');A.ok(f.includes("m:'rank'"));A.ok(h.includes("if(v.m!=='rank')return")&&h.includes('<b>맛집</b><span>카페</span><span>가 볼 곳</span><span>하루 코스</span>'))});

test('고르는 방식이 바뀌면 오늘 고른 코스를 그대로 쓰지 않는다',()=>{
 const src=require('node:fs').readFileSync(require('node:path').join(__dirname,'../app/priv/core.js'),'utf8'),i=src.indexOf('const dqSum='),line=src.slice(i,src.indexOf('\n',i)),f=r=>new Function('window',line+';return dqSum')({DateCourse:{RULE:r}});
 const as=require('node:assert/strict');as.notEqual(f('a|')('같은 조건'),f('b|')('같은 조건'));as.equal(f('a|')('같은 조건'),f('a|')('같은 조건'));as.ok(require('../app/date-course.js').RULE);
});
