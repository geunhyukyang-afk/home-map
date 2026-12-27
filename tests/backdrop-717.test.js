const test=require('node:test'),A=require('node:assert/strict'),fs=require('node:fs');
const html=fs.readFileSync(__dirname+'/../app/index.html','utf8');
test('창 뒤의 어둠은 한 가지 색이고, 지도를 보며 고르는 창은 어둡게 하지 않는다',()=>{
 A.match(html,/dialog:is\(#rpDlg,\[class\],\[id\]\):not\(\.dAreaDlg,\.rhFd\)::backdrop\{background-color/);
});
