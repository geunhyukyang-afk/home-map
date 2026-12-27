const test=require('node:test'),A=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const html=fs.readFileSync(__dirname+'/../app/index.html','utf8');
test('찜이 네 곳을 넘어도 세 곳까지 바로 비교한다',()=>{
 const at=html.indexOf('const favPicked='),src=html.slice(at,html.indexOf('// 관심 단지 줄: 가격'));
 const c={VSL:[],APT:[],n:4};vm.createContext(c);vm.runInContext('const pickedIds=()=>Array(n);'+src.replace(/const /g,'var '),c);
 A.match(c.favCompare(),/data-path="compare">3곳 비교하기/);c.n=2;A.match(c.favCompare(),/2곳 비교하기/);c.n=1;A.equal(c.favCompare(),'');
});
test('상대만 찜한 집도 같은 자리의 하트로 찜한다',()=>{A.match(html,/class="favHeart off" data-heart=/);A.ok(!html.includes('♡ 찜하기</button></span>`'))});
