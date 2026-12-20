import {createHash} from 'node:crypto'
export const kinds=['kakao','naver']
const digest=x=>createHash('sha256').update(x).digest('hex')
export function fail(reason){throw Object.assign(new Error(reason),{reason})}
export function service(db,auth){
  const ownerRef=uid=>db.collection('signinOwners').doc(digest(uid))
  const keyRef=hash=>db.collection('signinKeys').doc(hash)
  async function google(uid){
    const user=await auth.getUser(uid)
    if(user.disabled||!user.providerData.some(v=>v.providerId==='google.com'))fail('google_required')
  }
  async function owner(token,fresh){
    if(!token)fail('reauth')
    const v=await auth.verifyIdToken(token,true)
    if(fresh&&(v.firebase?.sign_in_provider!=='google.com'||!(v.auth_time>Math.floor(Date.now()/1000)-300)))fail('reauth')
    await google(v.uid)
    return v.uid
  }
  async function current(uid){
    const saved=(await ownerRef(uid).get()).data()||{}
    return Object.fromEntries(kinds.map(k=>[k,!!saved[k]]))
  }
  async function connect(uid,provider,id){
    if(!kinds.includes(provider)||!id)fail('provider')
    // Never take ownership of separate customer data created by a legacy worker.
    try{await auth.getUser(provider+':'+id);fail('conflict')}
    catch(e){if(e.code!=='auth/user-not-found')throw e}
    const hash=digest(provider+':'+id)
    return db.runTransaction(async tx=>{
      const a=ownerRef(uid),b=keyRef(hash)
      const saved=(await tx.get(a)).data()||{},linked=(await tx.get(b)).data()
      if(linked&&linked.uid!==uid||saved[provider]&&saved[provider]!==hash)fail('conflict')
      tx.set(b,{uid});tx.set(a,{[provider]:hash},{merge:true})
    })
  }
  async function login(provider,id){
    if(!kinds.includes(provider)||!id)fail('provider')
    const hash=digest(provider+':'+id)
    const uid=await db.runTransaction(async tx=>{
      const uid=(await tx.get(keyRef(hash))).data()?.uid
      if(!uid||(await tx.get(ownerRef(uid))).data()?.[provider]!==hash)fail('unlinked')
      return uid
    })
    await google(uid)
    return {token:await auth.createCustomToken(uid)}
  }
  async function remove(uid,provider){
    await db.runTransaction(async tx=>{
      const ref=ownerRef(uid),saved=(await tx.get(ref)).data()||{}
      const keys=kinds.filter(k=>(provider==='all'||k===provider)&&saved[k])
      for(const k of keys){
        const doc=keyRef(saved[k])
        if((await tx.get(doc)).data()?.uid!==uid)fail('conflict')
      }
      for(const k of keys){tx.delete(keyRef(saved[k]));delete saved[k]}
      if(Object.keys(saved).length)tx.set(ref,saved)
      else tx.delete(ref)
    })
  }
  return {owner,current,connect,login,remove}
}
