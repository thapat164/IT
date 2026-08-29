/* Views: Table, Board, Timeline, Reports — on the 2026 project master */
const COLS=[["name","Project",1],["bu","Function",0],["requester","Function owner",0],["owner","IT owner",0],["team","IT team",0],["phase","Status",0],["health","Health",0],["priority","CMG prio",0],["scale","Scale",0],["type","Type",0],["pct","Progress",0],["golive","Target",0],["estBudget","Planned",0],["budget","Approved",0],["spent","Actual",0]];
/* Status summary above the list: the same rows, counted by the single lifecycle field,
   so what the strip says and what the table shows can never disagree. Clicking a band
   filters the list to it. */
const STATUS_TONE={"Not-Started":"var(--color-neutral-400)","In-Progress":"var(--color-accent)","Go-Live":"var(--color-text)","Postponed":"var(--color-neutral-600)","Cancelled":"var(--color-neutral-500,var(--color-neutral-600))"};
function StatusStrip({rows,pick,active}){
  const bands=STATUSES.map(s=>({s,items:rows.filter(p=>p.phase===s)}));
  const tot=rows.length||1;
  const live=rows.filter(p=>p.phase==="In-Progress"||p.phase==="Not-Started");
  const late=live.filter(p=>healthOf(p)==="Overdue").length;
  const risk=live.filter(p=>healthOf(p)==="At Risk").length;
  const avg=live.length?Math.round(live.reduce((s,p)=>s+(p.pct||0),0)/live.length):0;
  return <div className="statstrip">
    <div className="ssbar" role="img" aria-label="Projects by status">
      {bands.filter(b=>b.items.length).map(b=><i key={b.s} style={{width:(b.items.length/tot*100)+"%",background:STATUS_TONE[b.s]}} title={b.s+" "+b.items.length}></i>)}
    </div>
    <div className="sscells">
      {bands.map(b=><button key={b.s} className={"sscell"+(active===b.s?" on":"")+(b.items.length?"":" nil")}
        onClick={()=>pick(active===b.s?"All":b.s)} aria-pressed={active===b.s}>
        <span className="ssk"><i style={{background:STATUS_TONE[b.s]}}></i>{b.s}</span>
        <b>{b.items.length}</b>
        <span className="ssp">{Math.round(b.items.length/tot*100)}%</span>
      </button>)}
      <div className="sscell ssnote">
        <span className="ssk">Of the {live.length} still running</span>
        <div className="ssrun"><span>{avg}% avg progress</span>{risk?<span className="ssrisk">{risk} at risk</span>:null}{late?<span className="sslate">{late} overdue</span>:null}</div>
      </div>
    </div>
  </div>;
}
function Table({list,open,patch,sort,setSort,ro,all,phase,setPhase}){
  const th=k=><th key={k} onClick={()=>setSort(s=>({k,dir:s.k===k&&s.dir===1?-1:1}))}>{COLS.find(c=>c[0]===k)[1]}{sort.k===k?(sort.dir===1?" ↑":" ↓"):""}</th>;
  return <React.Fragment>
  {all&&<StatusStrip rows={all} pick={setPhase} active={phase}/>}
  <div className="tablewrap"><table className="table">
    <thead><tr>{["name","bu","owner","team","phase","health","priority","scale","pct","golive"].concat(ro?[]:["estBudget","budget","spent"]).map(th)}{!ro&&<th style={{width:56,cursor:"default"}}>Edit</th>}</tr></thead>
    <tbody>{!list.length&&<tr className="norows"><td colSpan={ro?11:15}>
      <b>No project matches the current filters.</b>
      <span className="count">A record planned in an earlier year only appears when <b>+ carried in</b> is on in the topbar, or under <b>Year · All</b>.</span></td></tr>}
    {list.map(p=><tr key={p.id} onClick={()=>open(p.id)}>
      <td style={{minWidth:280}}><div className="pname">{p.name}</div><div className="pcode">{p.code} · {p.app} · {p.type}</div></td>
      <td style={{fontSize:11,letterSpacing:".04em",whiteSpace:"nowrap"}}>{p.bu}<div className="pcode">{p.requester}</div></td>
      <td style={{whiteSpace:"nowrap"}}>{p.owner}</td>
      <td style={{whiteSpace:"nowrap",fontSize:11,letterSpacing:".04em"}}>{p.team}</td>
      <td style={{whiteSpace:"nowrap"}}>{p.phase}</td>
      <td><Health v={isCommitted(p)?healthOf(p):stateOf(p)}/></td>
      <td><Prio v={p.priority}/></td>
      <td className="prio prio-medium" style={{textAlign:"center"}}>{p.scale}</td>
      <td style={{whiteSpace:"nowrap"}}><span style={{display:"inline-flex",alignItems:"center",gap:8}}><Meter v={p.pct}/>{p.pct}%</span></td>
      <td className="num">{fmtMonth(p.golive)}</td>
      {!ro&&<td className="num">{fmtTHB(p.estBudget)}</td>}
      {!ro&&<td className="num">{fmtTHB(p.approvedBudget)}</td>}
      {!ro&&<td className="num" style={{color:p.spent>p.budget&&p.budget?"var(--color-accent)":undefined}}>{fmtTHB(p.spent)}</td>}
      {!ro&&<td onClick={ev=>ev.stopPropagation()}><button className="btn btn-ghost" onClick={()=>open(p.id,true)} title="Edit this record"><I n="pencil" s={15}/></button></td>}
    </tr>)}</tbody>
  </table>{!list.length&&<div style={{padding:"var(--space-6)",textAlign:"center"}} className="count">No project matches these filters.</div>}</div>
  </React.Fragment>;
}

function Board({list,open,move,ro}){
  const [drag,setDrag]=useState(null),[over,setOver]=useState(null);
  return <div className="board">{STATUSES.map(ph=>{const items=list.filter(p=>p.phase===ph);
    return <Bp className={"col"+(over===ph?" over":"")} key={ph}
      onDragOver={e=>{if(ro)return;e.preventDefault();setOver(ph)}} onDragLeave={()=>setOver(o=>o===ph?null:o)}
      onDrop={e=>{if(ro)return;e.preventDefault();setOver(null);if(drag&&drag.phase!==ph)move(drag.id,ph);setDrag(null)}}>
      <div className="colhead"><b>{ph}</b><span className="count">{items.length}</span></div>
      <div className="collist">{items.map(p=><div key={p.id} className={"pcard"+(drag&&drag.id===p.id?" dragging":"")} draggable={!ro} style={ro?{cursor:"pointer"}:null}
        onDragStart={()=>setDrag({id:p.id,phase:p.phase})} onDragEnd={()=>setDrag(null)} onClick={()=>open(p.id)}>
        <div className="t">{p.name}</div>
        <div className="m"><i className={"dot "+HEALTH_CLASS[isCommitted(p)?healthOf(p):stateOf(p)]}></i><span>{p.bu}</span></div>
        <div className="m"><Meter v={p.pct}/><span>{p.pct}%</span><span className="spacer"></span><Prio v={p.priority}/></div>
        <div className="m">{p.owner} · {p.scale} · {fmtMonth(p.golive)}</div>
      </div>)}
      {!items.length&&<div className="count" style={{padding:"var(--space-2)"}}>{ro?"None":"Drop here"}</div>}</div>
    </Bp>})}</div>;
}

const QN=8;
/* The chart window starts at the active portfolio year, so 2027 work is not squeezed
   off the right edge when that book is on screen. */
const q0=()=>activeYear()*4;
function qIndex(s){const d=new Date(s+"T00:00:00");return d.getFullYear()*4+Math.floor(d.getMonth()/3)+(d.getMonth()%3)/3-q0()}
/* Bars read by state, not by status name alone: finished work is blue, work moving to
   plan is green, work in trouble is amber then red. */
const barToneOf=p=>{
  if(p.phase==="Cancelled")return "cancelled";
  if(p.phase==="Postponed")return "postponed";
  if(p.phase==="Go-Live")return "done";
  const h=healthOf(p);
  return h==="Overdue"?"late":h==="At Risk"?"risk":p.phase==="In-Progress"?"live":"planned";
};
const BAR_LEGEND=[["done","Delivered"],["live","In progress · on track"],["risk","At risk"],["late","Overdue"],["planned","Not started"],["postponed","Postponed"],["cancelled","Cancelled"]];
function Timeline({list,open}){
  const [picked,setPicked]=useState([]);
  const rows=useMemo(()=>[...list].filter(p=>!picked.length||picked.includes(p.phase)).sort((a,b)=>a.start<b.start?-1:1),[list,picked]);
  const today=qIndex("2026-08-26");
  const qs=Array.from({length:QN},(_,i)=>{const t=q0()+i;return "Q"+(t%4+1)+" "+String(Math.floor(t/4)).slice(2)});
  const toggle=s=>setPicked(x=>x.includes(s)?x.filter(y=>y!==s):[...x,s]);
  const tones=useMemo(()=>{const m={};rows.forEach(p=>{const t=barToneOf(p);m[t]=(m[t]||0)+1});return m},[rows]);
  return <React.Fragment>
  <div className="gbarhead">
    <div className="gpick">
      <span className="flabel">Status</span>
      <div className="chipset">{STATUSES.map(s=>{const n=list.filter(p=>p.phase===s).length;
        return <button key={s} className="chip" aria-pressed={picked.includes(s)} disabled={!n} onClick={()=>toggle(s)}>{s}<em>{n}</em></button>})}</div>
      {picked.length?<button className="btn btn-ghost" onClick={()=>setPicked([])}>Show all</button>:null}
    </div>
    <div className="glegend">{BAR_LEGEND.filter(([k])=>tones[k]).map(([k,label])=><span className="glg" key={k}><i className={"gsw t-"+k}></i>{label}<b>{tones[k]}</b></span>)}</div>
  </div>
  <Bp className="gantt"><div className="ghead"><div className="glabel" style={{fontSize:10,letterSpacing:".12em",textTransform:"uppercase"}}>Project · IT owner</div><div className="gqs">{qs.map(q=><div className="gq" key={q}>{q}</div>)}</div></div>
    {rows.map(p=>{const a=Math.max(0,qIndex(p.start)),b=Math.min(QN,qIndex(p.golive));const l=a/QN*100,w=Math.max(1.4,(b-a)/QN*100);
      return <div className="grow" key={p.id}>
        <div className="glabel" onClick={()=>open(p.id)}><div className="pname" style={{fontSize:13,whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{p.name}</div><div className="pcode">{p.code} · {p.owner}</div></div>
        <div className="gtrack" style={{"--qw":(100/QN)+"%"}}>
          <div className="gtoday" style={{left:(today/QN*100)+"%"}}></div>
          <div className={"gbar t-"+barToneOf(p)} style={{left:l+"%",width:w+"%"}} title={`${p.phase} · ${isCommitted(p)?healthOf(p):stateOf(p)} · ${fmtMonth(p.start)} → ${fmtMonth(p.golive)} · ${p.pct}%`} onClick={()=>open(p.id)}><i style={{width:p.pct+"%"}}></i></div>
        </div>
      </div>})}
    {!rows.length&&<div className="count" style={{padding:"var(--space-6)",textAlign:"center"}}>No project matches this status selection.</div>}
  </Bp></React.Fragment>;
}

function Reports({list,demand,exportCsv}){
  const all=[...list,...demand];
  const grp=(keys,key)=>keys.map(k=>{const g=all.filter(p=>p[key]===k);if(!g.length)return null;
    return {k,n:g.length,plan:g.filter(p=>p.type==="PLAN 2026").length,unplan:g.filter(p=>p.type!=="PLAN 2026").length,
      running:g.filter(p=>p.phase==="In-Progress").length,live:g.filter(p=>p.phase==="Go-Live").length,
      planned:g.reduce((s,p)=>s+p.estBudget,0),approved:g.reduce((s,p)=>s+p.approvedBudget,0),actual:g.reduce((s,p)=>s+p.spent,0),
      benefit:g.reduce((s,p)=>s+(p.salesBenefit||0)+(p.costBenefit||0),0)}}).filter(Boolean).sort((a,b)=>b.n-a.n);
  const byFn=grp(BUS,"bu"),byTeam=grp(TEAMS,"team");
  const tot=(rows,k)=>rows.reduce((s,r)=>s+r[k],0);
  const Tbl=({rows,label})=><table className="table"><thead><tr><th>{label}</th><th className="num">Total</th><th className="num">Plan</th><th className="num">Unplan</th><th className="num">In progress</th><th className="num">Live</th><th className="num">Planned budget</th><th className="num">Approved</th><th className="num">Actual</th><th className="num">Stated benefit</th></tr></thead>
    <tbody>{rows.map(r=><tr key={r.k}><td style={{fontSize:12,letterSpacing:".04em"}}>{r.k}</td><td className="num">{r.n}</td><td className="num">{r.plan}</td><td className="num">{r.unplan}</td><td className="num">{r.running}</td><td className="num">{r.live}</td><td className="num">{fmtTHB(r.planned)}</td><td className="num">{fmtTHB(r.approved)}</td><td className="num">{fmtTHB(r.actual)}</td><td className="num">{fmtTHB(r.benefit)}</td></tr>)}
    <tr style={{fontWeight:700}}><td>TOTAL</td><td className="num">{tot(rows,"n")}</td><td className="num">{tot(rows,"plan")}</td><td className="num">{tot(rows,"unplan")}</td><td className="num">{tot(rows,"running")}</td><td className="num">{tot(rows,"live")}</td><td className="num">{fmtTHB(tot(rows,"planned"))}</td><td className="num">{fmtTHB(tot(rows,"approved"))}</td><td className="num">{fmtTHB(tot(rows,"actual"))}</td><td className="num">{fmtTHB(tot(rows,"benefit"))}</td></tr></tbody></table>;
  return <div>
    <Panel title="Portfolio roll-up by function" right={<button className="btn btn-primary" onClick={()=>exportCsv("rollup")}><I n="down" s={15}/>Export CSV</button>}><Tbl rows={byFn} label="Function"/></Panel>
    <Panel title="Load by IT team" right={<button className="btn btn-secondary" onClick={()=>exportCsv("projects")}><I n="down" s={15}/>Export project list</button>}><Tbl rows={byTeam} label="IT team"/></Panel>
    <div className="grid two">
      <Panel title="Delivery by quarter (approved projects)">
        <div className="bars">{Array.from({length:QN},(_,i)=>{const t=q0()+i,q="Q"+(t%4+1)+" "+String(Math.floor(t/4)).slice(2);
          const n=list.filter(p=>quarterOf(p.golive)===q).length;
          const m=Math.max(1,...Array.from({length:QN},(_,j)=>{const u=q0()+j;return list.filter(p=>quarterOf(p.golive)==="Q"+(u%4+1)+" "+String(Math.floor(u/4)).slice(2)).length}));
          return <div className="barrow" key={q}><span>{q}</span><span className="bartrack"><i className="barfill" style={{width:(n/m*100)+"%"}}></i></span><span className="num">{n}</span></div>})}</div>
      </Panel>
      <Panel title="Scale mix">
        <div className="bars">{SCALES.map(s=>{const g=all.filter(p=>p.scale===s);const m=Math.max(1,...SCALES.map(x=>all.filter(p=>p.scale===x).length));
          return <div className="barrow" key={s}><span>{{VL:"Very large",L:"Large",M:"Medium",S:"Small"}[s]}</span><span className="bartrack"><i className="barfill b2" style={{width:(g.length/m*100)+"%"}}></i></span><span className="num">{g.length}</span></div>})}</div>
      </Panel>
    </div>
  </div>;
}
Object.assign(window,{Table,Board,Timeline,Reports,COLS});
