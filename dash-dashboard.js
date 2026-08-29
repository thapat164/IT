/* Dashboard — 2026 delivery execution and remaining workload.
   Every number is derived from the filtered universe passed in as `uni` (search /
   function / owner / team / origin / scale / priority), so the KPI set always reconciles. */
function Donut({segs,total,label,size=192,thick=26}){
  const r=(size-thick)/2,c=2*Math.PI*r;let acc=0;
  return <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={label}>
    <g transform={`rotate(-90 ${size/2} ${size/2})`}>
      <circle cx={size/2} cy={size/2} r={r} fill="none" stroke="var(--color-neutral-200)" strokeWidth={thick}/>
      {segs.filter(s=>s.n>0).map(s=>{const len=total?s.n/total*c:0,off=acc;acc+=len;
        return <circle key={s.k} cx={size/2} cy={size/2} r={r} fill="none" stroke={s.color} strokeWidth={thick}
          strokeDasharray={`${len} ${c-len}`} strokeDashoffset={-off}/>})}
    </g>
    <text x="50%" y="49%" textAnchor="middle" style={{fontFamily:"var(--font-heading)",fontWeight:800,fontSize:38,fill:"var(--color-text)"}}>{total}</text>
    <text x="50%" y="63%" textAnchor="middle" style={{fontSize:11,fontWeight:600,letterSpacing:".1em",textTransform:"uppercase",fill:"var(--color-neutral-600)"}}>{label}</text>
  </svg>;
}
const DELIVERY_COLOR={"Delivered / Go-Live":"var(--color-text)","In Progress":"var(--color-accent)","Not Started":"var(--color-neutral-400)"};
const HEALTH_COLOR={"On Track":"#1f7a52","At Risk":"#c9820a","Overdue":"var(--color-accent)"};

function Dashboard({uni,open,ro,masked}){
  const P=useMemo(()=>buildPortfolio(uni),[uni]);
  const committed=P.committed.length,delivered=P.delivered.length,remaining=P.active.length;
  const movedOut=P.cancelled.length+P.postponed.length;
  const delivery=DELIVERY.map(k=>({k,color:DELIVERY_COLOR[k],n:k==="Delivered / Go-Live"?delivered:k==="In Progress"?P.inProgress.length:P.notStarted.length}));
  const health=P.health.map(h=>({...h,color:HEALTH_COLOR[h.k]}));
  const dmd=useMemo(()=>{const g=BUS.map(b=>({k:b,n:P.stillDemand.filter(p=>p.bu===b).length})).filter(d=>d.n).sort((a,b)=>b.n-a.n);
    if(g.length<=7)return g;const top=g.slice(0,7);return [...top,{k:"OTHERS",n:g.slice(7).reduce((s,d)=>s+d.n,0)}]},[P]);
  const maxD=Math.max(1,...dmd.map(d=>d.n)),totD=P.stillDemand.length;
  const pctOf=(n,t)=>t?Math.round(n/t*100)+"%":"0%";
  const Y=activeYear(),NEXT=Y+1,YL=yearLabel();
  const f=P.fin,B=P.bud,ratio=f.approved?((f.sales+f.opex)/f.approved).toFixed(2):"—";
  const overdue=P.health.find(h=>h.k==="Overdue").n,atRisk=P.health.find(h=>h.k==="At Risk").n;

  return <div>
    {masked&&<div className="reconnote">Status, flag and demand-stage filters are ignored by the KPI row so the portfolio still reconciles — they apply to the project and demand lists.</div>}
    <div className="grid kpis kpis6" style={{"--n":6}}>
      <div className="kpi"><div className="l">Total portfolio</div><div className="n">{P.total}</div><div className="d dim">Total demand universe</div>
        <div className="kbreak"><span>Plan <b>{P.plan}</b></span><span>Unplanned <b>{P.unplan}</b></span></div></div>
      <div className="kpi"><div className="l">Committed for {YL}</div><div className="n">{committed}</div><div className="d dim">Approved to deliver this year</div>
        <div className="kbreak"><span>{YL} delivery scope</span></div></div>
      <div className="kpi kpi-lead"><div className="l">{YL} delivery progress</div>
        <div className="n lead"><b>{delivered}</b><em>/ {committed}</em></div>
        <div className="d"><b className="pctbig">{P.pct}%</b> Complete</div>
        <div className="leadbar"><i style={{width:P.pct+"%"}}></i></div>
        <div className="kbreak"><span><b>{remaining}</b> remaining</span></div></div>
      <div className="kpi"><div className="l">Remaining to deliver</div><div className="n">{remaining}</div><div className="d dim">Still to finish in {YL}</div>
        <div className="kbreak"><span>In progress <b>{P.inProgress.length}</b></span><span>Not started <b>{P.notStarted.length}</b></span></div></div>
      <div className="kpi"><div className="l">Still in demand</div><div className="n">{P.stillDemand.length}</div><div className="d dim">Awaiting decision</div>
        <div className="kbreak"><span>Plan <b>{P.demandPlan}</b></span><span>Unplanned <b>{P.demandUnplan}</b></span></div></div>
      <div className="kpi"><div className="l">Moved out of {YL}</div><div className="n">{movedOut}</div><div className="d dim">Outside the delivery target</div>
        <div className="kbreak"><span>Cancelled <b>{P.cancelled.length}</b></span><span>Postponed to {P.postponedTo.join(" / ")||NEXT} <b>{P.postponed.length}</b></span></div></div>
    </div>

    <div className="grid three">
      <Panel title={"Committed for "+YL+" — delivery status"} right={<span className="count">{committed} projects</span>}>
        <div className="donutrow">
          <Donut segs={delivery} total={committed} label="Projects"/>
          <div className="legend">{delivery.map(d=><div className="lgrow" key={d.k}><i style={{background:d.color}}></i><span className="lgk">{d.k}</span><b>{d.n}</b><span className="lgp">{pctOf(d.n,committed)}</span></div>)}</div>
        </div>
        <div className="reconbar">{YL} delivery target = <b>{committed}</b> &nbsp;(delivered + in progress + not started)</div>
      </Panel>
      <Panel title="Active project health" right={<span className="count">{remaining} active</span>}>
        <div className="donutrow">
          <Donut segs={health} total={remaining} label="Active"/>
          <div className="legend">{health.map(d=><div className="lgrow" key={d.k}><i style={{background:d.color}}></i><span className="lgk">{d.k}</span><b>{d.n}</b><span className="lgp">{pctOf(d.n,remaining)}</span></div>)}</div>
        </div>
        <div className="reconbar">Active = in progress + not started. Health is a separate dimension from delivery status.</div>
      </Panel>
      <Panel title="Demand by function" right={<span className="count">still in demand only · {totD} items</span>}>
        <table className="table dmdtbl"><thead><tr><th>Function</th><th style={{width:"38%"}}></th><th className="num">Demand</th><th className="num">% of demand</th></tr></thead>
          <tbody>{dmd.map(d=><tr key={d.k}><td className="fnname">{d.k}</td>
            <td><span className="bartrack flat"><i className="barfill" style={{width:(d.n/maxD*100)+"%"}}></i></span></td>
            <td className="num">{d.n}</td><td className="num dim">{pctOf(d.n,totD)}</td></tr>)}</tbody></table>
        {!totD&&<div className="count">No demand items in this filter.</div>}
      </Panel>
    </div>

    <div className="grid three">
      <Panel title="Financial summary" right={<span className="count">full detail on the Financial page</span>}>
        <table className="table budtbl"><tbody>
          <tr><td><b>{YL==="all years"?"Planned budget":Y+" planned budget"}</b><div className="pcode">{YL==="all years"?"Every row's planned cost":"Rows planned in "+Y+" (PLAN / UNPLAN "+Y+") — the demand as costed"}</div></td><td className="num fig sm">{fmtTHB(B.planned2026)}</td></tr>
          <tr><td><b>Carry budget from earlier years</b><div className="pcode">{B.carryN} project{B.carryN===1?"":"s"} planned in {B.carryFromYears.join(" / ")||"an earlier year"}, still being delivered</div></td><td className="num fig sm">{fmtTHB(B.carry2025)}</td></tr>
          <tr className="budtot"><td><b>Total planned envelope</b><div className="pcode">{YL==="all years"?"Every planned figure":Y+" planned + carry"} — not an approval</div></td><td className="num fig sm">{fmtTHB(B.plannedAll)}</td></tr>
          <tr className="budgap"><td><b>Approved budget</b><div className="pcode">PROJECT APPROVED BUDGET column · {B.approvedN} of {P.total} rows carry a figure</div></td><td className="num fig">{fmtTHB(B.approved)}</td></tr>
          <tr><td><b>Actual spend to date</b><div className="pcode">Recorded against approved projects</div></td><td className="num fig sm">{fmtTHB(B.actual)}</td></tr>
        </tbody></table>
        {B.committedNoApproval>0&&<div className="reconbar">{B.committedNoApproval} of the {committed} committed projects have no approved budget recorded in the master — approved total reads low until finance fills the column.</div>}
      </Panel>
      <Panel title={"Benefit case — committed for "+YL}>
        <div className="finrow">
          <div className="fincell"><div className="l">Annual benefit</div><div className="fig">{fmtTHB(f.sales+f.opex)}</div><div className="count">Sales benefit {fmtTHB(f.sales)} · OPEX saving {fmtTHB(f.opex)}</div></div>
          <div className="fincell"><div className="l">Benefit / approved budget</div><div className="fig">{ratio}{ratio!=="—"&&"x"}</div><div className="count">Against {fmtTHB(f.approved)} approved on committed work</div></div>
          <div className="fincell"><div className="l">Committed planned budget</div><div className="fig">{fmtTHB(f.requested)}</div><div className="count">Planned cost of the {committed} committed projects</div></div>
        </div>
      </Panel>
    </div>
    <div className="grid two">
      <Panel title="Other portfolio insights">
        <div className="insights">
          <div className="ins"><span>Delivered year to date</span><b>{delivered}</b></div>
          <div className="ins"><span>Average delivery progress</span><b>{P.avgPct}%</b></div>
          <div className="ins"><span>At risk projects</span><b>{atRisk}</b></div>
          <div className="ins"><span>Overdue projects</span><b>{overdue}</b></div>
          <div className="ins"><span>Cancelled year to date</span><b>{P.cancelled.length}</b></div>
          <div className="ins"><span>Not finishing in {YL}</span><b>{P.carryOut.length}</b></div>
          <div className="ins"><span>TOP 5 / TOP 10 still to deliver</span><b>{P.active.filter(p=>p.priority!=="N/A").length}</b></div>
        </div>
        {(overdue+atRisk)>0&&<table className="table attn"><tbody>{[...P.active].filter(p=>healthOf(p)!=="On Track").sort((a,b)=>a.golive<b.golive?-1:1).slice(0,5).map(p=>
          <tr key={p.id} onClick={()=>open(p.id)}><td><div className="pname">{p.name}</div><div className="pcode">{p.code} · {p.bu} · {p.owner}</div></td>
            <td style={{width:96}}><span className="hpill" style={{color:HEALTH_COLOR[healthOf(p)]}}>{healthOf(p)}</span></td>
            <td className="num" style={{width:88}}>{fmtMonth(p.golive)}</td></tr>)}</tbody></table>}
      </Panel>
    </div>
    {!P.reconciles&&<div className="reconnote warn">Reconciliation check failed — committed + demand + cancelled + postponed ≠ total portfolio.</div>}
  </div>;
}
Object.assign(window,{Dashboard,Donut});
