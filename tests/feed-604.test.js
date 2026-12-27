// 피드 다시 짜기: 사진 빈칸, 겹친 사진, 제목, 보내기
const test=require('node:test'),A=require('node:assert/strict'),fs=require('fs'),path=require('path');
const html=fs.readFileSync(path.join(__dirname,'../app/index.html'),'utf8');
const cut=(a,b)=>{const i=html.indexOf(a),j=html.indexOf(b,i);A.ok(i>=0&&j>i,a);return html.slice(i,j)};
test('사진 번호가 그림 자체에 있어도 서버에서 받아 보여 준다',async()=>{
 const f=new Function('db','usCache','document',cut('async function usLoad(img){','window.X_shot=')+'return usLoad');
 const img={dataset:{shotid:'abcdef1'},closest:()=>null,isConnected:true},cache=new Map(),d='data:image/jpeg;base64,AAAA';
 await f({doc:p=>(A.equal(p,'pics/abcdef1'),{get:async()=>({data:()=>({d})})})},cache,{querySelectorAll:q=>q.includes('img[data-shotid="abcdef1"]')?[img]:[]})(img);
 A.equal(img.src,d);A.equal(cache.get('abcdef1'),d);
 for(const g of ['function rhFeedTile(c){','const dShot=c=>'])A.ok(html.slice(html.indexOf(g),html.indexOf(g)+900).includes('data-shotid="'),g);
});
test('장소 없는 기록은 직접 쓴 글이 제목이고, 보낼 때 이름으로 새지 않는다',()=>{
 const RH=require('../app/record-hub.js');
 const [T,S]=new Function('RH','rhHomeName','rhLink','rhLinkName',cut('const rhBare=c=>','const rhSaved=')+cut('function rhShareTitleOf(c)','function rhShareDialog')+'return [rhTitle,rhShareTitleOf]')(RH,()=>'',()=>null,()=>'');
 A.equal(T({text:'첫 겨울 바다\n둘째 줄'}),'첫 겨울 바다');A.equal(S({text:'첫 겨울 바다'}),'');
 A.equal(T({text:'맛있다',pn:'언덕 식당'}),'언덕 식당');A.equal(S({text:'맛있다',pn:'언덕 식당'}),'언덕 식당');
 A.equal(T({pics:['abcdef1']}),'사진 기록');
});
test('똑같은 사진은 한 번만 담고, 열 장을 넘으면 몇 장이 빠졌는지 알린다',()=>{
 const c=cut("if(e.target.id!=='usFile')return;",'document.addEventListener(');
 A.ok(html.includes('USMAX=10,'));A.ok(c.includes('if(have.has(p))same++')&&c.includes("left+'장은 빠졌어요.'"));
});
