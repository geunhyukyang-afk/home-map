const test=require('node:test'),A=require('node:assert/strict'),fs=require('node:fs');
const html=fs.readFileSync(__dirname+'/../app/index.html','utf8');
test('작은 그림의 건수에는 언제부터인지 적는다',()=>{A.match(html,/\$\{day\}부터 \$\{L\.length\.toLocaleString\(\)\}건/)});
test('마이의 줄 화살표는 오른쪽, 펼친 줄만 아래',()=>{
 A.match(html,/\.miRows button,\.miFold>summary\)>b\[aria-hidden\][^}]*border-width:1\.5px 1\.5px 0 0;transform:rotate\(45deg\)!important/);
 A.match(html,/\.miFold\[open\]>summary>b\[aria-hidden\][^}]*rotate\(135deg\)/);
});
