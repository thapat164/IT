/* Central store client — makes one shared copy of the portfolio the source of truth
   instead of each browser keeping its own.

   Two endpoints, both optional and set in Settings → Central store:
     READ  GET  → { rows: [...], updated }        the shared record
     WRITE POST → { code, fields, note, by, at }  one changed record

   Everything stays usable when they are not set: edits are local, exactly as before.
   When they are set, edits are written through and queued if the network fails, so a
   dropped connection never loses a change. */
const API_KEY="cmg-central",QUEUE_KEY="cmg-central-queue";
function loadCentral(){try{return JSON.parse(localStorage.getItem(API_KEY)||"null")||{read:"",write:"",poll:0}}catch(e){return {read:"",write:"",poll:0}}}
function saveCentral(c){try{localStorage.setItem(API_KEY,JSON.stringify(c))}catch(e){}}
const centralOn=()=>{const c=loadCentral();return !!(c.read||c.write)};
function loadQueue(){try{const q=JSON.parse(localStorage.getItem(QUEUE_KEY)||"[]");return Array.isArray(q)?q:[]}catch(e){return []}}
function saveQueue(q){try{localStorage.setItem(QUEUE_KEY,JSON.stringify(q.slice(-200)))}catch(e){}}

/* Writes carry the record CODE, not the local row id — the central store keys on the
   code from the master workbook, which is stable across imports and re-seeds. */
async function postChange(ch){
  const c=loadCentral();
  if(!c.write)throw new Error("No write endpoint configured.");
  const r=await fetch(c.write,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(ch)});
  if(!r.ok)throw new Error("HTTP "+r.status);
  return true;
}
/* Drains the queue oldest first; stops at the first failure so order is preserved. */
async function flushQueue(){
  let q=loadQueue();
  if(!q.length)return {sent:0,left:0};
  let sent=0;
  while(q.length){
    try{await postChange(q[0]);q=q.slice(1);sent++;saveQueue(q)}
    catch(e){saveQueue(q);return {sent,left:q.length,err:e.message}}
  }
  return {sent,left:0};
}
function enqueue(ch){const q=[...loadQueue(),ch];saveQueue(q);return q.length}
async function pullCentral(){
  const c=loadCentral();
  if(!c.read)return null;
  const r=await fetch(c.read,{cache:"no-store"});
  if(!r.ok)throw new Error("HTTP "+r.status+" from the read endpoint.");
  const d=await r.json();
  const rows=Array.isArray(d)?d:(d&&(d.rows||d.value));
  if(!Array.isArray(rows)||!rows.length)throw new Error("The read endpoint returned no rows.");
  return {rows,updated:(d&&d.updated)||new Date().toISOString().slice(0,10)};
}

/* ── Hook used by App ─────────────────────────────────────── */
function useCentral(setData){
  const [state,setState] = useState(()=>({on:centralOn(),pending:loadQueue().length,status:"",err:""}));
  const mark=o=>setState(s=>({...s,...o,on:centralOn(),pending:loadQueue().length}));
  /* Called after every local edit; the local change already happened, so a failure here
     only means "not shared yet", never "lost". */
  const push=(record,fields,note)=>{
    if(!loadCentral().write)return;
    enqueue({code:record.code,fields,note:note||"Record updated",by:"K. Thapat S.",at:new Date().toISOString()});
    mark({status:"Saving…"});
    flushQueue().then(r=>mark(r.left?{status:"",err:r.left+" change"+(r.left===1?"":"s")+" waiting to sync — "+(r.err||"retrying")}
      :{status:"Synced",err:""})).catch(()=>mark({status:""}));
  };
  const pull=async(quiet)=>{
    if(!loadCentral().read)return;
    try{const d=await pullCentral();if(d){setData(d.rows);mark({status:"Updated from the central store",err:""})}}
    catch(e){if(!quiet)mark({err:e.message})}
  };
  const retry=async()=>{mark({status:"Retrying…",err:""});const r=await flushQueue();
    mark(r.left?{status:"",err:r.left+" change"+(r.left===1?"":"s")+" still waiting — "+(r.err||"")}:{status:"Synced",err:""})};
  useEffect(()=>{if(!centralOn())return;
    flushQueue().then(()=>mark({}));
    const c=loadCentral();
    if(!c.read||!c.poll)return;
    const t=setInterval(()=>pull(true),Math.max(30,c.poll)*1000);
    return()=>clearInterval(t)},[]);
  useEffect(()=>{if(!state.status)return;const t=setTimeout(()=>mark({status:""}),2600);return()=>clearTimeout(t)},[state.status]);
  return {...state,push,pull,retry};
}

/* Topbar indicator — only appears once a central store is configured. */
function SyncPill({c}){
  if(!c.on)return null;
  const bad=!!c.err||c.pending>0;
  return <button className={"syncpill"+(bad?" bad":"")} onClick={bad?c.retry:()=>c.pull()} title={c.err||"Central store connected — click to refresh"}>
    <i className="dot"></i>{c.err?c.pending+" unsynced":(c.status||"Central store")}
  </button>;
}
Object.assign(window,{loadCentral,saveCentral,centralOn,useCentral,SyncPill,pullCentral,flushQueue,loadQueue});
