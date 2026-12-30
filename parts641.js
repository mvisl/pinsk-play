// Digests of the public ciphertext from pinsk-play b6c5101. They allow
// resumable downloads before the whole AES-GCM envelope can be opened.
// Always authenticate both complete envelopes before parsing or executing.
const hashes=[
 '917e69bb6368a10c7a8365e6ffa82af94f5461c0c5420014ff36a2844ac674eb',
 'a885d0b7e80bd4745001d8083c08fd168110a6d56eac406f58bd573382154eef',
 'ff1c18fad706cdce97abdc683ceeaee190a9055adbe48329f47ade94867b36a2',
 '28f898e0643b89aa870b75fd89b2a96683e74dd0d7c3be90493c76def414181b',
 'a6643de05f892ee4553732389942188d5fa443e67f86138563637f743a1fa19d'
]
export const base={version:636,bytes:77706280,revision:'45a81d053c068f511e09a9e6'}
export const delta={version:641,bytes:14957,revision:'4bade0043a652ac934ac8157'}
export const parts=hashes.map((hash,i)=>{
 const release=i===4?delta:base
 const index=i===4?0:i
 const start=20000000*index
 return {hash,start,length:Math.min(20000000,release.bytes-start),
  version:release.version,key:release.revision+'-'+index,
  path:'./v'+release.version+'/part'+index+'.bin?v='+release.revision}
})

async function valid(bytes,hash){
 const digest=new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))
 return Array.from(digest,n=>n.toString(16).padStart(2,'0')).join('')===hash
}

export async function readPart(part,out,cache,request,progress){
 if(out.length!==part.length)throw Error('Invalid destination')
 let cached
 try{cached=await cache?.get(part.key)}catch{}
 if(cached instanceof ArrayBuffer&&cached.byteLength===out.length&&await valid(cached,part.hash)){
  out.set(new Uint8Array(cached))
  progress(out.length,true)
  return
 }
 cached=null
 const response=await request(part.version,part.path)
 if(!response.ok)throw Error('Download failed')
 const reader=response.body?.getReader()
 let written=0
 try{
  for(;;){
   const {done,value}=reader?await reader.read():{value:new Uint8Array(await response.arrayBuffer())}
   if(done)break
   if(written+value.length>out.length)throw Error('Oversize part')
   out.set(value,written)
   written+=value.length
   progress(value.length,false)
   if(!reader)break
  }
 }catch(e){
  await reader?.cancel().catch(()=>{})
  throw e
 }finally{reader?.releaseLock()}
 if(written!==out.length||!await valid(out,part.hash))throw Error('Invalid part')
 // Copy exactly this span. Storing out.buffer would duplicate the entire base.
 try{await cache?.put(part.key,out.slice().buffer)}catch{}
}

export async function download641(cache,request,progress){
 const packed=new Uint8Array(base.bytes),patch=new Uint8Array(delta.bytes)
 let index=0,error
 async function worker(){
  while(!error&&index<parts.length){
   const p=parts[index++]
   const out=p.version===base.version?packed.subarray(p.start,p.start+p.length):patch
   try{await readPart(p,out,cache,request,progress)}catch(e){error=e}
  }
 }
 // Let other in-flight verified spans commit even if a connection drops.
 await Promise.all([worker(),worker()])
 if(error)throw error
 return {packed,patch}
}

export function openParts(){
 return new Promise(resolve=>{
  try{
   const request=indexedDB.open('pinsk-light-v636',1)
   let expired=false
   const timeout=setTimeout(fallback,1500)
   function fallback(){
    expired=true
    clearTimeout(timeout)
    resolve(null)
   }
   request.onupgradeneeded=()=>request.result.createObjectStore('parts')
   request.onblocked=request.onerror=fallback
   request.onsuccess=()=>{
    clearTimeout(timeout)
    const db=request.result
    if(expired){db.close();return}
    db.onversionchange=()=>db.close()
    function access(key,value){
     return new Promise((done,fail)=>{
      const tx=db.transaction('parts',value?'readwrite':'readonly')
      const store=tx.objectStore('parts')
      const op=value?store.put(value,key):store.get(key)
      tx.oncomplete=()=>done(op.result)
      tx.onabort=tx.onerror=()=>fail(Error('Storage'))
     })
    }
    resolve({get:key=>access(key),put:access,close:()=>db.close()})
   }
  }catch{resolve(null)}
 })
}

// Encrypted GLBs only. No audio or location is written to this store.
const models=new Map([
 ['0',[11978660,'7651aa74b6c518551e264141dd3d389d76331cfa5e150ba581a49923473ff4ac']],
 ['1',[2707944,'5ec97bb51ba9c64dbd71538305234139bd5fa967a5d9ee4cb2443f96ef4fb360']],
 ['2',[825312,'7d3943a0bd8a11ade2eacb5dbdc4b690d0fc59c163d91e8739ca4c5c0ba26df2']],
 ['8',[11706760,'99844ac5a80fd4f7a60154f7275926120df42b4438118a331c08dac21ff3ce54']],
 ['9',[13989324,'5ed97469db203f3adf620c22d85f433cf6db44e15a993515127def5b0e44bf63']],
 ['15',[17616188,'3293becc195c489e871d183eafb2cbd764ff60a64f971fd28f2172645cfdf1e9']],
 ['16',[16187180,'39691e1fe998560445c9e82a65026b6264374dae0a8209830e8327e68c9bb6fb']],
 ['17',[13316348,'9dc9514b1a3a595468fb30c45e947eadbf684f06947ede40f93b173f7c7647a3']],
])

export async function readModel(id,path,secret,request=fetch,storage=openParts){
 const known=models.get(id)
 if(!known)throw Error('Unknown model')
 const [length,hash]=known
 const bytes=new Uint8Array(length)
 const cache=await storage()
 try{
  await readPart({length,hash,key:'model-'+hash,path},bytes,cache,(_,url)=>request(url),()=>{})
 }finally{cache?.close()}
 return crypto.subtle.decrypt({name:'AES-GCM',iv:bytes.subarray(0,12)},secret,bytes.subarray(12))
}

// A model request can arrive while the previous model is still decrypting.
// Keep a single binary buffer in flight. Independent audio requests stay live.
export function makeLazy(pathFor,secret,unpack,read=readModel){
 const lazy=new Map()
 let queue=Promise.resolve()
 return (id,type)=>{
  if(!/^\d+$/.test(id))return Promise.reject(Error('Invalid asset'))
  if(!lazy.has(id)){
   const path=pathFor(id)
   let data
   if(models.has(id)){
    data=queue.then(()=>read(id,path,secret))
    queue=data.then(()=>{},()=>{})
   }else{
    data=fetch(path).then(r=>{
     if(!r.ok)throw Error('Resource missing')
     return r.blob()
    }).then(unpack)
   }
   lazy.set(id,data.then(value=>URL.createObjectURL(new Blob([value],{type})))
    .catch(error=>{lazy.delete(id);throw error}))
  }
  return lazy.get(id)
 }
}
