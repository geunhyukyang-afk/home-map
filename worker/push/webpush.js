// 웹 알림을 잠가서 보낸다. 규격: RFC 8291(글 잠그기), RFC 8292(보내는 사람 표시). 새 도구 없이 브라우저와 서버에 있는 암호 기능만 쓴다.
const S=crypto.subtle,T=new TextEncoder(),EC={name:'ECDH',namedCurve:'P-256'}
export const b64=b=>btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')
export const un=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0))
const join=(...L)=>{const o=new Uint8Array(L.reduce((a,b)=>a+b.length,0));let i=0;for(const b of L){o.set(b,i);i+=b.length}return o}
const hkdf=async(salt,key,info,n)=>new Uint8Array(await S.deriveBits({name:'HKDF',hash:'SHA-256',salt,info},await S.importKey('raw',key,'HKDF',false,['deriveBits']),n*8))
export const publicKey=k=>{const j=JSON.parse(k);return b64(join(Uint8Array.of(4),un(j.x),un(j.y)))}
// 알려진 알림 서버로만 보낸다. 아무 주소나 부르게 두지 않는다.
const HOSTS=/^(fcm\.googleapis\.com|web\.push\.apple\.com|[a-z0-9-]+\.push\.apple\.com|[a-z0-9.-]+\.push\.services\.mozilla\.com|[a-z0-9.-]+\.notify\.windows\.com)$/
export function okSub(s){
  try{const u=new URL(s.endpoint);return u.protocol==='https:'&&!u.port&&!u.username&&HOSTS.test(u.hostname)&&s.endpoint.length<1500&&un(s.keys.p256dh).length===65&&un(s.keys.auth).length===16}catch{return false}
}
export async function lock(text,keys,pair,salt=crypto.getRandomValues(new Uint8Array(16))){
  pair??=await S.generateKey(EC,true,['deriveBits'])
  const to=un(keys.p256dh),from=new Uint8Array(await S.exportKey('raw',pair.publicKey)),secret=new Uint8Array(await S.deriveBits({name:'ECDH',public:await S.importKey('raw',to,EC,false,[])},pair.privateKey,256))
  const ikm=await hkdf(un(keys.auth),secret,join(T.encode('WebPush: info\0'),to,from),32),cek=await hkdf(salt,ikm,T.encode('Content-Encoding: aes128gcm\0'),16),iv=await hkdf(salt,ikm,T.encode('Content-Encoding: nonce\0'),12)
  const body=new Uint8Array(await S.encrypt({name:'AES-GCM',iv},await S.importKey('raw',cek,'AES-GCM',false,['encrypt']),join(T.encode(text),Uint8Array.of(2))))
  return join(salt,Uint8Array.of(0,0,16,0,65),from,body)
}
export async function signed(endpoint,k,site,now=Date.now()){
  const j=JSON.parse(k),key=await S.importKey('jwk',{kty:'EC',crv:'P-256',x:j.x,y:j.y,d:j.d},{name:'ECDSA',namedCurve:'P-256'},false,['sign']),p=o=>b64(T.encode(JSON.stringify(o)))
  const head=p({typ:'JWT',alg:'ES256'})+'.'+p({aud:new URL(endpoint).origin,exp:Math.floor(now/1000)+43200,sub:site})
  return 'vapid t='+head+'.'+b64(await S.sign({name:'ECDSA',hash:'SHA-256'},key,T.encode(head)))+', k='+publicKey(k)
}
export async function send(sub,note,env){
  const r=await fetch(sub.endpoint,{method:'POST',headers:{authorization:await signed(sub.endpoint,env.VAPID_KEY,env.ORIGIN+'/home-map/app/'),'content-encoding':'aes128gcm','content-type':'application/octet-stream',ttl:'600',urgency:'high'},body:await lock(JSON.stringify(note),sub.keys)})
  return r.status
}
