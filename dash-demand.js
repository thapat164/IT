/* Demand pipeline — intake before approval. Approved demand is promoted to a project. */
function Demand({list,open,moveStage,approve,cancel,ro}){
  const [drag,setDrag]=useState(null),[over,setOver]=useState(null);
  const est=list.reduce((s,p)=>s+(p.estBudget||p.budget),0);
  const backlog=list.filter(p=>p.demandStage==="Backlog");
  const active=list.filter(p=>p.demandStage!=="Backlog");
  const approved=list.filter(p=>p.demandStage==="Approved");
  const age=list.length?Math.round(list.reduce((s,p)=>s+daysSince(p.submitted),0)/list.length):0;
  return <div>
    <div className="grid kpis" style={{"--n":5}}>
      <Kpi n={active.length} l={ro?"Our active requests":"Active demand items"} d={`${list.filter(p=>p.demandStage===DEMAND_STAGES[0]).length} at business request`}/>
      <Kpi n={backlog.length} l="Parked in backlog" d="no priority or no resource"/>
      <Kpi n={approved.length} l={ro?"Approved — awaiting start":"Approved — ready to start"} d={ro?"IT will schedule kick-off":"promote to project stage"}/>
      <Kpi n={fmtTHB(est)} l="Planned budget requested" d={`${fmtTHB(approved.reduce((s,p)=>s+(p.approvedBudget||0),0))} approved so far`}/>
      <Kpi n={list.filter(p=>p.type==="UNPLAN 2026").length} l="Unplanned requests" d={`${list.filter(p=>p.carryover).length} carried over from 2025`}/>
    </div>
    <div className="board">{DEMAND_STAGES.map(st=>{const items=list.filter(p=>p.demandStage===st);
      return <Bp className={"col"+(st==="Backlog"?" backlog":"")+(over===st?" over":"")} key={st}
        onDragOver={e=>{if(ro)return;e.preventDefault();setOver(st)}} onDragLeave={()=>setOver(o=>o===st?null:o)}
        onDrop={e=>{if(ro)return;e.preventDefault();setOver(null);if(drag&&drag.demandStage!==st)moveStage(drag.id,st);setDrag(null)}}>
        <div className="colhead"><b>{st}</b><span className="count">{items.length}</span></div>
        <div className="collist">{items.map(p=><div key={p.id} className={"pcard"+(drag&&drag.id===p.id?" dragging":"")} draggable={!ro} style={ro?{cursor:"pointer"}:null}
          onDragStart={()=>setDrag({id:p.id,demandStage:p.demandStage})} onDragEnd={()=>setDrag(null)} onClick={()=>open(p.id)}>
          <div className="t">{p.name}</div>
          <div className="m"><span>{p.bu}</span><span className="spacer"></span><Prio v={p.priority}/></div>
          <div className="m"><span>{classify(p.estBudget||p.approvedBudget).reqType}</span></div>
          <div className="m"><span>{fmtTHB(p.estBudget||p.budget)}</span><span className="spacer"></span><span>{p.scale} · {fmtMonth(p.golive)}</span></div>
          {st==="Approved"&&!ro&&<button className="btn btn-primary" style={{marginTop:4}} onClick={e=>{e.stopPropagation();approve(p.id)}}>Promote to project</button>}
        </div>)}
        {!items.length&&<div className="count" style={{padding:"var(--space-3)"}}>{ro?"None":"Drop here"}</div>}</div>
      </Bp>})}
    </div>
    <div className="tablewrap" style={{borderTop:"2px solid var(--color-text)"}}><table className="table">
      <thead><tr><th style={{cursor:"default"}}>Initiative</th><th style={{cursor:"default"}}>Type &amp; route</th><th style={{cursor:"default"}}>Function</th><th style={{cursor:"default"}}>Function owner</th><th style={{cursor:"default"}}>IT team</th><th style={{cursor:"default"}}>Stage</th><th style={{cursor:"default"}}>Priority</th><th className="num" style={{cursor:"default"}}>Planned budget</th><th className="num" style={{cursor:"default"}}>Target</th><th style={{cursor:"default"}}>Scale</th>{!ro&&<th style={{cursor:"default"}}>Decision</th>}</tr></thead>
      <tbody>{list.map(p=><tr key={p.id} onClick={()=>open(p.id)}>
        <td style={{minWidth:260}}><div className="pname">{p.name}</div><div className="pcode">{p.code}</div></td>
        <td style={{minWidth:180}}>{(()=>{const b=classify(p.estBudget||p.approvedBudget);return <React.Fragment><div style={{fontWeight:600}}>{b.reqType}</div><div className="pcode">{b.band} · {b.forum}</div></React.Fragment>})()}</td>
        <td style={{fontSize:11,letterSpacing:".04em",whiteSpace:"nowrap"}}>{p.bu}</td>
        <td style={{whiteSpace:"nowrap"}}>{p.requester}</td>
        <td style={{whiteSpace:"nowrap",fontSize:11}}>{p.team}</td>
        <td style={{whiteSpace:"nowrap",minWidth:150}}>{ro?p.demandStage:<select className="cellinput" style={{border:"1px solid var(--color-neutral-400)",background:"transparent",width:"auto",minWidth:136}} value={p.demandStage} onClick={e=>e.stopPropagation()} onChange={e=>moveStage(p.id,e.target.value)}>{DEMAND_STAGES.map(s=><option key={s}>{s}</option>)}</select>}</td>
        <td><Prio v={p.priority}/></td>
        <td className="num">{fmtTHB(p.estBudget||p.budget)}</td>
        <td className="num">{fmtMonth(p.golive)}</td>
        <td style={{textAlign:"center"}} className="prio prio-medium">{p.scale}</td>
        {!ro&&<td onClick={e=>e.stopPropagation()} style={{whiteSpace:"nowrap"}}>
          <div style={{display:"flex",gap:6}}>
            <button className="btn btn-primary" style={{padding:"3px 9px"}} onClick={()=>approve(p.id)}>Approve</button>
            <button className="btn btn-secondary" style={{padding:"3px 9px"}} onClick={()=>cancel(p.id)}>{p.phase==="Cancelled"?"Restore":"Cancel"}</button>
          </div>
        </td>}
      </tr>)}</tbody>
    </table>{!list.length&&<div style={{padding:"var(--space-6)"}} className="count">No demand item matches these filters.</div>}</div>
  </div>;
}

function ApproveModal({p,st,setSt,commit,close}){
  const b=classify(Number(st.budget)||p.estBudget||0);
  const done=st.gates||[];
  const toggle=g=>setSt({...st,gates:done.includes(g)?done.filter(x=>x!==g):[...done,g]});
  const ready=b.approvers.every(a=>done.includes(a))&&done.includes(b.forum);
  return <div className="center" onClick={close}><Bp className="modal" style={{width:"min(640px,100%)"}} onClick={e=>e.stopPropagation()}>
    <div className="eyebrow">Step 04 · Review &amp; approval · {p.code}</div>
    <h3 style={{marginTop:4,fontSize:26}}>{p.name}</h3>
    <p className="count" style={{maxWidth:"56ch"}}>Approval closes the demand stage and opens the item as an approved project at Not-Started (step 05). {b.ledger==="SIR"?"It will be logged under SIR in the budget template.":"An IO will be created and tracked under CAPEX."}</p>
    <Bp className="panel" style={{margin:"var(--space-3) 0"}}>
      <div className="eyebrow">Route for {b.band} — {b.reqType}</div>
      <div className="gates">{[...b.approvers,b.forum].map(g=><label className="gate" key={g}><input type="checkbox" checked={done.includes(g)} onChange={()=>toggle(g)}/><span className="box"></span>{g}</label>)}</div>
      <div className="count" style={{marginTop:"var(--space-2)"}}>{b.forum} · {b.cadence} · via {b.channel} · document: {b.doc}</div>
    </Bp>
    <div className="formgrid" style={{marginTop:"var(--space-3)"}}>
      <div className="field"><label>IT owner</label><select className="input" value={st.owner} onChange={e=>setSt({...st,owner:e.target.value})}>{OWNERS.map(o=><option key={o}>{o}</option>)}</select></div>
      <div className="field"><label>Approved budget, in VAT (THB)</label><input className="input" type="number" value={st.budget} onChange={e=>setSt({...st,budget:e.target.value})}/></div>
      <div className="field"><label>Start month</label><input className="input" type="date" value={st.start} onChange={e=>setSt({...st,start:e.target.value})}/></div>
      <div className="field"><label>Target completion</label><input className="input" type="date" value={st.golive} onChange={e=>setSt({...st,golive:e.target.value})}/></div>
      <div className="field wide"><label>Approval note</label><textarea className="input" value={st.note} onChange={e=>setSt({...st,note:e.target.value})} placeholder="e.g. Approved at IT Steering Committee 25 Aug 2026"/></div>
    </div>
    {!ready&&<div className="err">Record every approver and the governance forum before approving.</div>}
    <div className="dialog-actions"><button className="btn btn-secondary" onClick={close}>Cancel</button><button className="btn btn-primary" disabled={!ready} onClick={commit}>Approve &amp; open project</button></div>
  </Bp></div>;
}
Object.assign(window,{Demand,ApproveModal});
