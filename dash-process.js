/* Process — the CMG IT demand-to-delivery governance. Editable by PMO admin; saved locally. */
const PKEY="cmg-process-v1";
const DOCS_D=[["Business Request Form","Microsoft Forms · business submits CR or new project","Step 01"],
["IT Project – Business Request Summary","IT PMO consolidation, prioritisation and approval log","Step 02"],
["CR template / vendor proposal","Change request case","Step 03"],
["Business case / ITC paper","Project case — presented in IT Solution Governance","Step 03–04"],
["IT Business Request & Approval Form","Approval record and status updates","Step 04–06"],
["CMG IT Budget 2026 template","SIR list for CR · IO / CAPEX tracking for projects","Step 05"]];
const FORUMS_D=[["IT Solution Review Meeting","Solution options & man-days · business benefit · CR proposal or ITC paper","Bi-weekly","Wed, week 2 & 4"],
["IT Governance Meeting","President · Finance (BC) · IT committee · Function Head","Monthly",""],
["IT Head Meeting","Intake consolidation and prioritisation","Weekly",""],
["Business case ROI review","Reviewed by BC (IT), then approved by Financial Controller","Per case",""]];
const NOTE_D="Steps 01–04 are the demand stage. Approval at step 04 moves the item into the approved project list, where steps 05–06 are tracked. Issues, access and hardware requests stay on RIS support and are out of scope here.";
const FOOT_D="No PR or PO may be raised before CTO approval through IT Solution Governance.";
const defaults=()=>({steps:JSON.parse(JSON.stringify(PROCESS)),bands:JSON.parse(JSON.stringify(BANDS)),docs:DOCS_D.map(r=>[...r]),forums:FORUMS_D.map(r=>[...r]),note:NOTE_D,foot:FOOT_D});
function loadProcess(){try{const s=localStorage.getItem(PKEY);if(s){const d=JSON.parse(s);if(d&&d.steps)return {...defaults(),...d}}}catch(e){}return defaults()}

const TA=({v,set,rows=2,...p})=><textarea className="pedit" rows={rows} value={v} onChange={e=>set(e.target.value)} {...p}/>;
const TI=({v,set,...p})=><input className="pedit" value={v} onChange={e=>set(e.target.value)} {...p}/>;

function Process({list,demand,go,ro}){
  const [d,setD]=useState(loadProcess);
  const [edit,setEdit]=useState(false);
  useEffect(()=>{try{localStorage.setItem(PKEY,JSON.stringify(d))}catch(e){}},[d]);
  const counts={};demand.forEach(p=>counts[p.demandStage]=(counts[p.demandStage]||0)+1);
  const inStep=n=>n==="05"?list.filter(p=>p.phase==="In-Progress"||p.phase==="Not-Started").length:n==="06"?list.filter(p=>p.phase==="Go-Live").length:counts[DEMAND_STAGES[+n-1]]||0;
  const setStep=(i,k,v)=>setD(x=>{const s=x.steps.map(o=>({...o,what:[...o.what]}));s[i][k]=v;return {...x,steps:s}});
  const setWhat=(i,j,v)=>setD(x=>{const s=x.steps.map(o=>({...o,what:[...o.what]}));if(v===null)s[i].what.splice(j,1);else s[i].what[j]=v;return {...x,steps:s}});
  const setBand=(i,k,v)=>setD(x=>{const b=x.bands.map(o=>({...o,approvers:[...o.approvers]}));b[i][k]=k==="approvers"?v.split(/\s*·\s*|\s*,\s*/).filter(Boolean):v;return {...x,bands:b}});
  const setCell=(key,i,j,v)=>setD(x=>{const r=x[key].map(o=>[...o]);r[i][j]=v;return {...x,[key]:r}});
  const addRow=key=>setD(x=>({...x,[key]:[...x[key],key==="docs"?["New document","",""]:["New forum","","",""]]}));
  const delRow=(key,i)=>setD(x=>({...x,[key]:x[key].filter((_,j)=>j!==i)}));
  const reset=()=>{if(confirm("Reset the process page to the 2026 deck as documented?"))setD(defaults())};
  const E=edit&&!ro;
  const tools=ro?null:E?<div style={{display:"flex",gap:"var(--space-2)"}}><button className="btn btn-ghost" onClick={reset}>Reset to deck</button><button className="btn btn-primary" onClick={()=>setEdit(false)}>Done editing</button></div>
    :<button className="btn btn-secondary" onClick={()=>setEdit(true)}><I n="pencil" s={15}/>Edit process</button>;

  return <div>
    <Panel title="IT demand-to-delivery governance" right={tools}>
      <div className="steps">{d.steps.map((s,i)=><div className="step" key={i}>
        <div className="stepno">{s.n}</div>
        {E?<TI v={s.name} set={v=>setStep(i,"name",v)} className="pedit pedit-name"/>:<div className="stepname">{s.name}</div>}
        {E?<div className="pedit-row"><TI v={s.owner} set={v=>setStep(i,"owner",v)}/><TI v={s.sla} set={v=>setStep(i,"sla",v)}/></div>:<div className="stepmeta">{s.owner} · {s.sla}</div>}
        {E?<div className="pedit-list">{s.what.map((w,j)=><div className="pedit-row" key={j}><TA v={w} set={v=>setWhat(i,j,v)}/><button className="btn btn-ghost btn-icon" title="Remove" onClick={()=>setWhat(i,j,null)}><I n="x" s={14}/></button></div>)}
          <button className="btn btn-ghost" onClick={()=>setStep(i,"what",[...s.what,""])}><I n="plus" s={14}/>Add activity</button></div>
        :<ul className="steplist">{s.what.filter(Boolean).map((w,j)=><li key={j}>{w}</li>)}</ul>}
        {E?<TI v={s.doc} set={v=>setStep(i,"doc",v)}/>:<div className="stepdoc">{s.doc}</div>}
        <button className="btn btn-secondary stepcount" onClick={()=>go(+s.n<=4?"demand":"table")}>{inStep(s.n)} items here</button>
      </div>)}</div>
      {E?<TA v={d.note} rows={3} set={v=>setD(x=>({...x,note:v}))} style={{marginTop:"var(--space-4)"}}/>
        :<div className="count" style={{marginTop:"var(--space-4)"}}>{d.note}</div>}
    </Panel>
    <Panel title="Request classification & approval guideline" right={E?<span className="count">Approvers: separate with ·</span>:null}>
      <div className="tablewrap" style={{border:0}}><table className="table"><thead><tr><th>Budget band</th><th>Request type</th><th>Definition</th><th>Approval PIC</th><th>Forum</th><th>Cadence</th><th>Channel</th><th>Document</th><th>Budget ledger</th><th className="num">Open demand</th></tr></thead>
      <tbody>{d.bands.map((b,i)=><tr key={i}>
        <td style={{whiteSpace:"nowrap",fontWeight:700}}>{E?<TI v={b.band} set={v=>setBand(i,"band",v)}/>:b.band}</td>
        <td style={{whiteSpace:"nowrap"}}>{E?<select className="pedit" value={b.reqType} onChange={e=>setBand(i,"reqType",e.target.value)}>{REQ_TYPES.map(t=><option key={t}>{t}</option>)}</select>:b.reqType}</td>
        <td style={{minWidth:220}}>{E?<TA v={b.def} set={v=>setBand(i,"def",v)}/>:b.def}</td>
        <td style={{minWidth:150}}>{E?<TA v={b.approvers.join(" · ")} set={v=>setBand(i,"approvers",v)}/>:b.approvers.join(" · ")}</td>
        <td style={{minWidth:150}}>{E?<TI v={b.forum} set={v=>setBand(i,"forum",v)}/>:b.forum}</td>
        <td style={{minWidth:130}}>{E?<TI v={b.cadence} set={v=>setBand(i,"cadence",v)}/>:b.cadence}</td>
        <td>{E?<TI v={b.channel} set={v=>setBand(i,"channel",v)}/>:b.channel}</td>
        <td style={{minWidth:170}}>{E?<TI v={b.doc} set={v=>setBand(i,"doc",v)}/>:b.doc}</td>
        <td style={{whiteSpace:"nowrap"}}>{E?<TI v={b.ledger} set={v=>setBand(i,"ledger",v)}/>:b.ledger}</td>
        <td className="num">{demand.filter(p=>classify(p.estBudget||p.approvedBudget).band===b.band).length}</td>
      </tr>)}</tbody></table></div>
      {E&&<div className="count" style={{marginTop:"var(--space-3)"}}>Band thresholds drive the approval gate on the Demand tab. Editing a band label here relabels the route; the amount thresholds stay as documented.</div>}
    </Panel>
    <div className="grid two">
      <Panel title="Documents &amp; forms" right={E?<button className="btn btn-ghost" onClick={()=>addRow("docs")}><I n="plus" s={14}/>Add</button>:null}>
        <table className="table"><tbody>{d.docs.map((r,i)=><tr key={i}>
          <td>{E?<div className="pedit-list"><TI v={r[0]} set={v=>setCell("docs",i,0,v)}/><TI v={r[1]} set={v=>setCell("docs",i,1,v)}/></div>:<React.Fragment><b>{r[0]}</b><div className="pcode">{r[1]}</div></React.Fragment>}</td>
          <td className="num" style={{whiteSpace:"nowrap"}}>{E?<div className="pedit-row"><TI v={r[2]} set={v=>setCell("docs",i,2,v)} style={{width:78}}/><button className="btn btn-ghost btn-icon" onClick={()=>delRow("docs",i)}><I n="x" s={14}/></button></div>:r[2]}</td>
        </tr>)}</tbody></table>
      </Panel>
      <Panel title="Governance forums" right={E?<button className="btn btn-ghost" onClick={()=>addRow("forums")}><I n="plus" s={14}/>Add</button>:null}>
        <table className="table"><tbody>{d.forums.map((r,i)=><tr key={i}>
          <td>{E?<div className="pedit-list"><TI v={r[0]} set={v=>setCell("forums",i,0,v)}/><TI v={r[1]} set={v=>setCell("forums",i,1,v)}/></div>:<React.Fragment><b>{r[0]}</b><div className="pcode">{r[1]}</div></React.Fragment>}</td>
          <td className="num" style={{whiteSpace:"nowrap"}}>{E?<div className="pedit-list"><div className="pedit-row"><TI v={r[2]} set={v=>setCell("forums",i,2,v)} style={{width:88}}/><button className="btn btn-ghost btn-icon" onClick={()=>delRow("forums",i)}><I n="x" s={14}/></button></div><TI v={r[3]} set={v=>setCell("forums",i,3,v)} style={{width:118}}/></div>
            :<React.Fragment>{r[2]}{r[3]?<div className="pcode">{r[3]}</div>:null}</React.Fragment>}</td>
        </tr>)}</tbody></table>
        {E?<TA v={d.foot} set={v=>setD(x=>({...x,foot:v}))} style={{marginTop:"var(--space-3)"}}/>
          :<div className="count" style={{marginTop:"var(--space-3)"}}>{d.foot}</div>}
      </Panel>
    </div>
  </div>;
}
Object.assign(window,{Process});
