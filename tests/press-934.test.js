const test=require('node:test'),A=require('node:assert/strict'),fs=require('fs'),path=require('path');
const at=f=>fs.readFileSync(path.join(__dirname,'../app',f),'utf8'),s=at('priv/core.js'),css=at('style.css');
test('누르는 동안 모든 단추와 링크가 바로 옅어진다',()=>{A.match(css,/html\[data-design\] body :is\(button,a\[href\]\):active:not\([^{]*\{opacity:\.6!important;scale:\.97;transition-duration:\.05s!important\}/);A.match(css,/:is\(summary,\[role="button"\]\):active:not\(/)});
test('코스가 오기 전에도 그 자리를 비워 두어 아래 목록이 밀리지 않는다',()=>{
 const l=s.split('\n').find(l=>l.startsWith('const dTodayHTML='));
 const run=(view,st)=>new Function('dView','DPK','dCard','DCF','esc','dHere','DCWT',l+';return dTodayHTML()')(()=>view,{status:st},()=>'카드',false,x=>x,()=>({name:''}),'');
 A.equal(run('near','loading'),'');A.equal(run('date','loading'),'카드');A.equal(run('date','ok'),'카드');
 A.match(s,/\(wait\?DCWT:''\)/);A.match(css,/\.dcWt\{[^}]*min-height:540px/)});
test('내 위치에서 가는 시간은 뭉뚱그린 자리로만 묻는다',()=>{
 const f=new Function(s.match(/const roughLL=[^\n]*/)[0]+';return roughLL')();
 A.deepEqual(f([37.511234,127.098765]),[37.511,127.099]);
 A.ok(s.includes("RHNEAR.src==='geo'?roughLL(RHNEAR.ll):RHNEAR.ll"));A.ok(s.includes("add('내 위치',roughLL(GEOL.ll))"));A.ok(s.includes('x.ll=roughLL(v)'));
 A.equal((s.match(/Trip\.get\([^)]*GEOL/g)||[]).length,0)});
