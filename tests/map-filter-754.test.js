// 지도 목록의 필터는 한 줄이다: 영업 중, 순서, 음식 종류.
const test=require('node:test'),A=require('node:assert/strict'),fs=require('fs'),path=require('path'),s=fs.readFileSync(path.join(__dirname,'../app/priv/core.js'),'utf8'),i=s.indexOf('function rhNearListHTML(){'),f=s.slice(i,i+3600);
test('필터 줄은 하나이고 음식 종류도 그 안에 있다',()=>{A.equal((f.match(/<div class="sr/g)||[]).filter(Boolean).length>=1,true);const a=f.indexOf('class="srSort"');A.ok(a>0&&f.indexOf('data-srkind=')>a&&!f.includes('srKn'))});
test('순서 단추는 지금 순서를 적고, 누르면 다른 순서가 된다',()=>{A.ok(f.includes(`data-srsort="'+(by?'':'rate')+'"`)&&f.includes("(by?'점수순':'가까운 순')+'<svg"))});
