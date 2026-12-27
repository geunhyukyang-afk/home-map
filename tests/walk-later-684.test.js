const test=require('node:test'),A=require('node:assert'),fs=require('node:fs');
const html=fs.readFileSync(__dirname+'/../app/index.html','utf8');
const src=html.match(/const stnSoon=\(\)=>setTimeout\(([^\n]+?),2500\);/)[1];
const run=(tab,AVW,UHOU,MAPNEAR)=>{let n=0;new Function('tab','AVW','UHOU','MAPNEAR','stnLoad','('+src+')()')(tab,AVW,UHOU,MAPNEAR,()=>n++);return n};
test('데이트, 피드, 맛집 지도에서는 걷는 시간 자료를 미리 받지 않는다',()=>{A.equal(run('apt','list',0,0),0);A.equal(run('apt','talk',0,0),0);A.equal(run('apt','map',0,1),0)});
test('부동산과 다른 화면에서는 받는다',()=>{A.equal(run('apt','list',1,0),1);A.equal(run('apt','map',0,0),1);A.equal(run('us','list',0,0),1)});
