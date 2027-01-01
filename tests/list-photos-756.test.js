// 목록의 블로그 사진: 카카오에 묻고 허락받은 조건(사진마다 블로그 이름과 원문 링크)을 지키고, 글의 문장은 화면에 옮기지 않는다.
const test=require('node:test'),A=require('node:assert/strict');
const html=require('./_full.js')(),P=require('../app/shop-photos.js');
const cut=(a,b)=>{const i=html.indexOf(a),j=html.indexOf(b,i);A.ok(i>0&&j>i,a);return html.slice(i,j)};
const esc=s=>String(s);
const draw=(ev,hp)=>{const el={dataset:{ev:JSON.stringify(['가게','','',37,127,300,hp])},innerHTML:'',gone:0,remove(){this.gone=1}};
  new Function('esc','RH','ShopPhotos','el','ev',cut('function evDraw(','function evLoad(')+';evDraw(el,ev)')(esc,{fmtDist:d=>d+'m'},P,el,ev);return el};
const pic=i=>({img:'https://t1.kakaocdn.net/'+i,url:'https://b.example/'+i,by:'블로그'+i,title:'가게 다녀온 글'});
const line={t:'국물이 정말 맛있어요',title:'성수 가게 점심',url:'https://b.example/9',by:'하루'};
test('목록 사진마다 블로그 이름과 원문 링크가 붙는다',()=>{const h=draw({pics:[pic(1),pic(2),pic(3),pic(4)],lines:[line]},0).innerHTML;
  A.equal((h.match(/<img/g)||[]).length,3);for(const i of [1,2,3]){A.ok(h.includes('<a href="https://b.example/'+i+'"'));A.match(h,new RegExp('사진 출처: .*href="https://b.example/'+i+'"[^>]*>블로그'+i+'</a>'))}A.ok(!h.includes('rkEQt'))});
test('블로그 글의 문장은 옮기지 않고 제목과 이름만 보인다',()=>{const h=draw({pics:[],lines:[line]},0).innerHTML;A.ok(!h.includes(line.t));A.match(h,/성수 가게 점심/);A.match(h,/하루/);
  A.ok(!html.includes('esc(ln.t)')&&!html.includes('esc(v.t)'));A.equal(draw({pics:[],lines:[]},0).gone,1)});
test('고른 글에는 제목이 함께 온다',()=>{const L=P.lines([{title:'성수 <b>온량</b> 후기',text:'성수에서 먹었어요. 국물이 정말 맛있어요.',url:'https://b.example/1',by:'하루'}],{name:'온량',addr:'서울 성동구 성수동1가'},1);A.equal(L[0].title,'성수 온량 후기')});
test('한도를 넘긴 자리는 지우지 않고 뒤에 다시 채우며, 지도 목록은 어느 길로 그려도 사진을 찾는다',()=>{const f=cut('function evFill(','function rkRow(');A.match(f,/if\(!evAllow\(\)\)\{setTimeout\(/);A.ok(!f.includes('el.remove()'));
  A.match(cut('function rhNearListHTML(','function rhNearSheet('),/requestAnimationFrame\(\(\)=>\{const l=\$\('rhNearList'\);if\(l\)evFill\(l\)\}\)/)});
