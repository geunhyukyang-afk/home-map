// 앱 이름: 보이는 곳은 모두 한 이름, 저장 열쇠와 주소는 그대로.
const test=require('node:test'),A=require('node:assert/strict'),fs=require('fs'),path=require('path'),R=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const NAME=JSON.parse(R('app/manifest.json')).name,FILES=[...R('tools/name.py').match(/FILES = \[([\s\S]*?)\]/)[1].matchAll(/'([^']+)'/g)].map(m=>m[1]);
test('옛 이름은 약관과 앱 정보의 "옛 이름" 안내에만 남는다',()=>{for(const f of FILES)for(const old of ['우리터','두근집','살랑','피크니'])if(old!==NAME)A.equal(R(f).replaceAll('옛 이름 '+old,'').includes(old),false,f+' '+old)});
test('앱 주소와 저장 열쇠, 내려받은 파일을 알아보는 이름은 그대로다',()=>{const h=require('./_full.js')();A.equal(JSON.parse(R('app/manifest.json')).scope,'./');A.match(h,/\['?이집볼까','커플부동산'\]\.includes/);A.match(h,/app:'이집볼까'/);A.match(h,/hc-ins/)});
