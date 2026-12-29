// 105.773 피드: 사진이 먼저, 단추는 그림으로, 글은 두 줄
const {test}=require('node:test'),A=require('node:assert/strict'),S=require('./_full.js')();
const at=(a,b)=>{const i=S.indexOf(a);A.ok(i>=0,a);return S.slice(i,S.indexOf(b,i))};
const post=at('function rhPostHTML(c){','document.addEventListener'),bar=at('function fpBar(c){','// 글 하나:');
test('사진, 단추 줄, 장소, 글의 차례다',()=>{const o=['fpPics(c)','fpBar(c)','class="fpAt"','class="fpT'].map(t=>post.indexOf(t));A.ok(o.every((v,i)=>v>0&&(!i||v>o[i-1])),o.join())});
test('그림만 있는 단추에는 읽어 주는 이름이 있다',()=>{for(const b of bar.match(/<button[^>]*/g))A.ok(b.includes('aria-label='),b)});
test('누가 보는지는 늘 표시한다',()=>{A.ok(bar.includes('둘만 보기')&&bar.includes('나만 보기')&&bar.includes('전체 공개'))});
test('두 번 두드리면 하트만 더하고, 이미 누른 하트를 끄지 않는다',()=>{const t=at("const b=e.target.closest?.('.fpPost [data-shot],.rhDetail [data-shot]')",'},true);');A.ok(t.includes("getAttribute('aria-pressed')!=='true')like.click()"))});
