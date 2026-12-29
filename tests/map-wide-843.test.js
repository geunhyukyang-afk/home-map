// 105.843 작은 지도는 두 번 누르면 화면 전체로 열리고, 크게 열린 지도에서는 한 단계 커진다.
const {test}=require('node:test'),A=require('node:assert/strict'),S=require('./_full.js')(),fs=require('node:fs'),path=require('node:path');
const cut=(a,b)=>{const i=S.indexOf(a);A.ok(i>=0,a);return S.slice(i,S.indexOf(b,i))};
const run=el=>{const did=[];new Function('dblZoom','mapWide','DBL','clearTimeout',cut('const dblTwice=','function mapWide(')+';return dblTwice')(()=>did.push('확대'),()=>did.push('창'),{},()=>{})(el(did),1,1);return did.join()};
const mk=(cap,small,wide)=>did=>({closest:q=>q==='.dMapCard'?(cap?{querySelector:()=>({click:()=>did.push('크게')})}:null):q==='.mapWide'?wide:null,matches:()=>small});
test('크게 보기가 있으면 그 단추로, 창 안의 작은 지도는 큰 창으로, 큰 지도는 확대',()=>{
 A.equal(run(mk(1,0,0)),'크게');A.equal(run(mk(0,1,0)),'창');A.equal(run(mk(0,1,1)),'확대');A.equal(run(mk(0,0,0)),'확대')});
test('큰 창을 닫으면 지도를 제자리에 돌려놓는다',()=>{const b=cut('function mapWide(','// 빈 자리를 한 번');for(const k of ['el.before(gap)','gap.replaceWith(el)','d.showModal()','map.relayout();map.setCenter(c)'])A.ok(b.includes(k),k)});
test('추천 집의 번호와 보던 자리를 큰 지도로 들고 간다',()=>{const b=cut("if(!e.target.closest?.('.hMapCard [data-avw=\"map\"]')",'},true);');A.ok(b.includes('topKeep(HMINI.pins.filter(p=>p.no&&p.ll))'));A.ok(b.includes('{c:ll,lv})'))});
test('본문 묶음에 같은 이름을 두 번 만들지 않는다',()=>{new Function(fs.readFileSync(path.join(__dirname,'../app/priv/core.js'),'utf8'))});
