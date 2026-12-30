// 부동산 지도의 값에는 단지 이름이 붙고, 새 기록은 사진 자리부터 크게 보인다.
const {test}=require('node:test'),A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),html=require('./_full.js')(),css=fs.readFileSync(path.join(__dirname,'../app/big.css'),'utf8');
test('집값 핀은 단지 이름과 값 두 줄이고, 겹침을 셀 때 늘어난 높이까지 본다',()=>{A.ok(html.includes("<b class=\"rhNPinLab\"><small>'+esc(p.name)+'</small>"));A.ok(html.includes('const hh=40+(q.h||0)'));A.ok(html.includes("h:p.b.querySelector('.rhNPinLab>small')?14:0"));A.match(css,/\.only \.rhNPinLab small\{display:block!important/)});
test('새 기록의 사진 칸은 무엇을 하는 칸인지 적고 크게 보인다',()=>{A.ok(html.includes('<b>사진 올리기</b></label>'));A.match(css,/\.usTop\.none \.usPhotoBig[^{]*\{width:100%!important/)});
test('적어서 찾기는 찾기 칸처럼 보인다',()=>A.match(css,/\.findIn \.findWish\{display:flex!important[^}]*background:#F4F1EE/));
test('새 규칙은 모두 큰 화면 묶음 안에 있다',()=>{const b=css.replace(/\/\*[\s\S]*?\*\//g,'').replace(/url\("[^"]*"\)/g,'');let d=0,ends=0;for(const c of b){if(c==='{')d++;if(c==='}'&&!--d)ends++}A.equal(d,0);A.ok(b.trim().endsWith('}'));A.equal(b.slice(b.indexOf('@layer big')).trim().match(/^@layer big/)?.length,1)});
