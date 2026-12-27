// 703: 다른 화면을 열면 맨 위부터 보인다. 부동산 첫 화면의 더 보기는 위와 겹치지 않는다.
const test=require('node:test'),A=require('node:assert'),fs=require('node:fs');
const html=fs.readFileSync(__dirname+'/../app/index.html','utf8');
test('맨 위로 가라고 한 누름은 되돌리지 않는다',()=>{
  const src=html.slice(html.indexOf('let touchEpoch=0,topEpoch=-1;'),html.indexOf("for(const name of ['pointerdown'"));
  const calls=[],w={scrollTo:(...a)=>calls.push(a)};
  const get=new Function('window',src+';return ()=>[touchEpoch,topEpoch]')(w);
  w.scrollTo(0,300);A.equal(get()[1],-1);w.scrollTo(0,0);A.equal(get()[1],get()[0]);w.scrollTo({top:0});A.equal(calls.length,3);
  A.ok(html.includes('epoch===touchEpoch&&topEpoch!==epoch&&!t.isConnected'));
});
test('더 보기에는 찜 목록과 추천 수가 되풀이되지 않는다',()=>{
  A.ok(html.includes("${firstRun()||top?'':S(slim?homeFavs()"));A.ok(html.includes("(top?'':allRow("));
  for(const t of ['예산 내 집 모두 보기','둘 다 찜한 집 비교','추천 순위 정하기','원하는 집을 글로 찾기','자료 안내'])A.ok(html.includes("'"+t+"'"),t);
});
