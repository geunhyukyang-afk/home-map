// 처음 온 사람이 뜻을 몰라 멈추던 말을 쉬운 말로 바꾸고, 빈 기록을 누르면 까닭을 말한다.
const {test}=require('node:test'),A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),html=require('./_full.js')(),R=f=>fs.readFileSync(path.join(__dirname,'../app',f),'utf8');
test('뜻이 모호하던 말이 남아 있지 않다',()=>{for(const w of ["'중간 지점'",'시간 정보 없음 ↗',' · 중간 가격대 집'])A.ok(!html.includes(w),w);A.ok(html.includes("'예산 넣기':'예산 고치기'"));A.ok(R('taste.js').includes('우리 취향 맞춰 보기'))});
test('아무것도 안 적고 누르면 무엇을 넣어야 하는지 말한다',()=>A.ok(html.includes("toast('사진이나 글, 장소 중 하나를 넣어 주세요');form?.querySelector('textarea')")));
test('점수 옆 글자에는 등급이라고 붙는다',()=>A.match(R('big.css'),/\.srS\+\.gdB::after\{content:"등급"/));
