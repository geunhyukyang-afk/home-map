// 2027-01-01: 롤오버 가드(월이 바뀌어 빠진 달 보정) · 1위 카드 제목 외톨이 줄바꿈 · 남양주 목록 빈 화면 배너.
const test=require('node:test'),A=require('node:assert/strict'),fs=require('fs'),path=require('path');
const at=f=>path.join(__dirname,'../app',f),S=fs.readFileSync(at('priv/core.js'),'utf8'),CSS=fs.readFileSync(at('big.css'),'utf8');
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
test('1위 카드 제목: 글자 자리를 조금 넓히고 마지막 두 글자는 붙여 한 글자만 다음 줄에 남지 않게',()=>{
 const row=CSS.match(/^#dRank \.fkR1\.top>button:first-child\{[^\n]*$/m);A.ok(row);
 A.match(row[0],/gap:0 10px!important/);A.match(row[0],/padding-right:36px!important/);
 A.ok(S.includes('const fkTitle=n=>{')&&S.includes("+'<span class=\"nb\">'+esc(t.slice(-2))+'</span>'"));
 A.ok(S.includes('fkTitle(o.name)')&&!S.includes("+esc(o.name)+'</b><small>'"));
 const line=S.split('\n').find(x=>x.startsWith('const fkTitle='));
 const fkTitle=new Function('esc',line.replace('const fkTitle=','return ').replace(/;$/,''))(esc);
 A.equal(fkTitle('하박사해물칼국수'),'하박사해물칼<span class="nb">국수</span>');
 A.equal(fkTitle('벼락소유원지'),'벼락소유<span class="nb">원지</span>');
 A.equal(fkTitle('국수'),'국수');
 A.equal(fkTitle('a<b&c>d'),'a&lt;b&amp;c<span class="nb">&gt;d</span>');
});
test('집이 목록에 있는데 시트가 지도를 다 가려 핀을 놓을 자리가 없을 때는 "이 화면에는 집이 없어요"를 띄우지 않는다',()=>{
 A.ok(S.includes("if(!L.length&&data.list.length&&!(tripSel&&tripOn())&&h-top>90){"),'세로 남은 자리가 있을 때만 가장 가까운 집 단추');
 A.ok(S.includes('const put=(x,y,text,label,cls,act)=>')&&S.includes("'이 화면에는 집이 없어요 · 가까운 집 보기'"));
});
test('롤오버 가드: 빠진 달·빌라 달을 빼고 지난 게시와 견주며 기준은 그대로다',()=>{
 const G=fs.readFileSync(path.join(__dirname,'../auto/guard.py'),'utf8'),B=fs.readFileSync(path.join(__dirname,'../auto/build.py'),'utf8');
 A.ok(G.includes('def dropped_files(')&&G.includes('def rolled_out(')&&G.includes('def check('));
 A.ok(G.includes('.95*base')&&G.includes('.8*n'),'안전 기준(95%·시군구 80%)은 그대로');
 A.ok(B.includes('dropped_files(datetime.now(KST),C,window)')&&B.includes('rolled_out(dropped,G,OLD,start,now_ids)')&&B.includes('check(seen,newcounts,OLD,lost)'));
});
