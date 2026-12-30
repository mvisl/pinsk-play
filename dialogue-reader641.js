import {dialogue57,readAvatar641} from './parts641.js?startup=57'

export async function readDialogue(secret,signal){
 const bytes=await readAvatar641(dialogue57,secret,signal,()=>{},()=>{})
 const response=new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip')))
 const source=await response.json()
 if(Object.keys(source).length!==dialogue57.assetCount)throw Error('Unexpected dialogue inventory')
 const files={}
 let count=0
 for(const [name,value] of Object.entries(source)){
  const match=/^data:(audio\/[\w.+-]+);base64,(.+)$/.exec(value)
  if(!match||!/^voice:(near|talk)-/.test(name))throw Error('Unexpected dialogue item')
  const data=Uint8Array.from(atob(match[2]),character=>character.charCodeAt(0))
  files[name]=new Blob([data],{type:match[1]})
  if(typeof document!=='undefined'&&++count%12===0)
   await new Promise(resolve=>setTimeout(resolve,0))
 }
 return files
}

if(typeof WorkerGlobalScope!=='undefined'&&self instanceof WorkerGlobalScope)
 self.addEventListener('message',async ({data:secret})=>{
  postMessage({kind:'started'})
  try{postMessage({kind:'loaded',files:await readDialogue(secret)})}
  catch{postMessage({kind:'failed'})}
 },{once:true})
