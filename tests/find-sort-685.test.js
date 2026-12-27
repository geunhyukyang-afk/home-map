const test=require('node:test'),A=require('node:assert'),fs=require('node:fs');
const html=fs.readFileSync(__dirname+'/../app/index.html','utf8');
const L=n=>html.match(new RegExp('const '+n+'=[^\\n]+'))[0];
const mfOrder=new Function(L('mfOrder')+';return mfOrder')(),dsNear=new Function(L('dsNear')+';return dsNear')();
test('평점순은 셈이 끝난 뒤에만 바뀌고, 모르는 곳은 뒤로 간다',()=>{const n=[{id:'a'},{id:'b'},{id:'c'}];A.deepEqual(mfOrder({n,by:'rate'}).map(x=>x.id),['a','b','c']);A.deepEqual(mfOrder({n,by:'rate',ids:['c','a']}).map(x=>x.id),['c','a','b']);A.deepEqual(mfOrder({n,by:'',ids:['c']}).map(x=>x.id),['a','b','c'])});
test('2km 밖은 가까운 곳이 셋보다 적을 때만 넣는다',()=>{const f=(...d)=>d.map(dist=>({dist}));A.equal(dsNear(f(100,200,300,4600)).length,3);A.equal(dsNear(f(100,200,4600)).length,3);A.equal(dsNear(null).length,0)});
