// 새 로고: 서면 집, 뒤집으면 하트. 한 판 앞의 그림은 되돌릴 수 있게 남겨 둔다.
const test=require('node:test'),A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),R=f=>path.join(__dirname,'..',f);
const html=fs.readFileSync(R('app/index.html'),'utf8');
test('앱 그림과 바로가기 그림이 모두 있고 앞 판도 남아 있다',()=>{
  const m=JSON.parse(fs.readFileSync(R('app/manifest.webmanifest'),'utf8'));A.equal(m.start_url,'./');A.equal(m.scope,'./');
  for(const i of m.icons){A.match(i.src,/v67/);A.ok(fs.existsSync(R('app/'+i.src)),i.src);A.ok(fs.existsSync(R('app/'+i.src.replace('v67','v66'))))}
  A.equal(html.includes('brand-v66'),false);A.ok(fs.existsSync(R('app/icons/share-v67-1200x630.png')));
  const og=html.match(/og:image" content="[^"]*\/icons\/([^"]+)"/)[1];A.ok(fs.existsSync(R('app/icons/'+og)),og);
});
test('로고는 직접 올린 사진이어도 돌리지 않고, 어느 화면에서나 하트핀 하나다',()=>A.ok(html.includes("classList.toggle('turn',false)")));
