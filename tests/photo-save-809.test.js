const test=require('node:test'),A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const s=fs.readFileSync(path.join(__dirname,'..','app','priv','core.js'),'utf8'),of=fs.readFileSync(path.join(__dirname,'..','app','open-feed.js'),'utf8');
const cut=(a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i+1);A.ok(i>=0&&j>i,a);return s.slice(i,j)};
const clean=vm.runInNewContext('('+cut('function phClean(u){','function phFiles(').trim()+')',{Uint8Array});
const seg=(m,t)=>{const b=Buffer.from(t);return Buffer.concat([Buffer.from([255,m,(b.length+2)>>8,(b.length+2)&255]),b])};
test('내려받는 사진에서 촬영 정보 칸을 덜어 내고 그림은 그대로 둔다',()=>{
  const img=Buffer.concat([Buffer.from([255,218]),Buffer.from('그림자료'),Buffer.from([255,217])]),j=Buffer.concat([Buffer.from([255,216]),seg(224,'JFIF\0'),seg(225,'Exif\0\0GPS 위치'),seg(219,'표'),img]);
  const o=Buffer.from(clean(new Uint8Array(j)));A.ok(!o.includes('Exif')&&!o.includes('GPS'));A.ok(o.includes('JFIF')&&o.includes('표')&&o.subarray(-img.length).equals(img));
  const bad=new Uint8Array([255,216,255,225,255,255,1]);A.equal(clean(bad),bad);
});
test('내 사진과 이어진 상대 사진에만 단추가 있다',()=>{
  const own=vm.runInNewContext('(()=>{'+cut('const phOwn=','// 올릴 때 다시 그려')+';return phOwn})()',{me:'a',window:{hcPairMember:u=>u==='b'},comments:[{uid:'a',pics:['1']},{uid:'b',pics:['2']},{uid:'c',pics:['3']}],usPics:c=>c.pics});
  A.ok(own('1')&&own('2'));A.equal(own('3'),null);A.equal(own('4'),null);
  A.ok(s.includes("(L.every(phOwn)?'<div class=\"usBigS\">"));A.ok(!/data-ph(one|rec|all)/.test(of));
});
test('아이폰은 사진만 넘기고, 취소와 실패를 가른다. 받는 길이 없으면 길게 누르는 법을 보인다',async()=>{
  const mk=(ios,nav)=>vm.runInNewContext('('+cut('async function phPut(F){','function phHold(').trim()+')',{phIOS:()=>ios,navigator:nav,document:{createElement:()=>({click(){nav.n=(nav.n||0)+1},remove(){}}),body:{append(){}}},URL:{createObjectURL:()=>'x',revokeObjectURL(){}},setTimeout:(f,t)=>t<1000&&f()});
  let got;A.equal(await mk(true,{canShare:()=>true,share:async o=>{got=Object.keys(o).join()}})([1]),'ok');A.equal(got,'files');
  A.equal(await mk(true,{canShare:()=>true,share:async()=>{throw {name:'AbortError'}}})([1]),'cancel');A.equal(await mk(true,{canShare:()=>true,share:async()=>{throw {name:'NotAllowedError'}}})([1]),'fail');
  A.equal(await mk(true,{})([1]),'hold');const n={};A.equal(await mk(false,n)([{},{},{}]),'ok');A.equal(n.n,3);
});
test('원본이 아니라는 것을 고르는 창에 적는다',()=>{A.ok(s.includes('원본 크기는 아니에요'));A.ok(cut('function phPick(','const phOf=').includes('PHSAY'))});
