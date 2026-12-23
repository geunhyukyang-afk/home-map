// 돈 계산에 쓰는 거래에서 직거래를 빼는 규칙
const test=require('node:test'),assert=require('node:assert'),fs=require('node:fs'),path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'../app/index.html'),'utf8');
const from=html.indexOf('const basisOf='),to=html.indexOf('const priceSource=',from);
const {basisOf,basisName}=new Function('HALFAGO','floorMin','floorsName',html.slice(from,to)+';return {basisOf,basisName}')('26.06.24',()=>0,r=>r.min===2?'3층 이상':'모든 층');
const A=(d,f,p)=>[d,f,p],D=(d,f,p)=>[d,f,p,1];
test('나중에 한 직거래가 있어도 중개 거래 값을 쓴다',()=>{
 const r=basisOf([A('26.10.01',8,65000),D('26.12.01',9,48000)]);
 assert.equal(r.hi,65000);assert.equal(r.skip,true);assert.equal(basisName(r),'중개 거래');
});
test('같은 날 직거래와 중개 거래가 있으면 중개 거래만 쓴다',()=>{
 const r=basisOf([A('26.12.01',8,65000),D('26.12.01',9,70000)]);
 assert.equal(r.hi,65000);assert.equal(r.multi,false);assert.equal(basisName(r),'');
});
test('여섯 달 안에 중개 거래가 없으면 직거래를 쓰고 밝힌다',()=>{
 const r=basisOf([A('26.01.05',8,65000),D('26.12.01',9,48000)]);
 assert.equal(r.hi,48000);assert.equal(r.direct,true);assert.equal(basisName(r),'직거래');
});
test('고른 층의 중개 거래를 먼저 쓴다',()=>{
 const r=basisOf([A('26.09.01',8,65000),A('26.11.01',1,50000),D('26.12.01',9,48000)],2);
 assert.equal(r.hi,65000);assert.equal(basisName(r),'3층 이상 중개 거래');
});
test('직거래가 없으면 전과 같다',()=>{
 const r=basisOf([A('26.10.01',8,65000),A('26.12.01',9,66000)]);
 assert.equal(r.hi,66000);assert.equal(r.skip,undefined);assert.equal(r.direct,undefined);
});
