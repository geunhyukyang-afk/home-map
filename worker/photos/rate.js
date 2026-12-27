// 블로그 글의 반응을 세어 참고 점수를 낸다. 물을 때마다 새로 세고 글도 점수도 저장하지 않는다. 바깥 AI에 보내지 않고 정해 둔 낱말만 센다.
const plain=s=>String(s||'').replace(/<[^>]*>|&\w+;|&#\d+;/g,' ').toLowerCase().replace(/[^0-9a-z가-힣]/g,'')
const GOOD=/맛있|존맛|꿀맛|강추|재방문의사있|또가고|또갈|또방문|또올|최고|만족|친절|분위기좋|분위기가좋|분위기도좋|예쁘|예뻤|예뻐|좋았|좋아요|좋은곳|훌륭|푸짐|신선|깔끔|부드럽|부드러|촉촉|바삭|감동|인생맛/
const BAD=/별로|실망|아쉬웠|아쉬운점|아쉽|불친절|비추|맛없|노맛|최악|다시는|안갈|안가고|재방문의사없|재방문은안|재방문안|불쾌|그저그|기대이하|비싸기만|위생이/
const AD=/협찬|제공받|체험단|원고료|소정의|지원받|무상제공|서포터즈|초대받/
// 어떤 말이 몇 개의 글에 나왔는지. 글은 보내지 않고 수만 보낸다. 글 하나는 말마다 한 번만 센다.
const SAY={taste:/(?<!안)맛있|존맛|꿀맛|인생맛/,kind:/(?<!불)친절/,mood:/분위기좋|분위기가좋|분위기도좋|예쁘|예뻤|예뻐/,again:/재방문의사있|또가고|또갈|또방문|또올/,much:/푸짐/,clean:/깔끔/,fresh:/신선/}
export const NEED=10,SAID=5
// docs: 카카오가 준 글. name: 가게 이름, areas: 동네 이름들. 제목에 가게 이름이 있고 어디든 동네 이름이 있는 글만 그 가게 글로 본다.
export function score(docs,name,areas){
  const n=plain(name),A=(areas||[]).map(plain).filter(a=>a.length>1);let all=0,ad=0,good=0,bad=0;const seen=new Set(),say={}
  if(n.length<2||!A.length)return {n:0,ad:0,good:0,bad:0,rate:null,say:{}}
  for(const d of docs||[]){
    const title=plain(d.title),t=title+' '+plain(d.contents)
    if(!title.includes(n)||!A.some(a=>t.replace(n,' ').includes(a))||seen.has(d.url))continue
    seen.add(d.url);all++
    if(AD.test(t)){ad++;continue}
    const g=GOOD.test(t),b=BAD.test(t);good+=g?b?.5:1:0;bad+=b?g?.5:1:0
    for(const k in SAY)if(SAY[k].test(t))say[k]=(say[k]||0)+1
    if(b)say.sorry=(say.sorry||0)+1
  }
  // 글이 적으면 점수를 내지 않는다. 적은 글로 5.0이 나오지 않게 가운데 값 네 개를 섞는다.
  const said=good+bad,rate=all-ad>=NEED&&said>=SAID?Math.round((1+4*(good+2)/(said+4))*10)/10:null
  return {n:all,ad,good,bad,rate,say}
}
