const test=require('node:test'),A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const R=p=>fs.readFileSync(path.join(__dirname,'..','app',p),'utf8'),core=R('priv/core.js'),fd=R('priv/finder.js');
test('자료를 받는 사이에 추천 집을 눌러도 다 받은 뒤 그 집이 열린다',()=>{
  A.match(core,/const detail=a=>`data-fdeal="\$\{esc\(a\.id\)\}" data-fsize="\$\{a\.ar\}"\$\{NAT\?` data-ff="\$\{homeFile\(a\)\}"`/);
  const i=fd.indexOf('const ticket={},atHome='),s=fd.slice(i,fd.indexOf('if(!b.isConnected)return;',i));
  A.ok(s.includes("redrawn=!b.isConnected&&atHome"));A.ok(s.includes('if(redrawn&&byId(id)){openDeal(id,ar);return}'));
  A.ok(s.indexOf('if(ticket!==pendingDeal)return;')<s.indexOf('redrawn='),'그사이 다른 것을 눌렀으면 열지 않는다');
});
