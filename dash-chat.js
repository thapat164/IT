/* Portfolio assistant — answers questions about the filtered portfolio.
   The model never sees the raw workbook: it gets a compact brief built from the same
   reconciled model the dashboard renders, so its answers cannot contradict the screen. */
const CHAT_KEY="cmg-chat";
const chatM=n=>"THB "+(n/1e6).toFixed(2)+"M";
function brief(uni){
  const P=buildPortfolio(uni),B=P.bud,f=P.fin;
  const line=p=>[p.code,p.name,p.bu,p.owner,stateOf(p),deliveryOf(p),
    isCommitted(p)?healthOf(p):"—",p.priority==="N/A"?"":p.priority,p.pct+"%",
    "target "+p.golive,p.estBudget?"planned "+chatM(p.estBudget):"",p.approvedBudget?"approved "+chatM(p.approvedBudget):""]
    .filter(Boolean).join(" | ");
  return `PORTFOLIO BRIEF — CMG IT FY${activeYear()} (as of ${AS_OF}, from CMG IT Project Master 2026.xlsx)
Scope of this brief: ${P.total} rows (the filters currently applied on screen).

RECONCILIATION
Total portfolio ${P.total} = Committed ${P.committed.length} + Still in demand ${P.stillDemand.length} + Cancelled ${P.cancelled.length} + Postponed to ${activeYear()+1} ${P.postponed.length}
Demand origin: Plan ${P.plan} + Unplanned ${P.unplan}
Committed ${P.committed.length} = Delivered ${P.delivered.length} + In progress ${P.inProgress.length} + Not started ${P.notStarted.length}
Delivery progress ${P.pct}% (${P.delivered.length} of ${P.committed.length}); remaining to deliver ${P.active.length}
Active health: ${P.health.map(h=>h.k+" "+h.n).join(", ")}

BUDGET (three separate figures, never added together loosely)
${activeYear()} planned budget ${chatM(B.planned2026)} · carry budget from earlier years ${chatM(B.carry2025)} (${B.carryN} projects) · total planned envelope ${chatM(B.plannedAll)}
Approved budget ${chatM(B.approved)} (only ${B.approvedN} of ${P.total} rows carry an approved figure; ${B.committedNoApproval} committed projects have none)
Actual spend to date ${chatM(B.actual)}
Benefit on committed work: sales ${chatM(f.sales)}, OPEX saving ${chatM(f.opex)}

ROWS (code | name | function | IT owner | portfolio state | delivery status | health | priority | progress | target | planned | approved)
${uni.map(line).join("\n")}`;
}
const SYSTEM=`You are the portfolio assistant inside CMG's IT project dashboard, answering the CTO, PMO and function heads.

Rules:
- Answer ONLY from the brief provided. If it is not there, say so plainly and name what would be needed.
- Never invent or estimate a number. Quote figures exactly as given.
- Keep the five dimensions separate: demand origin (Plan/Unplanned), portfolio state (committed / still in demand / cancelled / postponed), delivery status (not started / in progress / delivered), project health (on track / at risk / overdue), priority (TOP5 / TOP10 / normal). Never merge delivery status with health.
- Budget: the active year's planned, carry from earlier years, and approved are separate. Do not add planned to approved, and say which one you mean.
- Health is derived from target date versus the as-of date, not stated by the PMO. Flag that when health drives your answer.
- Reply in the language the question is asked in (Thai or English).
- Be brief and executive: a direct answer first, then at most a few short lines or bullets. Cite project codes. No preamble, no restating the question, no markdown tables.`;
const SUGGEST=["What is at risk of missing 2026?","Which functions have the most undecided demand?","Explain the budget picture","Who owns the most remaining work?"];

/* Floating launcher — the assistant rides above every view instead of owning a tab. */
function ChatWidget({uni,open}){
  const [on,setOn]=useState(false);
  useEffect(()=>{const h=e=>{if(e.key==="Escape"&&on)setOn(false)};
    window.addEventListener("keydown",h);return()=>window.removeEventListener("keydown",h)},[on]);
  return <React.Fragment>
    <button className={"chatfab"+(on?" open":"")} onClick={()=>setOn(o=>!o)} aria-expanded={on} aria-label={on?"Close the assistant":"Ask the portfolio assistant"}>
      {on?<I n="x" s={20}/>:<React.Fragment><I n="chat" s={18}/><span>Ask</span></React.Fragment>}
    </button>
    {on&&<div className="chatpop" role="dialog" aria-label="Portfolio assistant">
      <div className="chatpophead"><div><b>Portfolio assistant</b><div className="count">{uni.length} projects in view</div></div>
        <span className="spacer"></span>
        <button className="btn btn-ghost btn-icon" onClick={()=>setOn(false)} aria-label="Close"><I n="x"/></button></div>
      <ChatAssistant uni={uni} open={id=>{open(id);setOn(false)}} compact/>
    </div>}
  </React.Fragment>;
}
function ChatAssistant({uni,open,compact}){
  const [msgs,setMsgs]=useState(()=>{try{return JSON.parse(sessionStorage.getItem(CHAT_KEY)||"[]")}catch(e){return []}});
  const [q,setQ]=useState(""),[busy,setBusy]=useState(false),[err,setErr]=useState("");
  const feed=useRef(null);
  useEffect(()=>{try{sessionStorage.setItem(CHAT_KEY,JSON.stringify(msgs.slice(-20)))}catch(e){}
    if(feed.current)feed.current.scrollTop=feed.current.scrollHeight},[msgs,busy]);
  const ask=async text=>{
    const question=(text||q).trim();
    if(!question||busy)return;
    setQ("");setErr("");
    const history=[...msgs,{role:"user",content:question}];
    setMsgs(history);setBusy(true);
    try{
      if(!(window.claude&&window.claude.complete))throw new Error("The assistant is unavailable in this view.");
      /* The brief rides on the newest question, so it always reflects the current
         filters; earlier turns carry only their text. */
      const prior=history.slice(0,-1).slice(-6);
      const reply=await window.claude.complete({
        system:SYSTEM,max_tokens:900,
        messages:[...prior,{role:"user",content:brief(uni)+"\n\n---\nQuestion: "+question}]
      });
      setMsgs(m=>[...m,{role:"assistant",content:String(reply||"").trim()||"No answer came back — try rephrasing."}]);
    }catch(e){
      setErr(/rate/i.test(e.message||"")?"Too many questions at once — wait a moment and ask again.":(e.message||"The assistant could not answer just now."));
      setMsgs(m=>m.slice(0,-1));setQ(question);
    }
    setBusy(false);
  };
  const codes=useMemo(()=>{const m={};uni.forEach(p=>m[p.code]=p.id);return m},[uni]);
  /* Project codes in an answer become links into the record drawer. */
  const render=txt=>String(txt).split(/(\bP\d{3}\b)/g).map((part,i)=>
    codes[part]?<button key={i} className="chatcode" onClick={()=>open(codes[part])}>{part}</button>:<React.Fragment key={i}>{part}</React.Fragment>);

  return <div className={"chatwrap"+(compact?" compact":"")}>
    <div className="chatfeed" ref={feed}>
      {!msgs.length&&<div className="chatempty">
        <div className="chatlead">Ask about the {uni.length} projects currently in view.</div>
        <div className="count">Answers come only from the reconciled portfolio on screen — the filters you set apply here too. Figures are quoted from the master workbook, never estimated.</div>
        <div className="chatsuggest">{SUGGEST.map(s=><button key={s} className="chip" onClick={()=>ask(s)}>{s}</button>)}</div>
      </div>}
      {msgs.map((m,i)=><div key={i} className={"chatmsg "+m.role}>
        <div className="chatwho">{m.role==="user"?"You":"Assistant"}</div>
        <div className="chattext">{m.role==="assistant"?render(m.content):m.content}</div>
      </div>)}
      {busy&&<div className="chatmsg assistant"><div className="chatwho">Assistant</div><div className="chattext dim">Reading the portfolio…</div></div>}
    </div>
    {err&&<div className="err">{err}</div>}
    <form className="chatbar" onSubmit={e=>{e.preventDefault();ask()}}>
      <input className="input" placeholder="Ask about delivery, risk, demand or budget…" value={q} onChange={e=>setQ(e.target.value)} disabled={busy}/>
      <button className="btn btn-primary" type="submit" disabled={busy||!q.trim()}>{busy?"Asking…":"Ask"}</button>
      {msgs.length>0&&<button className="btn btn-ghost" type="button" onClick={()=>{setMsgs([]);setErr("")}}>Clear</button>}
    </form>
  </div>;
}
Object.assign(window,{ChatAssistant,ChatWidget});
