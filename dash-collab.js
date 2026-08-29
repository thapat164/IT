/* Assignee, blocker and comments on a record, plus the nudge that asks the assignee
   to come and update it. Email is sent one of two ways:
   — a Power Automate / Logic Apps webhook, when IT has set one up (Settings → Notifications)
   — otherwise the user's own mail client via mailto:, so the nudge still goes out today. */
const PKEY="cmg-people",NKEY="cmg-notify";
const slug=n=>String(n).replace(/^K['.]?\s*/i,"").split(/[\s.]+/)[0].toLowerCase().replace(/[^a-z]/g,"");
const seedPeople=()=>{const m={};(window.OWNERS||[]).forEach(o=>m[o]=slug(o)+"@cmg.co.th");return m};
function loadPeople(){try{const s=JSON.parse(localStorage.getItem(PKEY)||"null");if(s&&typeof s==="object")return {...seedPeople(),...s}}catch(e){}return seedPeople()}
function savePeople(m){try{localStorage.setItem(PKEY,JSON.stringify(m))}catch(e){}}
function loadNotify(){try{return JSON.parse(localStorage.getItem(NKEY)||"null")||{hook:"",cc:"",lastSent:""}}catch(e){return {hook:"",cc:"",lastSent:""}}}
function saveNotify(n){try{localStorage.setItem(NKEY,JSON.stringify(n))}catch(e){}}
const emailFor=who=>loadPeople()[who]||(who?slug(who)+"@cmg.co.th":"");

const BLOCKERS=["Not blocked","Waiting on business decision","Waiting on budget approval","Waiting on vendor","Waiting on another IT team","Resource / people constraint","Technical issue","Data not ready","Scope unclear","Waiting on legal / procurement"];
const isBlocked=p=>!!p.blocker&&p.blocker!=="Not blocked";
const blockedDaysSince=d=>{if(!d)return null;const n=Math.floor((new Date(AS_OF+"T00:00:00")-new Date(d+"T00:00:00"))/864e5);return n>=0?n:null};

/* The nudge body is written as a request for specific fields, so the reply is useful. */
function nudgeText(p){
  const need=[];
  if(!p.pct&&p.stage==="project")need.push("current progress %");
  if(!p.blocker)need.push("what the work is blocked on, if anything");
  if(isBlocked(p))need.push("whether \""+p.blocker+"\" is still blocking");
  if(!p.desc)need.push("a short scope description");
  if(!p.approvedBudget&&p.stage==="project")need.push("approved budget, if it has been approved");
  if(!need.length)need.push("anything that has changed since "+fmtDate(p.updated));
  return {subject:"["+p.code+"] Please update — "+p.name,
    body:"Hi "+(p.assignee||p.owner)+",\n\n"
      +"Please update the IT portfolio record below before the next PMO review.\n\n"
      +p.code+" — "+p.name+"\n"
      +"Function: "+p.bu+"\nIT team: "+p.team+"\nIT owner: "+p.owner+"\n"
      +(p.stage==="demand"?"Demand stage: "+p.demandStage:"Status: "+p.phase+" · "+p.pct+"%")+"\n"
      +"Target completion: "+fmtMonth(p.golive)+"\n"
      +(isBlocked(p)?"Currently blocked on: "+p.blocker+(p.blockerNote?" — "+p.blockerNote:"")+"\n":"")
      +"\nWhat we need from you:\n"+need.map(n=>"  - "+n).join("\n")
      +"\n\nThank you,\nCMG IT Project Office"};
}
async function sendNudge(p,to){
  const n=loadNotify(),t=nudgeText(p);
  if(n.hook){
    const r=await fetch(n.hook,{method:"POST",headers:{"Content-Type":"application/json"},
      body:JSON.stringify({to,cc:n.cc||"",subject:t.subject,body:t.body,code:p.code,name:p.name,
        assignee:p.assignee||p.owner,blocker:p.blocker||"",targetDate:p.golive,
        status:p.stage==="demand"?p.demandStage:p.phase,progress:p.pct})});
    if(!r.ok)throw new Error("The notification flow answered HTTP "+r.status+". Check its run history in Power Automate.");
    return "flow";
  }
  const url="mailto:"+encodeURIComponent(to)+(n.cc?"?cc="+encodeURIComponent(n.cc)+"&":"?")
    +"subject="+encodeURIComponent(t.subject)+"&body="+encodeURIComponent(t.body);
  location.href=url;
  return "mail client";
}

/* ── Drawer block ─────────────────────────────────────────── */
function Collab({p,f,ed,set,patch,ro}){
  const [people,setPeople]=useState(loadPeople);
  const [note,setNote]=useState(""),[sending,setSending]=useState(false),[msg,setMsg]=useState(""),[err,setErr]=useState("");
  const assignee=(ed?f.assignee:p.assignee)||"";
  const to=people[assignee]||emailFor(assignee);
  const comments=p.comments||[];
  const blockedDays=blockedDaysSince(p.blockerSince);
  const addComment=()=>{const t=note.trim();if(!t)return;
    patch(p.id,{comments:[{d:new Date().toISOString().slice(0,10),by:"K. Thapat S.",t},...comments]},"Comment added");
    setNote("")};
  const nudge=async()=>{
    if(!to)return;setSending(true);setErr("");setMsg("");
    try{
      const via=await sendNudge({...p,...(ed?f:{})},to);
      const n=loadNotify();saveNotify({...n,lastSent:new Date().toISOString().slice(0,16).replace("T"," ")});
      patch(p.id,{nudgedAt:new Date().toISOString().slice(0,10)},"Update requested from "+(assignee||p.owner)+" ("+to+")");
      setMsg(via==="flow"?"Sent to "+to+" through the notification flow.":"Opened your mail client with the request to "+to+".");
    }catch(e){setErr(e.message||"Could not send the notification.")}
    setSending(false);
  };
  const setBlocker=v=>{const off=v==="Not blocked";
    set("blocker",off?"":v);
    set("blockerSince",off?"":(p.blockerSince||new Date().toISOString().slice(0,10)));
    if(off)set("blockerNote","")};
  const setEmail=v=>{const m={...people,[assignee]:v};setPeople(m);savePeople(m)};

  return <React.Fragment>
    <div className="fsec">Assignment &amp; blockers</div>
    <div className="fgrid">
      <Fld label="Assignee" hint={ed?"Who is doing the work — can differ from the IT owner":undefined}>
        {ed?<Sel v={f.assignee||p.owner} set={v=>set("assignee",v)} opts={OWNERS}/>
          :<div className="ro">{p.assignee||p.owner}{p.assignee&&p.assignee!==p.owner?<span className="count"> · IT owner {p.owner}</span>:null}</div>}
      </Fld>
      <Fld label="Assignee email" hint={ed?"Used for update requests; saved for this person across records":undefined}>
        {ed?<Txt v={to} set={setEmail} placeholder="name@cmg.co.th"/>:<div className="ro">{to||"—"}</div>}
      </Fld>
      <Fld label="Currently blocked on" wide>
        {ed?<Sel v={f.blocker||"Not blocked"} set={setBlocker} opts={BLOCKERS}/>
          :<div className="ro">{isBlocked(p)?<span className="blockpill"><i className="dot h-atrisk"></i>{p.blocker}{blockedDays!=null?" · "+blockedDays+" days":""}</span>:<span className="count">Not blocked</span>}</div>}
      </Fld>
      <Fld label="Blocker detail" wide hint={ed?"What exactly is holding it up, and who can unblock it":undefined}>
        {ed?<textarea className="input th" rows={2} value={f.blockerNote||""} onChange={e=>set("blockerNote",e.target.value)} placeholder="ติดอะไรอยู่ / รอใคร…"/>
          :<div className="ro th">{p.blockerNote||"—"}</div>}
      </Fld>
    </div>

    {!ro&&<div className="nudgebox">
      <div><b>Ask the assignee to update this record</b>
        <div className="count">{to?("Goes to "+to+(loadNotify().hook?" through the notification flow":" via your mail client")):"Set an assignee email first."}</div>
        {p.nudgedAt&&<div className="count">Last requested {fmtDate(p.nudgedAt)}</div>}</div>
      <span className="spacer"></span>
      <button className="btn btn-primary" disabled={!to||sending} onClick={nudge}><I n="mail" s={15}/>{sending?"Sending…":"Request update"}</button>
    </div>}
    {msg&&<div className="okline">{msg}</div>}
    {err&&<div className="err">{err}</div>}

    <div className="fsec">Comments{comments.length?" · "+comments.length:""}</div>
    {!ro&&<div className="cmtnew">
      <textarea className="input th" rows={2} value={note} onChange={e=>setNote(e.target.value)} placeholder="เพิ่มคอมเมนต์ — ความคืบหน้า ปัญหา หรือสิ่งที่ต้องตัดสินใจ…"/>
      <button className="btn btn-secondary" disabled={!note.trim()} onClick={addComment}>Add comment</button>
    </div>}
    <div className="cmtlist">
      {comments.length?comments.slice(0,12).map((c,i)=><div className="cmt" key={i}>
        <div className="cmthead">{c.by}<time>{fmtDate(c.d)}</time></div>
        <div className="cmtbody th">{c.t}</div></div>)
        :<div className="count">No comments yet.</div>}
    </div>
  </React.Fragment>;
}
Object.assign(window,{Collab,BLOCKERS,isBlocked,emailFor,loadNotify,saveNotify,loadPeople,savePeople,nudgeText});
