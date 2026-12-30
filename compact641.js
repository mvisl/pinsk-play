// Verified offsets in the authenticated, patched v641 document. Refuse any
// other layout. Only the launch page uses this adapter, never save data.
export async function compact641(page,stage){
 if(page.size!==108630307)throw Error('Unexpected v641 document')
 const parts=[]
 let offset=0
 async function rewrite(start,end,expected,replacement){
  if(start<offset||await page.slice(start,start+expected.length).text()!==expected)throw Error('Unexpected v641 layout')
  parts.push(page.slice(offset,start),replacement)
  offset=end
 }
 const replace=(at,from,to)=>rewrite(at,at+from.length,from,to)
 function decode(str){
  if(Uint8Array.fromBase64)return Uint8Array.fromBase64(str)
  const raw=atob(str),bytes=new Uint8Array(raw.length)
  for(let i=0;i<bytes.length;i++)bytes[i]=raw.charCodeAt(i)
  return bytes
 }
 await replace(20234,"const bytes=new Uint8Array(await new Response(stream).arrayBuffer());","const bytes=new Uint8Array(82996852),reader=stream.getReader()\n   let at=0\n   for(;;){\n    const {done,value}=await reader.read()\n    if(done)break\n    bytes.set(value,at);at+=value.byteLength\n   }\n   if(at!==bytes.length)throw Error('Incomplete player')")
 const vehicles=699773,carEnd=7887008
 const stop=7884951
 const cars=JSON.parse(await page.slice(vehicles+'const vehicleFiles='.length,stop+1).text())
 for(const name of Object.keys(cars))cars[name]=decode(cars[name])

 await rewrite(vehicles,stop+1,'const vehicleFiles={','const vehicleFiles=parent.takeCars()')
 await replace(carEnd,'const bytes=Uint8Array.from(atob(vehicleFiles[name]),c=>c.charCodeAt(0));','const bytes=vehicleFiles[name].slice();')
 // Decode one original chunk at a time. Keep the compressed model in a
 // Blob, outside the HTML parser, and release each encoded string promptly.
 const begin=9438101,end=73095321,total=47740008,chunk=1048576
 let pos=begin
 const rig=[]
 for(let i=0;i<total;i+=chunk){
  const prefix="<script>pinskChunk("+i+",'",suffix="',"+total+");document.currentScript.remove()</script>\n"
  const size=Math.min(total-i,chunk),len=prefix.length+4*Math.ceil(size/3)+suffix.length
  const script=await page.slice(pos,pos+len).text()
  if(!script.startsWith(prefix)||!script.endsWith(suffix))throw Error('Unexpected rig block')
  const bytes=decode(script.slice(prefix.length,-suffix.length))
  if(bytes.length!==size)throw Error('Incomplete rig')
  rig.push(new Blob([bytes]));pos+=len
  stage(81+Math.floor(5*(i+size)/total))
 }
 if(pos!==end)throw Error('Incomplete model')
 const compressed=new Blob(rig)
 rig.length=0

 await rewrite(begin,end,'<script>pinskChunk(0,','<script>window.rigData=parent.takeRig()</script>')
 // Incremental split at complete JSON values. Single files are bounded by
 // the largest shipped texture. Keep object URLs alive for return trips.
 const files={},start=73100219,finish=107742570
 let pending=''
 for(let p=start+1;p<finish-1;p+=524288){
  pending+=await page.slice(p,Math.min(finish-1,p+524288)).text()
  const cut=p+524288>=finish-1?pending.length:pending.lastIndexOf('", ')
  if(cut<0)continue
  const section=JSON.parse('{'+(cut===pending.length?pending:pending.slice(0,cut+1))+'}')
  pending=pending.slice(cut+3)
  for(const [name,url] of Object.entries(section)){
   const comma=url.indexOf(',')
   if(!/^data:(image|audio)\/[\w.+-]+;base64$/.test(url.slice(0,comma)))throw Error('Unexpected asset')
   files[name]=new Blob([decode(url.slice(comma+1))],{type:url.slice(5,comma-7)})
  }
 }
 if(Object.keys(files).length!==214||pending)throw Error('Incomplete assets')
 await rewrite(start,finish,'{"','{}')
 stage(87)
 await replace(107950307,'new T.WebGLRenderer({antialias:true})','new T.WebGLRenderer({antialias:false})')
 await replace(107951165,"const t=loading.load(window.pinskFiles?.[name]||'materials/'+name,()=>{","const t=loading.load(window.pinskFiles?.[name]||'materials/'+name,()=>{\n   const img=t.image,limit=name==='sky.jpg'?2048:1024;\n   const scale=limit/Math.max(img.width,img.height);\n   if(scale<1){\n    const small=document.createElement('canvas');\n    small.width=Math.round(img.width*scale);small.height=Math.round(img.height*scale);\n    const ctx=small.getContext('2d');\n    if(ctx){ctx.drawImage(img,0,0,small.width,small.height);t.image=small;t.needsUpdate=true}\n   }")
 await replace(107953018,'sun.shadow.mapSize.set(4096,4096)','sun.shadow.mapSize.set(1536,1536)')
 await replace(108311143,"if(detail)return linden(x,z,size,wellId);","if(detail&&!wellId&&Math.abs(x)>12)return vistaCrown(x,z,size);if(detail)return linden(x,z,size,wellId);")
 await replace(108495518,"const canopyMask=new T.WebGLRenderTarget(1024,3072,","const canopyMask=new T.WebGLRenderTarget(512,1536,")
 await replace(108513847,'sun.shadow.mapSize.set(3072,3072)','sun.shadow.mapSize.set(1024,1024)')
 await replace(108520803,"new T.WebGLCubeRenderTarget(768,","new T.WebGLCubeRenderTarget(256,")
 await replace(108523862,"new T.WebGLRenderTarget(1,1,{samples:2,type:hdr","new T.WebGLRenderTarget(1,1,{samples:0,type:hdr")
 await replace(108549112,'r.setPixelRatio(Math.min(devicePixelRatio,1.5,2200/width))','r.setPixelRatio(Math.min(devicePixelRatio,1.25,1600/width))')
 await replace(108561208,"Promise.resolve().then(()=>prepareRig?prepareRig():rigData)","new Promise(resolve=>setTimeout(resolve,80)).then(()=>prepareRig?prepareRig():rigData)")
 await replace(108605735,"const saveKey='pinsk.save.v1'","const saveKey=new URLSearchParams(parent.location.search).get('family')==='2'?'pinsk.light.family2.v1':'pinsk.save.v1'")
 parts.push(page.slice(offset))
 return {files,cars,compressed,html:new Blob(parts,{type:'text/html;charset=utf-8'})}
}
