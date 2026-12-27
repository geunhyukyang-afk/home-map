// 682: 가게 이름은 사람이 누른 때만 기록에 남긴다
const test=require('node:test'),A=require('node:assert'),fs=require('node:fs');
const html=fs.readFileSync(__dirname+'/../app/index.html','utf8');
const L=n=>html.match(new RegExp('const '+n+'=[^\\n]+'))[0];
const mk=on=>new Function('store',L('usNameOf')+L('usNameAuto')+';return {usNameOf,usNameAuto}')({get:()=>on});
test('누르기 전에는 저절로 적지 않는다',()=>{const f=mk('');A.equal(f.usNameAuto({ps:'kakao',n:'가게'}),'');A.equal(f.usNameOf({place:{ps:'kakao',n:'가게'},alias:''}),'가게');A.equal(f.usNameOf({place:{ps:'kakao',n:'가게'},alias:'우리집'}),'')});
test('한 번 고른 사람은 다음부터 이름이 적힌 채로 열린다',()=>{const f=mk('1');A.equal(f.usNameAuto({ps:'kakao',n:'가'.repeat(40)}).length,30);A.equal(f.usNameAuto({ps:'ll',n:'찍은 곳'}),'')});
test('이름 칸은 한 곳에만 있고 지우면 저절로 적기도 꺼진다',()=>{A.equal(html.split('<input id="usAlias"').length-1,1);A.match(html,/if\(!t\.value&&store\.get\('hc-nameas',''\)\)store\.set\('hc-nameas',''\)/)});
