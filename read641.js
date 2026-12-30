// Called only after authentication. The offsets refer to the uncompressed
// base, not the output. Edits can straddle arbitrary gzip chunk boundaries.
export function read641(stream,patch,revision){
 return readPatch(stream,patch,revision,108627351,108630307)
}

export function readPatch(stream,patch,revision,size,outputSize){
 if(!Number.isSafeInteger(size)||!Number.isSafeInteger(outputSize)||size<0||outputSize<0)throw Error('Invalid size')
 if(!revision||patch?.baseRevision!==revision||patch.baseBytes!==size||
    !Array.isArray(patch.edits)||!patch.edits.length||patch.edits.length>64)throw Error('Unexpected base')
 const encoder=new TextEncoder()
 let previous=0,total=size
 const edits=patch.edits.map(edit=>{
  const {start,end,text}=edit??{}
  if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start<previous||
     end<start||end>size||typeof text!=='string')throw Error('Invalid release range')
  const bytes=encoder.encode(text)
  previous=end
  total+=bytes.length-(end-start)
  return {start,end,bytes}
 })
 if(total!==outputSize)throw Error('Unexpected release size')
 const reader=stream.getReader()
 let closed=false
 let position=0,buffer=new Uint8Array(),index=0
 async function* apply(){
  try{
   for(;;){
    const edit=edits[index]
    if(edit&&position===edit.start){
     yield edit.bytes
     index++
     await consume(edit.end)
     continue
    }
    if(position===size)break
    if(!buffer.length)await refill()
    const count=Math.min(buffer.length,(edit?.start??size)-position)
    yield buffer.subarray(0,count)
    buffer=buffer.subarray(count)
    position+=count
   }
   if(buffer.length)throw Error('Trailing base bytes')
   for(;;){
    const {done,value}=await reader.read()
    if(done){closed=true;break}
    if(value.length)throw Error('Trailing base bytes')
   }
  }finally{
   if(!closed)await reader.cancel().catch(()=>{})
   reader.releaseLock()
  }
 }
 async function refill(){
  do{
   const {value,done}=await reader.read()
   if(done)throw Error('Truncated base')
   buffer=value
  }while(!buffer.length)
 }
 async function consume(until){
  while(position<until){
   if(!buffer.length)await refill()
   const count=Math.min(buffer.length,until-position)
   buffer=buffer.subarray(count)
   position+=count
  }
 }
 return scanBytes(apply(),outputSize)
}

function scanBytes(chunks,outputSize){
 let available=new Uint8Array(),cursor=0
 async function take(to){
  if(!Number.isSafeInteger(to)||to<cursor||to>outputSize)throw Error('Invalid read')
  const out=new Uint8Array(to-cursor)
  let at=0
  while(cursor<to){
   if(!available.length){
    const next=await chunks.next()
    if(next.done)throw Error('Missing release data')
    available=next.value
   }
   const n=Math.min(available.length,to-cursor)
   out.set(available.subarray(0,n),at)
   at+=n;cursor+=n
   available=available.subarray(n)
  }
  return out
 }
 async function finish(){
  const tail=await take(outputSize)
  if(!(await chunks.next()).done)throw Error('Trailing release bytes')
  return tail
 }
 return {take,finish}
}

// The authenticated core omits only the complete archive of avatar scripts.
const assetStart641=73100219,assetEnd641=107742570;
export function readCore641(stream,assetEnd=assetEnd641,assetCount=214){
 const start=9438101,end=73095321;
 if(!Number.isSafeInteger(assetEnd)||assetEnd<=assetStart641||assetEnd>assetEnd641)
  throw Error('Invalid street asset table length')
 if(!Number.isSafeInteger(assetCount)||assetCount<=0||assetCount>214)throw Error('Invalid street asset count')
 const original=108630307+assetEnd-assetEnd641;
 const reader=stream.getReader()
 async function* chunks(){
  let complete=false
  try{
   for(;;){
    const {done,value}=await reader.read()
    if(done){complete=true;return}
    if(value.length)yield value
   }
  }finally{
   if(!complete)await reader.cancel().catch(()=>{})
   reader.releaseLock()
  }
 }
 const page=scanBytes(chunks(),original-(end-start))
 let position=0,skipped=false
 return {
  assetEnd,assetCount,
  async take(to){
   if(to<position||to>original||(!skipped&&to>start))throw Error('Invalid core read')
   const value=await page.take(to-(skipped?end-start:0))
   position=to;return value
  },
  skipRig(from,to){
   if(skipped||position!==start||from!==start||to!==end)throw Error('Unexpected core section')
   skipped=true;position=end
  },
  finish(){
   if(!skipped)throw Error('Core section not skipped')
   return page.finish()
  }
 }
}
