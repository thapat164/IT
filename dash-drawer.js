/* Record drawer — read view and full in-place editor for one project or demand item. */
const SCALE_LABEL={VL:"Very large",L:"Large",M:"Medium",S:"Small"};
const money=v=>{const n=Number(String(v).replace(/[^0-9.\-]/g,""));return isFinite(n)?n:0};

function Fld({label,hint,wide,children}){return <div className={"fld"+(wide?" wide":"")}><label>{label}</label>{children}{hint?<span className="fhint">{hint}</span>:null}</div>}
const Txt=({v,set,...p})=><input className="input" value={v??""} onChange={e=>set(e.target.value)} {...p}/>;
const Sel=({v,set,opts})=>{const list=v&&!opts.includes(v)?[v,...opts]:opts;
  return <select className="input" value={v} onChange={e=>set(e.target.value)}>{list.map(o=><option key={o}>{o}</option>)}</select>};
const Money=({v,set})=><div className="moneyfld"><span>฿</span><input className="input" inputMode="numeric" value={v==null?"":v} onChange={e=>set(e.target.value===""?null:money(e.target.value))} placeholder="0"/><em>{v==null?"TBC":fmtTHB(v)}</em></div>;

function Drawer({p,close,patch,approve,ro,startEdit}){
  const dem=p.stage==="demand";
  const [ed,setEd]=useState(!!startEdit&&!ro);
  const [f,setF]=useState(p);
  const [warn,setWarn]=useState(false);
  useEffect(()=>{setF(p)},[p.id]);
  const set=(k,v)=>setF(x=>({...x,[k]:v}));
  const dirty=useMemo(()=>Object.keys(f).some(k=>k!=="log"&&JSON.stringify(f[k])!==JSON.stringify(p[k])),[f,p]);
  const changed=()=>Object.keys(f).filter(k=>k!=="log"&&JSON.stringify(f[k])!==JSON.stringify(p[k]));
  const save=()=>{const ch=changed();if(!ch.length){setEd(false);return}
    const body={};ch.forEach(k=>body[k]=f[k]);
    if(ch.includes("phase"))body.pct=f.phase===p.phase?f.pct:PHASE_PCT[f.phase];
    patch(p.id,body,"Edited: "+ch.filter(k=>k!=="pct").slice(0,6).join(", ")+(ch.length>6?` +${ch.length-6} more`:""));
    setEd(false)};
  const cancel=()=>{setF(p);setEd(false);setWarn(false)};
  const tryClose=()=>{if(ed&&dirty){setWarn(true);return}close()};
  useEffect(()=>{const h=e=>{
    if(e.key==="Escape"){e.stopPropagation();ed?cancel():close()}
    if(ed&&(e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==="s"){e.preventDefault();save()}};
    window.addEventListener("keydown",h,true);return()=>window.removeEventListener("keydown",h,true)},[ed,f,p]);

  const band=classify(f.estBudget||f.approvedBudget);
  return <div className="scrim" onClick={tryClose}><div className="drawer" onClick={e=>e.stopPropagation()}>
    <div className="drawerbar">
      <div className="eyebrow">{p.code} · {dem?"Demand":"Project"} · {p.bu}</div>
      <span className="spacer"></span>
      <div className="draweract">
        {ro?<span className="count">Read-only</span>
          :ed?<React.Fragment><span className="count dirty">{dirty?changed().length+" changed":"No changes"}</span>
            <button className="btn btn-secondary" onClick={cancel}>Cancel</button>
            <button className="btn btn-primary" disabled={!dirty} onClick={save}>Save</button></React.Fragment>
          :<button className="btn btn-secondary" onClick={()=>setEd(true)}><I n="pencil" s={15}/>Edit record</button>}
        <button className="btn btn-ghost btn-icon" onClick={tryClose} aria-label="Close"><I n="x"/></button>
      </div>
    </div>
    {warn&&<div className="drawerwarn"><span>Discard the {changed().length} unsaved change{changed().length===1?"":"s"}?</span>
      <button className="btn btn-secondary" onClick={()=>setWarn(false)}>Keep editing</button>
      <button className="btn btn-primary" onClick={()=>{cancel();close()}}>Discard &amp; close</button></div>}

    <div className="drawer-in">
      {ed?<Fld label="Project name" wide><input className="input bigin" value={f.name} onChange={e=>set("name",e.target.value)}/></Fld>
        :<h3 className="drawertitle">{p.name}</h3>}
      <div className="drawermeta"><Health v={isCommitted(p)?healthOf(p):stateOf(p)}/><Prio v={p.priority}/>
        {isCarryYear(p)&&<span className="carrypill in">Planned {portfolioYearOf(p)} · carried in</span>}
        {carriesOut(p)&&<span className="carrypill">Carries into {targetYearOf(p)}</span>}
        {isBlocked(p)&&<span className="blockpill"><i className="dot h-atrisk"></i>Blocked · {p.blocker}</span>}
        <span className="count" style={{whiteSpace:"nowrap"}}>{dem?`${p.demandStage} · ${p.type}`:`${p.phase} · ${p.pct}%`}</span></div>

      <div className="fgrid">
        <Fld label="Target / objective" wide>{ed?<Txt v={f.target} set={v=>set("target",v)}/>:<div className="ro rolead">{p.target||"—"}</div>}</Fld>
        <Fld label="Description" wide>{ed?<textarea className="input th" rows={3} value={f.desc} onChange={e=>set("desc",e.target.value)} placeholder="รายละเอียดโครงการ…"/>:<div className="ro th">{p.desc||"—"}</div>}</Fld>
      </div>

      <div className="fsec">Ownership</div>
      <div className="fgrid">
        <Fld label="Function">{ed?<Sel v={f.bu} set={v=>set("bu",v)} opts={BUS}/>:<div className="ro">{p.bu}</div>}</Fld>
        <Fld label="Function owner">{ed?<Txt v={f.requester} set={v=>set("requester",v)}/>:<div className="ro">{p.requester||"—"}</div>}</Fld>
        <Fld label="IT team">{ed?<Sel v={f.team} set={v=>set("team",v)} opts={TEAMS}/>:<div className="ro">{p.team}</div>}</Fld>
        <Fld label="IT owner">{ed?<Sel v={f.owner} set={v=>set("owner",v)} opts={OWNERS}/>:<div className="ro">{p.owner}</div>}</Fld>
        <Fld label="System / app">{ed?<Txt v={f.app} set={v=>set("app",v)}/>:<div className="ro">{p.app}</div>}</Fld>
      </div>

      <div className="fsec">Classification</div>
      <div className="fgrid">
        <Fld label="Type">{ed?<Sel v={f.type} set={v=>set("type",v)} opts={TYPES}/>:<div className="ro">{p.type}</div>}</Fld>
        <Fld label="Scale">{ed?<div className="seg">{SCALES.map(s=><label className="seg-opt" key={s}><input type="radio" name="dscale" checked={f.scale===s} onChange={()=>set("scale",s)}/>{s}</label>)}</div>:<div className="ro">{SCALE_LABEL[p.scale]||p.scale}</div>}</Fld>
        <Fld label="CMG priority">{ed?<Sel v={f.priority} set={v=>set("priority",v)} opts={PRIOS}/>:<div className="ro">{p.priority}</div>}</Fld>
        <Fld label="Function / IT priority">{ed?<div className="pedit-row"><Txt v={f.funcPriority} set={v=>set("funcPriority",v)}/><Txt v={f.itPriority} set={v=>set("itPriority",v)}/></div>:<div className="ro">{p.funcPriority} · {p.itPriority}</div>}</Fld>
        <Fld label="Group direction / control">{ed?<div className="seg"><label className="seg-opt"><input type="radio" name="dgrp" checked={!f.groupDirection} onChange={()=>set("groupDirection",false)}/>N</label><label className="seg-opt"><input type="radio" name="dgrp" checked={!!f.groupDirection} onChange={()=>set("groupDirection",true)}/>Y</label></div>:<div className="ro">{p.groupDirection?"Y":"N"}</div>}</Fld>
      </div>

      <div className="fsec">Status &amp; timeline</div>
      <div className="fgrid">
        {dem&&<Fld label="Demand stage">{ed?<Sel v={f.demandStage} set={v=>set("demandStage",v)} opts={DEMAND_STAGES.filter(s=>s!=="Approved")}/>:<div className="ro">{p.demandStage}</div>}</Fld>}
        <Fld label="Status" hint={ed?"One field for the whole lifecycle, including cancelled and postponed":undefined}>
          {ed?<Sel v={f.phase} set={v=>set("phase",v)} opts={dem?["Not-Started","Postponed","Cancelled"]:STATUSES}/>:<div className="ro">{p.phase}</div>}</Fld>
        <Fld label="Health" hint={ed?"Derived from the target date and blockers — not entered":undefined}>
          <div className="ro"><Health v={isCommitted(p)?healthOf(p):stateOf(p)}/></div></Fld>
        <Fld label="Start">{ed?<input className="input" type="date" value={f.start} onChange={e=>set("start",e.target.value)}/>:<div className="ro">{fmtMonth(p.start)}</div>}</Fld>
        <Fld label="Target completion" hint={ed&&targetYearOf(f)>activeYear()?"Beyond "+activeYear()+" — this record counts as carrying over":undefined}>{ed?<input className="input" type="date" value={f.golive} onChange={e=>set("golive",e.target.value)}/>:<div className="ro">{fmtMonth(p.golive)}</div>}</Fld>
        <Fld label="Target year">{<div className="ro">{targetYearOf(p)}{carriesOut(p)?<span className="carrypill">Carries into {targetYearOf(p)}</span>:null}</div>}</Fld>
        {!dem&&<Fld label="Progress" wide>{ed?<div className="pctrow"><input type="range" min="0" max="100" value={f.pct} onChange={e=>set("pct",+e.target.value)}/><input className="input pctnum" inputMode="numeric" value={f.pct} onChange={e=>set("pct",Math.max(0,Math.min(100,money(e.target.value))))}/><span>%</span></div>
          :<div className="ro" style={{display:"flex",alignItems:"center",gap:10}}><Meter v={p.pct}/>{p.pct}%</div>}</Fld>}
      </div>

      {!ro&&<React.Fragment>
        <div className="fsec">Budget &amp; benefit</div>
        <div className="fgrid">
          <Fld label="Planned budget (in VAT)">{ed?<Money v={f.estBudget} set={v=>set("estBudget",v)}/>:<div className="ro">{fmtTHB(p.estBudget)}</div>}</Fld>
          <Fld label="Approved budget (in VAT)">{ed?<Money v={f.approvedBudget} set={v=>set("approvedBudget",v)}/>:<div className="ro">{fmtTHB(p.approvedBudget)}</div>}</Fld>
          <Fld label="Actual to date">{ed?<Money v={f.spent} set={v=>set("spent",v)}/>:<div className="ro" style={{color:p.spent>p.budget&&p.budget?"var(--color-accent)":undefined}}>{fmtTHB(p.spent)}</div>}</Fld>
          <Fld label="Sales benefit" hint="Leave empty for TBC">{ed?<Money v={f.salesBenefit} set={v=>set("salesBenefit",v)}/>:<div className="ro">{p.salesBenefit>0?fmtTHB(p.salesBenefit):<span className="count">To be confirmed</span>}</div>}</Fld>
          <Fld label="OPEX saving / year" hint="Leave empty for TBC">{ed?<Money v={f.costBenefit} set={v=>set("costBenefit",v)}/>:<div className="ro">{p.costBenefit>0?fmtTHB(p.costBenefit):<span className="count">To be confirmed</span>}</div>}</Fld>
          <Fld label="Budget ledger">{<div className="ro">{dem?"—":(p.ledger||band.ledger)}</div>}</Fld>
        </div>
      </React.Fragment>}

      <Collab p={p} f={f} ed={ed} set={set} patch={patch} ro={ro}/>

      <div className="fsec">Governance</div>
      <div className="govbox">
        <div><b>{band.reqType}</b> · {band.band}</div>
        <div className="count">{band.approvers.join(" · ")} — {band.forum} · {band.cadence}</div>
        <div className="count">Document: {band.doc}{ed&&f.estBudget!==p.estBudget?" · route recalculated from the new budget":""}</div>
      </div>

      {!ro&&!ed&&<div className="quickrow">
        {dem?<React.Fragment>
          <button className="btn btn-primary" onClick={()=>{approve(p.id);close()}}>Approve budget &amp; open project</button>
          <Sel v={p.demandStage} set={v=>patch(p.id,{demandStage:v},"Demand stage set to "+v)} opts={DEMAND_STAGES.filter(s=>s!=="Approved")}/>
          <button className="btn btn-secondary" onClick={()=>{patch(p.id,{phase:"Cancelled"},"Demand cancelled");close()}}>Cancel demand</button>
          <button className="btn btn-secondary" onClick={()=>{patch(p.id,{phase:"Postponed"},"Demand postponed to "+(activeYear()+1));close()}}>Postpone to {activeYear()+1}</button>
        </React.Fragment>:<React.Fragment>
          <Sel v={p.phase} set={v=>patch(p.id,{phase:v,pct:PHASE_PCT[v]},"Status set to "+v)} opts={STATUSES}/>
        </React.Fragment>}
      </div>}
      {ro&&<div className="count" style={{margin:"var(--space-4) 0"}}>Read-only view — contact the IT project office to change this record.</div>}

      <div className="fsec">Activity · updated {fmtDate(p.updated)}</div>
      <div className="log">{p.log.slice(0,10).map((e,i)=><div className="e" key={i}><i className="dot h-ontrack" style={{marginTop:6}}></i><div className="r"><time>{e.d} · {e.by}</time>{e.t}</div></div>)}</div>
    </div>
  </div></div>;
}
Object.assign(window,{Drawer});
