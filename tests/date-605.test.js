// 데이트 첫 화면: 고른 동네는 고른 데까지만 적고, 이름난 곳은 실제 시군구에 맞으며, 가게 결과는 저장하지 않는다.
const {test}=require('node:test'),A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'../app/index.html'),'utf8'),nat=JSON.parse(fs.readFileSync(path.join(__dirname,'../app/nat/index.json'),'utf8'));
const cut=(a,b)=>{const i=html.indexOf(a),j=html.indexOf(b,i);A.ok(i>=0&&j>i,a);return html.slice(i,j)};
const T=new Function('NAT','esc',cut('const DTOWNS=','function dCenter(){')+'return {DTOWNS,dTown,dSpotLabel}')(nat,String);
test('이름난 곳은 모두 실제 시군구에 있고 그 가까이에 있다',()=>{
  for(const [n,sd,sg,ll] of T.DTOWNS){const g=Object.values(nat.d[sd].sg).find(x=>x[0]===sg);A.ok(g,n);A.ok(Math.hypot(g[2]-ll[0],g[3]-ll[1])<.06,n)}
});
test('구를 고르면 구 이름만, 이름난 곳을 고르면 그 이름만 적는다',()=>{
  const sg=Object.entries(nat.d['서울'].sg).find(x=>x[1][0]==='마포구')[0];
  A.equal(T.dSpotLabel({sd:'서울',sg}),'마포구');A.equal(T.dSpotLabel({sd:'서울',sg,n:'연남동'}),'연남동');A.equal(T.dSpotLabel({sd:'서울',sg,n:'없는곳'}),'마포구');A.equal(T.dSpotLabel(null),'');
  A.equal(html.includes('dSpotGeocode'),false);
});
