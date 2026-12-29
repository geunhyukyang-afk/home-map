// 기능 합치기와 잇기: 머리의 메뉴와 전체 기능은 한 창이고, 전월세와 매매, 근처 맛집은 서로 이어진다.
const test=require('node:test'),A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,'../app',f),'utf8'),html=require('./_full.js')(),rent=read('rent-guide.js'),cut=(s,a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i);A.ok(i>=0&&j>i,a);return s.slice(i,j)};
test('메뉴 단추는 전체 기능을 열고, 계정 단추를 빠짐없이 옮겨 보인다',()=>{
  A.ok(html.includes("else if(b.id==='mnb')showAll()"));const f=cut(html,'function showAll(){','\n}');
  A.ok(f.includes("[...$('mnu').querySelectorAll('button')]")&&f.includes('data-mnu'));A.ok(html.includes('$(b.dataset.mnu)'));
  for(const id of ['near','calendar','calc','plan','tax','ben','deal','route','rent','guide','deed','lease','words','support'])A.ok(f.includes("'"+id+"'"),id);
});
test('전월세 단지에서 매매와 근처 맛집으로 간다',()=>{const o=cut(rent,'function openOne(h){','// 보내는 글과 주소.');for(const t of ['data-sale','dataset.fdeal=a.id','data-eat','dataset.deat='])A.ok(o.includes(t),t)});
test('집 찜은 부동산 줄에, 마이의 네 단추에는 메뉴와 겹치는 것이 없다',()=>{
  A.ok(html.includes(`data-hub="fav" aria-pressed="'+(on==='fav')+'">찜</button></div>'`)&&html.includes("estSeg('fav')"));
  const q=/const shortcuts=(\[.*?\]);/.exec(html)[1];A.ok(!q.includes("'fav'")&&!q.includes("'loves'")&&!q.includes("'all'"));A.ok(html.includes("['찜한 곳',plLoves().length,'data-ploves']")&&html.includes("['찜한 집',favCount(),'data-my=\"apt:fav\"']"),'찜은 위의 수에서 연다');
  A.ok(html.includes('data-gotab="apt">갈 곳 찾기'));A.ok(!html.includes('font-size:11.5px'),'글씨는 12보다 작지 않게');
});
