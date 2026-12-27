const test=require('node:test'),A=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const html=fs.readFileSync(__dirname+'/../app/index.html','utf8');
const cut=(a,b)=>{const i=html.indexOf(a);A.ok(i>=0,a);return html.slice(i,html.indexOf(b,i))};
test('추천할 집이 없으면 빈 추천 칸 대신 지역을 바로 고른다',()=>{
 const c={PRO:{},knowsCash:()=>true,guessOn:()=>false,ourW:()=>'우리',esc:String,needPick:()=>'',recCardHTML:()=>'<card>',mapRecRows:()=>({rows:[],total:0,msg:'없음'})};
 vm.createContext(c);vm.runInContext(cut('function areaSheetBody(','// 추천 매물 카드 한 장'),c);
 const L=[{key:'11',name:'서울',n:5},{key:'41',name:'경기',n:9}],h=c.areaSheetBody([],'',L);
 A.match(h,/어느 지역을 볼까요\?/);A.ok(!h.includes('조건 추천'));A.ok(!h.includes('<details'));A.ok(h.indexOf('경기')<h.indexOf('서울'));A.equal((h.match(/<div/g)||[]).length,(h.match(/<\/div>/g)||[]).length);
 c.mapRecRows=()=>({rows:[1],total:4});const g=c.areaSheetBody([],'11',L);A.match(g,/추천 4곳 보기/);A.match(g,/<details class="areaFold"/);A.equal((g.match(/<div/g)||[]).length,(g.match(/<\/div>/g)||[]).length);
});
test('말끝을 받침에 맞춘다',()=>{A.match(html,/endsHard\(RH\.catName\(N\.cat\)\)\?'이':'가'/);A.match(html,/endsHard\(kind\)\?'은':'는'/);A.match(html,/pj\('상대가 아직',p\)/)});
test('올해 계약이면 달과 날만 적는다',()=>{
 const c={now:new Date(2026,11,28),mapPriceLabel:x=>x};vm.createContext(c);vm.runInContext(cut('const soldSay=','const mapModes=').replace('const soldSay','var soldSay'),c);
 A.equal(c.soldSay('신고 실거래 · 2026.12.23 계약'),'12.23 계약');A.equal(c.soldSay('직거래 · 2025.12.21 계약'),'직거래 · 2025.12.21 계약');
});
test('지역을 물을 때 사는 곳을 먼저 보인다',()=>{
 const c={homeTowns:()=>[['나',[{cd:'11320'}]],['너',[{cd:'11320'}]]],regions:()=>[{sg:{11320:[],41480:[]}}],seenArea:()=>'41480'};vm.createContext(c);vm.runInContext(cut('function askAreas(','document.addEventListener('),c);
 A.equal(c.askAreas().join(),'11320,41480');c.homeTowns=()=>{throw Error()};A.equal(c.askAreas().join(),'41480');
});
test('볼 집 범위를 고르는 단추는 하나다',()=>A.ok(!html.includes('class="recPill"')));
