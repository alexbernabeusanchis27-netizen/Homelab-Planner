// IndexedDB en el dispositivo. La conexión queda abierta para que cada escritura empiece al instante.
let db;
const open=()=>new Promise((ok,ko)=>{const q=indexedDB.open('homelab',1);q.onupgradeneeded=()=>q.result.createObjectStore('kv');q.onsuccess=()=>{q.result.onclose=()=>db=null;ok(q.result)};q.onerror=()=>ko(q.error)});
const run=(mode,fn)=>new Promise((ok,ko)=>{const t=db.transaction('kv',mode,{durability:'strict'}),q=fn(t.objectStore('kv'));t.oncomplete=()=>ok(q.result);t.onerror=t.onabort=()=>ko(t.error)});
export async function load(){db=await open();return run('readonly',s=>s.get('state'))}
export async function write(v){if(!db)db=await open();return run('readwrite',s=>s.put(v,'state'))}
