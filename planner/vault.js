// Read the legacy encrypted snapshot until its first successful database write.
let vault,stored='',saveFailed=false;
async function bootVault(){
 try{
 vault=await new Promise((resolve,reject)=>{
 const req=indexedDB.open('glass-slipper-private',1);
 req.onupgradeneeded=()=>req.result.createObjectStore('vault');
 req.onsuccess=()=>resolve(req.result);
 req.onerror=()=>reject(req.error);
 });
 stored=await new Promise((resolve,reject)=>{
 const req=vault.transaction('vault').objectStore('vault').get('planner');
 req.onsuccess=()=>resolve(req.result||localStorage.getItem(storageName)||'');
 req.onerror=()=>reject(req.error);
 });
 render();if(stored)account();
 }catch{main.textContent='Private storage is unavailable. Open this planner in a regular browser window and allow site storage.'}
}
function writeVault(next,expected){
 return new Promise((resolve,reject)=>{
 const tx=vault.transaction('vault','readwrite'),store=tx.objectStore('vault');
 const request=store.get('planner');
 request.onsuccess=()=>{
 const current=request.result||localStorage.getItem(storageName)||'';
 if(current!==expected){tx.abort();return}
 store.put(next,'planner');
 };
 tx.oncomplete=()=>{stored=next;revision=next;resolve();try{localStorage.removeItem(storageName)}catch{}};
 tx.onabort=()=>reject(Error('Write rejected'));
 });
}
function save(){
 if(!key)return;
 const snapshot=JSON.stringify(db),k=key,s=salt;
 pending=pending.then(async()=>{
 const iv=crypto.getRandomValues(new Uint8Array(12));
 const body=await crypto.subtle.encrypt({name:'AES-GCM',iv},k,encoder.encode(snapshot));
 await writeVault(JSON.stringify({iv:b64(iv),salt:s,body:b64(body)}),revision);
 saveFailed=false;
 }).catch(()=>{saveFailed=true;alert('Changes could not be saved. Check device storage and other open tabs. Download an encrypted backup before leaving.')});
}
async function backup(){
 await pending;
 const iv=crypto.getRandomValues(new Uint8Array(12));
 const body=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,encoder.encode(JSON.stringify(db)));
 download('Glass-Slipper-'+today()+'.json',JSON.stringify({iv:b64(iv),salt,body:b64(body)}),'application/json');
}
