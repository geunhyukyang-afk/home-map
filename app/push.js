// 휴대전화 알림 시험. 누른 사람의 휴대전화로 한 번만 보낸다. 받을 주소는 서버에도 계정에도 저장하지 않는다.
// 보내는 쪽은 worker/push이고, 대표 관리자가 아니면 서버가 거절한다. 다른 회원에게 여는 것은 따로 정한다.
(()=>{
const HOST='https://gaboni-push.geunhyukyang.workers.dev';
const un=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
const WHY={
 none:['이 화면에서는 알림을 받을 수 없어요','가보니 앱이나 크롬에서 다시 눌러 주세요.'],
 no:['알림이 꺼져 있어요','휴대전화 설정 > 애플리케이션 > 가보니 > 알림을 켠 뒤 다시 눌러 주세요. 크롬으로 보고 있다면 크롬의 알림을 켜 주세요.'],
 skip:['알림을 허용하지 않았어요','다시 누르면 한 번 더 물어봐요.'],
 many:['잠시 뒤에 다시 눌러 주세요','1분에 다섯 번까지 보낼 수 있어요.'],
 fail:['알림을 보내지 못했어요','인터넷 연결을 확인하고 다시 눌러 주세요.']};
const bad=k=>Object.assign(Error(k),{k});
// 허락은 누른 그때 바로 물어야 창이 뜬다.
async function ask(){
 if(!('serviceWorker' in navigator)||!window.PushManager||!window.Notification)throw bad('none');
 const p=Notification.permission==='default'?await Notification.requestPermission():Notification.permission;
 if(p==='denied')throw bad('no');if(p!=='granted')throw bad('skip')
}
async function send(token){
 const r=await fetch(HOST+'/key',{cache:'no-store'});if(!r.ok)throw bad('fail');
 const key=un((await r.json()).key),reg=await navigator.serviceWorker.ready;let sub=await reg.pushManager.getSubscription();
 const was=sub?.options?.applicationServerKey;if(sub&&(!was||new Uint8Array(was).join()!==key.join())){await sub.unsubscribe();sub=null}
 sub||=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:key});
 const s=await fetch(HOST+'/test',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+await token()},body:JSON.stringify({sub:sub.toJSON()})});
 if(!s.ok)throw bad(s.status===429?'many':'fail');return (await s.json()).wait
}
window.PushTry={
 // show(제목, 설명, 끝났는지): 화면은 부르는 쪽이 그린다.
 async run(token,show){
  try{
   show('알림을 허용해 주세요','휴대전화가 물으면 허용을 눌러 주세요.');await ask();
   show('시험 알림을 보내는 중','');const n=await send(token);
   show(n+'초 뒤에 알림이 와요','지금 다른 앱으로 가거나 화면을 꺼 보세요.',true);
   navigator.serviceWorker.addEventListener('message',e=>{if(e.data?.push)show('알림이 도착했어요',new Date(e.data.push).toLocaleTimeString('ko-KR',{hour:'numeric',minute:'2-digit'})+'에 이 휴대전화로 왔어요.',true)},{once:true})
  }catch(e){const w=WHY[e.k]||WHY.fail;show(w[0],w[1],true)}
 },
 async off(){const s=await (await navigator.serviceWorker.ready).pushManager.getSubscription();return s?s.unsubscribe():true}
}
})();
