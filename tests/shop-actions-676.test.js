// 가게 창의 할 일 다섯은 옆으로 밀지 않아도 보이고, 주소 복사는 주소 옆에 있다.
const test=require('node:test'),A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'../app/index.html'),'utf8'),i=html.indexOf('function plActs(x,ph){'),j=html.indexOf('function rhNearDetail(x){');
const run=new Function('window','esc',html.slice(i,j)+'return plActs')({ShopRate:{}},x=>String(x));
test('길찾기, 전화, 코스 담기, 기록하기, 보내기 차례',()=>{
  const h=run({id:'1',name:'가',lat:37,lng:127,addr:'서울'},'02');A.deepEqual([...h.matchAll(/<\/svg>([가-힣 ]+)</g)].map(m=>m[1]),['길찾기','전화','코스 담기','기록하기','보내기']);A.equal(h.includes('주소 복사'),false);
});
test('전화가 없으면 전화 단추도 없다',()=>A.equal(run({id:'1',name:'가',lat:37,lng:127},'').includes('전화'),false));
test('주소 옆에서 복사한다',()=>A.ok(fs.readFileSync(path.join(__dirname,'../app/shop-rate.js'),'utf8').includes('data-rhcopy="')));
