// 설치해 둔 앱은 아래 메뉴의 첫 화면 어디에서나 새 판으로 바뀐다. 기록을 쓰는 중이면 바뀌지 않는다.
const {test}=require('node:test'),A=require('node:assert/strict'),html=require('node:fs').readFileSync(require('node:path').join(__dirname,'../app/index.html'),'utf8');
const i=html.indexOf('const screenOK='),line=html.slice(i,html.indexOf('\n',i));
const ok=(back,seen,form)=>new Function('document','back',line+'return screenOK()')({getElementById:()=>form?{}:null,querySelectorAll:q=>q.split(',').filter(x=>seen.includes(x)).map(()=>({offsetWidth:9}))},back);
test('새 판으로 바꿔도 되는 화면',()=>{
  for(const s of ['#firstHome','#uhome','.rhRec'])A.equal(ok(false,[s],false),true,s);
  A.equal(ok(false,['.rhNearMap'],false),false);A.equal(ok(true,['.rhNearMap'],false),true);
  A.equal(ok(true,['.rhRec'],true),false,'기록을 쓰는 중');A.equal(ok(true,[],false),false);
  A.ok(html.includes('screenOK();\n  async function checkRelease'));
});
test('헷갈리던 이름은 화면에 없다',()=>{for(const w of ['<summary>한눈','더 넣기</summary>','데이트·맛집'])A.equal(html.includes(w),false,w)});
