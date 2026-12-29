// 블로그 글의 반응을 세어 참고 점수를 낸다. 물을 때마다 새로 세고 글도 점수도 저장하지 않는다. 바깥 AI에 보내지 않고 정해 둔 낱말만 센다.
const plain=s=>String(s||'').replace(/<[^>]*>|&\w+;|&#\d+;/g,' ').toLowerCase().replace(/[^0-9a-z가-힣]/g,'')
const GOOD=/맛있|존맛|꿀맛|강추|재방문의사있|또가고|또갈|또방문|또올|최고|만족|친절|분위기좋|분위기가좋|분위기도좋|예쁘|예뻤|예뻐|좋았|좋아요|좋은곳|훌륭|푸짐|신선|깔끔|부드럽|부드러|촉촉|바삭|감동|인생맛/
const BAD=/별로|실망|아쉬웠|아쉬운점|아쉽|불친절|비추|맛없|노맛|최악|다시는|안갈|안가고|재방문의사없|재방문은안|재방문안|불쾌|그저그|기대이하|비싸기만|위생이/
const AD=/협찬|제공받|체험단|원고료|소정의|지원받|무상제공|서포터즈|초대받/
// 어떤 말이 몇 개의 글에 나왔는지. 글은 보내지 않고 수만 보낸다. 글 하나는 말마다 한 번만 센다.
const SAY={taste:/(?<!안)맛있|존맛|꿀맛|인생맛/,kind:/(?<!불)친절/,mood:/분위기좋|분위기가좋|분위기도좋|예쁘|예뻤|예뻐/,again:/재방문의사있|또가고|또갈|또방문|또올/,much:/푸짐/,clean:/깔끔/,fresh:/신선/}
// 앉아서 먹은 글인지, 가져가거나 배달로 받은 글인지. only는 포장이나 배달만 된다고 적은 글이다.
const SIT=/웨이팅|테이블|좌석|매장안|매장내부|매장식사|매장에서먹|내부는|내부가|내부도|자리에앉|자리잡|창가|룸이|홀이|홀도|홀에|앉아서|자리가|자리도|매장이용|먹고가|먹고왔/
const GO=/주문 ?제작|레터링|픽업 ?(하|해|했|시간|예약|만|날|가능|주문)|배달주문|배달시켜|배달로|배달음식|배달맛집|배달이왔|배달왔|배민|배달의민족|쿠팡이츠|요기요|포장주문|포장후기|포장했|포장하|포장할|포장완료|포장만|포장각|포장해왔|포장해서|포장해와|포장으로|테이크아웃해/
const ONLY=/(배달|포장|테이크아웃)(만가능|만되|만하는|만해|전문)|매장식사(는)?(불가|안|없)|홀(은|이)?없|먹고갈(수|자리)(는|가)?없|좌석(이|은)?없|테이블(이|은)?없/
export const NEED=10,SAID=5
// docs: 카카오가 준 글. name: 가게 이름, areas: 동네 이름들. 제목에 가게 이름이 있고 어디든 동네 이름이 있는 글만 그 가게 글로 본다.
export function score(docs,name,areas){
  const n=plain(name),A=(areas||[]).map(plain).filter(a=>a.length>1);let all=0,ad=0,good=0,bad=0,sit=0,go=0,only=0,last='';const seen=new Set(),say={}
  if(n.length<2||!A.length)return {n:0,ad:0,good:0,bad:0,rate:null,say:{}}
  for(const d of docs||[]){
    const title=plain(d.title),t=title+' '+plain(d.contents)
    if(!title.includes(n)||!A.some(a=>t.replace(n,' ').includes(a))||seen.has(d.url))continue
    seen.add(d.url);all++
    // 광고 글도 매장에서 먹었는지는 알려 준다. 가장 새 글의 달로 요즘도 하는 가게인지 본다.
    if(ONLY.test(t))only++;else{if(SIT.test(t))sit++;if(GO.test(t))go++}
    const at=/^20\d\d-\d\d/.exec(d.datetime||'');if(at&&at[0]>last)last=at[0]
    if(AD.test(t)){ad++;continue}
    const g=GOOD.test(t),b=BAD.test(t);good+=g?b?.5:1:0;bad+=b?g?.5:1:0
    for(const k in SAY)if(SAY[k].test(t))say[k]=(say[k]||0)+1
    if(b)say.sorry=(say.sorry||0)+1
  }
  // 글이 적으면 점수를 내지 않는다. 적은 글로 5.0이 나오지 않게 가운데 값 네 개를 섞는다.
  const said=good+bad,rate=all-ad>=NEED&&said>=SAID?Math.round((1+4*(good+2)/(said+4))*10)/10:null
  return {n:all,ad,good,bad,rate,say,sit,go,only,last}
}
