/* Financial page — the money view, tracked separately from delivery.
   Every figure comes from the three distinct workbook columns; planned, approved and
   actual are never merged, and the page says out loud where a total is incomplete. */
const FIN_TABS=[["function","By function"],["team","By IT team"],["owner","By IT owner"],["state","By portfolio state"]];
const finRatio=(a,b)=>b?Math.round(a/b*100):0;
/* The workbook records an unquantified benefit as "TBC" or "-", both of which land as
   zero here — so a row with no positive figure on either line is simply not yet costed. */
const unquantified=p=>!(p.salesBenefit>0)&&!(p.costBenefit>0);

function FinBar({parts,total}){
  return <span className="finbar">{parts.filter(p=>p.v>0).map(p=><i key={p.k} className={"fb-"+p.k} style={{width:(total?p.v/total*100:0)+"%"}} title={p.label+" "+fmtTHB(p.v)}></i>)}</span>;
}
function Financial({uni,open,ro}){
  const [by,setBy]=useState("function");
  const [sort,setSort]=useState({k:"planned",dir:-1});
  const Y=activeYear(),YL=yearLabel();
  const P=useMemo(()=>buildPortfolio(uni),[uni]);
  const B=P.bud;
  const sum=(g,f)=>g.reduce((s,p)=>s+(f(p)||0),0);
  const cell=g=>({n:g.length,planned:sum(g,p=>p.estBudget),approved:sum(g,p=>p.approvedBudget),
    actual:sum(g,p=>p.spent),benefit:sum(g,p=>(p.salesBenefit||0)+(p.costBenefit||0)),
    noApproval:g.filter(p=>isCommitted(p)&&!(p.approvedBudget>0)).length});
  const groups=useMemo(()=>{
    const keyer=by==="state"?stateOf:(p=>p[by==="function"?"bu":by]);
    const keys=[...new Set(uni.map(keyer))].filter(Boolean);
    return keys.map(k=>({k,...cell(uni.filter(p=>keyer(p)===k))}))
      .sort((a,b)=>((a[sort.k]<b[sort.k]?-1:a[sort.k]>b[sort.k]?1:0))*sort.dir);
  },[uni,by,sort]);
  const tot=cell(uni);
  const committedRows=P.committed;
  /* Where the money actually sits: approved and spent against the work in flight. */
  const over=committedRows.filter(p=>p.approvedBudget>0&&p.spent>p.approvedBudget);
  const big=[...committedRows].filter(p=>p.estBudget>0||p.approvedBudget>0)
    .sort((a,b)=>(b.approvedBudget||b.estBudget)-(a.approvedBudget||a.estBudget)).slice(0,12);
  const th=(k,label,cls)=><th key={k} className={cls} onClick={()=>setSort(s=>({k,dir:s.k===k&&s.dir===-1?1:-1}))}>{label}{sort.k===k?(sort.dir===-1?" ↓":" ↑"):""}</th>;

  return <div>
    <div className="grid kpis kpis4" style={{"--n":4}}>
      <div className="kpi"><div className="l">{YL==="all years"?"Planned budget":Y+" planned budget"}</div><div className="n">{fmtTHB(B.planned2026)}</div><div className="d dim">Costed demand for this year</div>
        <div className="kbreak"><span>Carry from earlier years <b>{fmtTHB(B.carry2025)}</b></span></div></div>
      <div className="kpi"><div className="l">Total planned envelope</div><div className="n">{fmtTHB(B.plannedAll)}</div><div className="d dim">2026 planned + carry — not an approval</div>
        <div className="kbreak"><span>{P.total} row{P.total===1?"":"s"} in view</span></div></div>
      <div className="kpi kpi-lead"><div className="l">Approved budget</div><div className="n lead"><b>{fmtTHB(B.approved)}</b></div>
        <div className="d"><b className="pctbig">{finRatio(B.approved,B.plannedAll)}%</b> of the planned envelope</div>
        <div className="leadbar"><i style={{width:Math.min(100,finRatio(B.approved,B.plannedAll))+"%"}}></i></div>
        <div className="kbreak"><span><b>{B.approvedN}</b> of {P.total} row{P.total===1?"":"s"} carry a figure</span></div></div>
      <div className="kpi"><div className="l">Actual spend</div><div className="n">{fmtTHB(B.actual)}</div><div className="d dim">Recorded to date</div>
        <div className="kbreak"><span>{finRatio(B.actual,B.approved)}% of approved</span>{over.length?<span className="overflag">{over.length} over budget</span>:null}</div></div>
    </div>

    {B.committedNoApproval>0&&<div className="reconnote">{B.committedNoApproval} of the {committedRows.length} committed projects have no approved budget in the master workbook. The approved total is a floor, not the full commitment — fill the PROJECT APPROVED BUDGET column to close the gap.</div>}

    <div className="grid two">
      <Panel title="Planned → approved → actual" right={<span className="count">whole portfolio in view</span>}>
        <table className="table budtbl"><tbody>
          <tr><td><b>{YL==="all years"?"Planned budget":Y+" planned budget"}</b><div className="pcode">{YL==="all years"?"Every row":"Rows planned in "+Y}</div></td><td className="num fig sm">{fmtTHB(B.planned2026)}</td><td className="num dim" style={{width:64}}>{finRatio(B.planned2026,B.plannedAll)}%</td></tr>
          <tr><td><b>Carry budget from earlier years</b><div className="pcode">{B.carryN} row{B.carryN===1?"":"s"} planned in {B.carryFromYears.join(" / ")||"an earlier year"}</div></td><td className="num fig sm">{fmtTHB(B.carry2025)}</td><td className="num dim">{finRatio(B.carry2025,B.plannedAll)}%</td></tr>
          <tr className="budtot"><td><b>Total planned envelope</b></td><td className="num fig sm">{fmtTHB(B.plannedAll)}</td><td className="num dim">100%</td></tr>
          <tr className="budgap"><td><b>Approved budget</b><div className="pcode">PROJECT APPROVED BUDGET column</div></td><td className="num fig">{fmtTHB(B.approved)}</td><td className="num dim">{finRatio(B.approved,B.plannedAll)}%</td></tr>
          <tr><td><b>Actual spend to date</b></td><td className="num fig sm">{fmtTHB(B.actual)}</td><td className="num dim">{finRatio(B.actual,B.plannedAll)}%</td></tr>
          <tr><td><b>Remaining against approved</b><div className="pcode">Approved less actual</div></td><td className="num fig sm">{fmtTHB(Math.max(0,B.approved-B.actual))}</td><td className="num dim">{finRatio(Math.max(0,B.approved-B.actual),B.approved)}%</td></tr>
        </tbody></table>
      </Panel>
      <Panel title="Benefit case" right={<span className="count">committed work only</span>}>
        <div className="finrow finrow2">
          <div className="fincell"><div className="l">Annual benefit</div><div className="fig">{fmtTHB(P.fin.sales+P.fin.opex)}</div>
            <div className="count">Sales {fmtTHB(P.fin.sales)} · OPEX saving {fmtTHB(P.fin.opex)}</div></div>
          <div className="fincell"><div className="l">Benefit / approved budget</div><div className="fig">{P.fin.approved?((P.fin.sales+P.fin.opex)/P.fin.approved).toFixed(2)+"x":"—"}</div>
            <div className="count">Against {fmtTHB(P.fin.approved)} approved on committed work</div></div>
        </div>
        <div className="reconbar"><b>{uni.filter(unquantified).length} of {P.total}</b> rows in view carry no benefit figure yet — the workbook marks them TBC. This total is a floor, not the full case.</div>
      </Panel>
    </div>

    <Panel title="Budget tracking" right={<div className="chipset">{FIN_TABS.map(([k,l])=><button key={k} className="chip" aria-pressed={by===k} onClick={()=>setBy(k)}>{l}</button>)}</div>}>
      <div className="tablewrap flat"><table className="table fintbl">
        <thead><tr>
          {th("k",FIN_TABS.find(t=>t[0]===by)[1].replace("By ",""))}
          {th("n","Rows","num")}
          <th style={{width:"18%"}}>Planned → approved → actual</th>
          {th("planned","Planned","num")}
          {th("approved","Approved","num")}
          {th("actual","Actual","num")}
          {th("benefit","Stated benefit","num")}
        </tr></thead>
        <tbody>{groups.map(g=><tr key={g.k}>
          <td className="fnname">{g.k}{g.noApproval?<div className="pcode">{g.noApproval} committed without approval</div>:null}</td>
          <td className="num">{g.n}</td>
          <td><FinBar total={Math.max(g.planned,g.approved,g.actual)} parts={[{k:"plan",v:g.planned,label:"Planned"},{k:"appr",v:g.approved,label:"Approved"},{k:"act",v:g.actual,label:"Actual"}]}/></td>
          <td className="num">{fmtTHB(g.planned)}</td>
          <td className="num" style={{fontWeight:700}}>{fmtTHB(g.approved)}</td>
          <td className="num">{fmtTHB(g.actual)}</td>
          <td className="num dim">{fmtTHB(g.benefit)}</td>
        </tr>)}</tbody>
        <tfoot><tr className="fintot"><td>Total</td><td className="num">{tot.n}</td><td></td>
          <td className="num">{fmtTHB(tot.planned)}</td><td className="num">{fmtTHB(tot.approved)}</td>
          <td className="num">{fmtTHB(tot.actual)}</td><td className="num">{fmtTHB(tot.benefit)}</td></tr></tfoot>
      </table></div>
    </Panel>

    <div className="grid two">
      <Panel title="Largest committed projects" right={<span className="count">by approved, then planned</span>}>
        <table className="table fintbl"><thead><tr><th>Project</th><th className="num">Planned</th><th className="num">Approved</th><th className="num">Actual</th></tr></thead>
          <tbody>{big.map(p=><tr key={p.id} onClick={()=>open(p.id)}>
            <td><div className="pname">{p.name}</div><div className="pcode">{p.code} · {p.bu} · {p.phase}</div></td>
            <td className="num">{fmtTHB(p.estBudget)}</td>
            <td className="num" style={{fontWeight:700}}>{p.approvedBudget?fmtTHB(p.approvedBudget):<span className="count">not approved</span>}</td>
            <td className="num" style={{color:p.approvedBudget&&p.spent>p.approvedBudget?"var(--color-accent)":undefined}}>{fmtTHB(p.spent)}</td></tr>)}</tbody></table>
        {!big.length&&<div className="count">No committed project carries a budget figure in this filter.</div>}
      </Panel>
      <Panel title="Needs finance attention">
        <div className="insights">
          <div className="ins"><span>Committed without approved budget</span><b>{B.committedNoApproval}</b></div>
          <div className="ins"><span>Actual over approved</span><b>{over.length}</b></div>
          <div className="ins"><span>Benefit not yet quantified</span><b>{uni.filter(unquantified).length}</b></div>
          <div className="ins"><span>Committed without a benefit figure</span><b>{committedRows.filter(unquantified).length}</b></div>
          <div className="ins"><span>Planned budget still in demand</span><b>{fmtTHB(sum(P.stillDemand,p=>p.estBudget))}</b></div>
          <div className="ins"><span>Planned budget cancelled</span><b>{fmtTHB(sum(P.cancelled,p=>p.estBudget))}</b></div>
          <div className="ins"><span>Planned budget postponed</span><b>{fmtTHB(sum(P.postponed,p=>p.estBudget))}</b></div>
        </div>
        {over.length>0&&<table className="table attn"><tbody>{over.slice(0,5).map(p=>
          <tr key={p.id} onClick={()=>open(p.id)}><td><div className="pname">{p.name}</div><div className="pcode">{p.code} · approved {fmtTHB(p.approvedBudget)}</div></td>
            <td className="num" style={{color:"var(--color-accent)",fontWeight:700}}>{fmtTHB(p.spent)}</td></tr>)}</tbody></table>}
      </Panel>
    </div>
  </div>;
}
Object.assign(window,{Financial});
