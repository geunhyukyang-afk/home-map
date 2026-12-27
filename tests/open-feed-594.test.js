// 둘러보기와 팔로우: 꺼져 있을 때는 흔적이 없고, 켰을 때는 둘 다 좋다고 한 사진과 글만 나간다.
const {test}=require('node:test'),A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const O=require('../app/open-feed.js'),read=f=>fs.readFileSync(path.join(__dirname,'../app',f),'utf8'),html=read('index.html');
const P=['picaaa1'];
test('둘이 쓰면 둘 다 좋다고 해야 공개된다',()=>{
  const c={id:'n1',uid:'a',pics:P},M=['a','b'];
  A.equal(O.state(c,'a',M),'none');
  A.equal(O.state({...c,ok:{a:true}},'a',M),'wait');A.equal(O.state({...c,ok:{a:true}},'b',M),'ask');
  A.equal(O.state({...c,ok:{b:true}},'a',M),'none');A.equal(O.state({...c,ok:{a:true,b:true}},'a',M),'open');
  A.equal(O.state({...c,ok:{a:true}},'a',['a']),'open');
});
test('사진이 없거나 연결이 끊긴 사람의 기록은 공개되지 않는다',()=>{
  A.equal(O.state({uid:'a',ok:{a:true}},'a',['a']),'none');A.equal(O.state({uid:'z',pics:P,ok:{z:true}},'a',['a','b']),'none');A.equal(O.state({uid:'a',pics:P,ok:{a:true}},'a',[]),'none');
});
test('집 이름, 자리, 별점, 이름은 나가지 않는다',()=>{
  const p=O.postOf({id:'n',item:'apt:1',hn:'어느 단지',pn:'옛 이름',pa:'주소',lat:1,lng:2,rt:5,alias:'우리 집',text:'글',pics:P},'a',10);
  A.deepEqual(Object.keys(p).sort(),['cat','on','pics','place','text','uid','uo']);A.equal(p.place,'');
  A.equal(O.postOf({item:'us',pn:'카카오 이름',pics:P},'a',10).place,'');A.equal(O.postOf({item:'us',alias:'우리 카페',pics:P},'a',10).place,'우리 카페');
});
test('막은 사람과 가린 글은 목록에 없고, 팔로우는 그 사람만 남긴다',()=>{
  const L=[{id:'1',uid:'a',on:3},{id:'2',uid:'b',on:2},{id:'3',uid:'a',on:0}];
  A.deepEqual(O.shown(L,new Set(['b']),new Set(),false).map(p=>p.id),['1']);A.deepEqual(O.shown(L,new Set(),new Set(['b']),true).map(p=>p.id),['2']);
  A.deepEqual(O.merge([L[1]],[L[0],L[1]]).map(p=>p.id),['1','2']);
});
test('별명은 두 글자에서 열두 글자',()=>{A.equal(O.nickOK(' 바다 '),'바다');A.equal(O.nickOK('가'),'');A.equal(O.nickOK('가'.repeat(13)),'')});
test('규칙을 게시하기 전에는 꺼 둔다',()=>{
  A.ok(html.includes('const OPENON=false;'),'켜려면 서버 규칙 게시와 개인정보 안내가 먼저다');
  A.ok(html.includes("if(!OPENON||!me||window.hcGuest?.()||!window.hcOpen)return null"));
  A.ok(html.includes('<script src="open-feed.js"></script>')&&read('sw.js').includes("'open-feed.js'"));
});
