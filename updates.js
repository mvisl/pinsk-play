// The root launcher keeps its address and browser storage across releases.
export function updateLevel(current,{version,level}){
 if(level==='critical'||version-current>=3)return 'critical'
 if(level==='important'||version-current>=2)return 'important'
 return 'normal'
}

export function watchUpdates(current,button,save){
 let available=null,checking=false,lastCheck=0;
 async function check(){
  if(checking||document.hidden||Date.now()-lastCheck<15000)return;
  checking=true;lastCheck=Date.now();
  try{
   const url=new URL('./release.json',location.href);
   url.searchParams.set('check',String(lastCheck));
   const response=await fetch(url,{cache:'no-store'});
   if(!response.ok)return;
   const manifest=await response.json();
   if(!Number.isSafeInteger(manifest.version)||manifest.version<=current)return;
   available=manifest;
   button.dataset.level=updateLevel(current,manifest);
   button.textContent='Обновить игру';
   button.hidden=false;
  }catch{
   // A missed check should leave the current game playable.
  }finally{checking=false}
 }
 button.onclick=()=>{
  if(!available)return;
  if(!save()){
   button.textContent='Не удалось сохранить · Повторить';
   return;
  }
  const url=new URL(location.href);
  url.searchParams.set('release',String(available.version));
  location.replace(url);
 };
 check();
 setInterval(check,75000);
 document.addEventListener('visibilitychange',check);
}
