// 뒤돌아보기 정규식은 iOS 16.4보다 앞선 사파리에서 파일 전체를 멈춘다. 앱을 여는 데 꼭 필요한 파일에는 쓰지 않는다.
const test=require('node:test'),A=require('node:assert/strict'),fs=require('fs'),path=require('path'),dir=path.join(__dirname,'../app');
test('앱을 여는 파일에는 뒤돌아보기 정규식이 없다',()=>{
 for(const f of [...fs.readdirSync(dir).filter(f=>f.endsWith('.js')),'index.html','priv/core.js'])if(f!=='wish.js')A.ok(!/\(\?<[=!]/.test(fs.readFileSync(path.join(dir,f),'utf8')),f);
});
