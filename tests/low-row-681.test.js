const test=require('node:test'),A=require('node:assert'),fs=require('node:fs');
const html=fs.readFileSync(__dirname+'/../app/index.html','utf8');
const rgDong=new Function(html.match(/const rgDong=[^\n]+/)[0]+';return rgDong')();
test('지역을 고른 목록에는 동 이름만 적는다',()=>{A.equal(rgDong({rg:'인천 연수구 송도동'}),'송도동');A.equal(rgDong({rg:'파주 목동동'}),'목동동');A.equal(rgDong({}),'');A.match(html,/false,true\)\)\.join\(''\)/)});
test('얼마나 낮은지를 따로 칠한다',()=>A.match(html,/class="nb lowBy"/));
