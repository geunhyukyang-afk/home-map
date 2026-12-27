// 105.654 순위, 싸게 팔린 집, 동네 리포트도 부동산에서 고른 지역을 이어 쓰고 빈 화면으로 끝나지 않는다.
const {test}=require('node:test'),A=require('node:assert'),fs=require('node:fs'),path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'../app/index.html'),'utf8');
const cut=(a,b)=>{const i=html.indexOf(a),j=html.indexOf(b,i);A.ok(i>=0&&j>i,a);return html.slice(i,j)};
const NAT={d:{경기:{sg:{41290:['과천시'],41210:['광명시']}},서울:{sg:{11110:['종로구']}}}};
const area=(est,reportSg,APT=[])=>new Function('NAT','estArea','reportSg','APT','hearts','NATWANT','inRg',cut('const reportSd=()=>','function reportPaint(')+';return reportArea()')(NAT,()=>est,reportSg,APT,()=>[],new Set(),()=>true);
test('지난번 동네가 지금 지역 안이면 그대로 쓴다',()=>{A.equal(area('경기','41290'),'41290');A.equal(area('','41290'),'41290');A.equal(area('전국','41290'),'41290')});
test('다른 시도를 고른 뒤에는 옛 동네를 보이지 않는다',()=>A.equal(area('서울','41290'),''));
const pick=(est,sg,all)=>new Function('NAT','reportSd','esc',cut('function areaPick(','\nfunction reportHTML(')+';return areaPick')(NAT,()=>est,x=>x)(sg,all);
test('동네를 고르기 전에는 눌러서 고를 이름을 늘어놓는다',()=>{A.match(pick('경기','',''),/data-report-tile="41290">과천시/);A.match(pick('','',''),/data-report-tile="서울">서울/);A.ok(!pick('경기','41290','').includes('reportTiles'))});
test('싸게 팔린 집은 시도를 알면 그 시도 전체부터 보인다',()=>{A.match(pick('경기','','전체'),/<option value="">전체/);A.ok(!pick('경기','','전체').includes('reportTiles'))});
