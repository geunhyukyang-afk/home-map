// 자료가 늦거나 오지 않을 때: 멈추지 않고, 없다고 말하지 않고, 그 자리에서 다시 받는다.
const test=require('node:test'),A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'../app/index.html'),'utf8');
test('지역 목록이 오기 전에 지도를 눌러도 멈추지 않는다',()=>{
  const f=html.slice(html.indexOf('function areaMap('),html.indexOf('const spotName=sd?')+200);
  A.ok(f.includes("const spotName=sd?(sg?(NAT?.d[sd]?.sg?.[sg]?.[0]"));
});
test('받는 중에는 받는 중이라고, 못 받으면 다시 불러오기를 보인다',()=>{
  A.ok(html.includes('early=!NAT&&!stock.length')&&html.includes('||early&&natIndexFailed'));
  A.ok(html.includes('data-rankretry')&&html.includes('data-dretry')&&html.includes('data-mretry>다시 불러오기</button>'));
  A.ok(!html.includes('html[data-no-trades] #p-apt:before'),'데이트와 지도에는 실거래 알림을 띄우지 않는다');
});
