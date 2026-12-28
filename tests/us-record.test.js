// 둘만의 기록: 사진과 글을 한 번에 저장하고, 지도 검색 결과는 장소 번호만 남기는지 보는 시험
// 실행: node --test tests/us-record.test.js
const test=require('node:test'),A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'../app/index.html'),'utf8');
const cut=(a,b)=>{const i=html.indexOf(a),j=html.indexOf(b,i);if(i<0||j<0)throw Error('코드를 찾지 못했어요: '+a);return html.slice(i,j)};

const saver=(members,sets)=>new Function('members','sets','HcKeep',`
 let OLDS=null,GUEST=false,CID='c1',ME={uid:'a'},notesPaused=false,CPL={members:['a','b']};const window={hcOwnsDevice:()=>true,hcRaw:v=>v};
 const act=()=>{},freezeNotes=()=>{notesPaused=true},noteAudienceMatches=l=>l.join()===CPL.members.join();
 const fdb={doc:p=>p,runTransaction:async f=>{const w=[];await f({get:async()=>({exists:true,data:()=>({members})}),set:(r,v)=>w.push([r,v])});sets.push(...w)}};
 ${cut('async function saveSharedNote(','  const $i=id=>')} return saveSharedNote`)(members,sets,{ensure:async()=>true});
test('글과 사진은 한 묶음으로 저장되고, 연결 상대가 바뀌면 아무것도 저장하지 않는다',async()=>{
 const note={item:'us',uid:'a',text:'좋았어',at:1,pics:['n1p0']},pics=[{id:'n1p0',d:'data:image/jpeg;base64,AA'}],ok=[],no=[];
 await saver(['a','b'],ok)('n1',note,pics);
 A.deepEqual(ok.map(x=>x[0]),['couples/c1/comments/n1','couples/c1/pics/n1p0']);A.equal(ok[1][1].uid,'a');
 A.ok(!JSON.stringify(ok[0][1]).includes('base64'),'목록에는 사진이 들어가지 않는다');
 await A.rejects(saver(['a','c'],no)('n1',note,pics),/audience/);A.equal(no.length,0);
});
test('카카오맵 검색 결과의 이름, 주소, 좌표, 분류는 저장하지 않는다',()=>{
 const RH=require('../app/record-hub.js');
 const found={id:'123456789',n:'검색한 이름',a:'검색한 주소',ll:[37.5,127],cat:'음식점 > 국수',url:'https://map.kakao.com/link/map/검색한 이름,37.5,127',ps:'kakao'};
 A.deepEqual(RH.placeToStore(found,''),{place:'123456789',ps:'kakao'});
 A.deepEqual(RH.placeToStore(found,' 우리 국숫집 '),{place:'123456789',ps:'kakao',alias:'우리 국숫집'});
 A.deepEqual(RH.placeToStore({id:'',n:'이름',ll:[37.5,127],url:'https://map.kakao.com/link/map/이름,37.5,127',ps:'kakao'},''),{ps:'kakao'},'링크 속 좌표도 남기지 않는다');
 A.deepEqual(RH.placeToStore({id:'',ll:[37.5,127],ps:'ll'},'우리 자리'),{lat:37.5,lng:127,ps:'ll',alias:'우리 자리'},'직접 정한 자리는 남긴다');
 A.deepEqual(RH.placeToStore(null,'x'),{});
 const save=cut('const note={item:d.home','await scope.saveSharedNote');
 A.ok(save.includes('RH.placeToStore(p,alias)'));A.ok(!/p\.(n|a|cat|url|ll)\b/.test(save),'저장 길에서 검색 값을 바로 쓰지 않는다');
 A.ok(!html.includes('d.alias=x.name')&&!html.includes("d.alias=r.name"),'검색한 이름을 이름 칸에 저절로 채우지 않는다');
 A.ok(save.includes('...(d.fd?{fd:d.fd}:{})')&&save.includes('...(rt?{rt}:{})')&&save.includes('...(Object.keys(rv).length?{rv}:{})'));
 A.ok(save.includes("...(orig&&orig.like&&typeof orig.like==='object'?{like:orig.like}:{})"),'고칠 때 하트는 남긴다');
});
test('기록을 지우거나 탈퇴하면 사진도 지운다',async()=>{
 let fail=true;const left=new Set(['couples/c1/comments/n1','couples/c1/pics/a','couples/c1/pics/b','couples/c1/pics/c','couples/c1/replies/r1']);
 const fdb={doc:p=>p,collection:p=>({where:(k,_,v)=>({get:async()=>({docs:p==='couples/c1/replies'&&k==='to'&&v==='n1'&&left.has(p+'/r1')?[{ref:p+'/r1'}]:[]})})}),batch:()=>{const w=[];return {delete:p=>w.push(p),commit:async()=>{if(fail)throw Error('끊김');w.forEach(p=>left.delete(p))}}}};
 const drop=new Function('CID','fdb','OLDS','GUEST','window','addEventListener','HcKeepUi','ME',cut('async function dropSharedNote(','async function saveSharedNote(')+';return dropSharedNote')('c1',fdb,null,false,{},()=>{},{make:()=>({before:async()=>keep,after(){}})},{uid:'a'});
 let keep=false;fail=false;A.equal(await drop('n1',['a','b','c']),false);A.equal(left.size,5,'휴지통에 못 담으면 지우지 않는다');keep=true;fail=true;
 await A.rejects(drop('n1',['a','b','c']));A.equal(left.size,5,'끊기면 글, 사진, 댓글이 모두 남는다');fail=false;await drop('n1',['a','b','c']);A.equal(left.size,0);
 A.ok(html.includes('store.dropSharedNote(id,shots)'));A.ok(cut('async function detach(','await fdb.runTransaction').includes("w.delete(fdb.doc(b+'/pics/'+x))"));
});
test('아래 메뉴는 5탭(데이트·피드·캘린더·부동산·마이)이고, 기록은 피드에서 바로 연다',()=>{
 const nav=cut('<nav class="bnav','</nav>');
 A.equal((nav.match(/class="tab"/g)||[]).length,5,'아래 메뉴는 5탭');
 A.ok(nav.includes('id="tb-apt"')&&nav.includes('id="tb-feed" aria-selected="false" data-rhntab="mine"')&&nav.includes('id="tb-cal"')&&nav.includes('id="tb-home"')&&nav.includes('id="tb-us"'));
 A.ok(!nav.includes('data-hub="talk"')&&!nav.includes('data-hub="fav"'),'옛 기록 탭 단추는 없다');
 A.ok(html.includes('data-rhopenrec')&&html.includes('data-rhntab="mine"'),'지도 위 ★ 내 기록 1탭 · 내 기록으로 돌아오기');
 A.ok(html.includes("${estSeg('fav')}"),'집 찜은 부동산의 매매, 전세, 월세, 청약 옆에 있다');
 A.ok(html.includes("[['story','스토리'],['folder','폴더'],['dates','기념일'],['fav','찜']]"));
 A.ok(html.includes("function tkView(){return RHSEG==='folder'?rhFolderView():RHSEG==='dates'?rhDatesView():rhStoryView()}"));
});
test('하트는 지금 연결된 두 사람의 것만 세고, 자기 기록에 누른 것은 세지 않는다',()=>{
 const f=new Function('me','window',cut('const usLikes=','const usHeart=')+';return usLikes')('a',{hcPairMember:u=>u==='b'});
 A.deepEqual(f({uid:'a',like:{b:5,a:3,old:9}}),[['b',5]]);A.deepEqual(f({uid:'b',like:{a:0}}),[]);A.deepEqual(f({uid:'b',like:{a:7}}),[['a',7]]);A.deepEqual(f({uid:'b'}),[]);
 A.ok(cut('async function detach(','await fdb.runTransaction').includes("['like.'+u]:FV().delete()"),'탈퇴하면 하트도 거둔다');
});
