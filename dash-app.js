const KEY="cmg-it-portfolio";
/* Saved rows are only reused while they match the seed in dash-data-cmg.js.
   Regenerating the dataset changes SEED_VERSION, so fresh data always wins. */
function load(){try{const s=localStorage.getItem(KEY);if(s){const d=JSON.parse(s);if(d&&d.seed===SEED_VERSION&&Array.isArray(d.rows)&&d.rows.length)return d.rows}}catch(e){}
  ["cmg-it-portfolio-v1","cmg-it-portfolio-v2","cmg-it-portfolio-v3"].forEach(k=>{try{localStorage.removeItem(k)}catch(e){}});return PROJECTS}
const blank=(stage="demand",yr)=>({stage,name:"",bu:BUS[0],requester:"",owner:OWNERS[0],team:TEAMS[0],app:"NEW",type:"UNPLAN "+(yr||activeYear()),scale:"M",demandStage:"Proposal",phase:"Not-Started",health:stage==="demand"?"Under Review":"On Track",priority:"N/A",funcPriority:"—",itPriority:"—",groupDirection:false,carryover:false,salesBenefit:0,costBenefit:0,submitted:"2026-08-26",start:(yr&&Number(yr)>2026?yr+"-01-01":"2026-09-01"),golive:(yr||activeYear())+"-12-31",timelineTarget:(yr||activeYear())+"-12",pct:0,budget:0,estBudget:1000000,approvedBudget:0,spent:0,target:"",desc:""});

const AuthCtx=React.createContext(null);
function App(){
  const auth=useContext(AuthCtx);
  const [data,setData]=useState(load);
  const [pubDate,setPubDate]=useState(()=>{try{return (JSON.parse(localStorage.getItem(KEY)||"null")||{}).pub||""}catch(e){return ""}});
  const [lists,setListsRaw]=useState(loadLists);
  if(!window.__listsSynced){syncLists(lists);window.__listsSynced=1}
  const setLists=l=>{syncLists(l);setListsRaw(l);try{localStorage.setItem(LKEY,JSON.stringify({seed:SEED_VERSION,lists:l}))}catch(e){}};
  const applyImport=(rows,mode,d)=>{setData(rows);
    const l={bu:[...new Set(rows.map(p=>p.bu).filter(Boolean))].sort(),owners:[...new Set(rows.map(p=>p.owner).filter(Boolean))].sort(),teams:[...new Set(rows.map(p=>p.team).filter(Boolean))].sort()};
    setLists(l);
    setToast(mode==="replace"?`Workbook imported — ${rows.length} rows replaced`:`Merged — ${d.added.length} new, ${d.changed.length} updated`)};
  const rename=(field,from,to)=>setData(d=>d.map(p=>p[field]===from?{...p,[field]:to,updated:"2026-08-27",
    log:[{d:"2026-08-27",t:field+": "+from+" → "+to,by:"K. Thapat S."},...p.log]}:p));
  /* Signed in, the role comes from the account, not a switch — PMO admins keep full
     rights, everyone else is scoped to their own function. The switch stays for admins
     (to preview the BU view) and when running without SSO. */
  const [role,setRole]=useState(()=>localStorage.getItem("cmg-role")||"admin");
  const identityRole=auth.user?roleFor(auth.user):null;
  useEffect(()=>{if(identityRole)setRole(identityRole)},[identityRole]);
  const roleLocked=!!auth.user&&identityRole==="user";
  const [myBu,setMyBu]=useState(()=>{const s=localStorage.getItem("cmg-bu");return BUS.includes(s)?s:BUS[0]});
  const ro=role==="user";
  useEffect(()=>{localStorage.setItem("cmg-role",role);localStorage.setItem("cmg-bu",myBu)},[role,myBu]);
  /* Portfolio year: which book of work is on screen. "All" keeps every year visible for
     comparison; a specific year drives the labels, the carry-over test and new records. */
  const [pyear,setPyearRaw]=useState(()=>{const s=localStorage.getItem("cmg-pyear");return s||"2026"});
  setActiveYear(pyear==="All"?2026:pyear,pyear==="All");
  const setPyear=y=>{setPyearRaw(y);try{localStorage.setItem("cmg-pyear",y)}catch(e){}};
  /* Work planned in an earlier year but finishing in this one. Shown by default because
     it still has to be delivered, but it can be switched off to see the year's own book. */
  const [withCarry,setWithCarry]=useState(()=>localStorage.getItem("cmg-carryin")!=="0");
  const toggleCarry=()=>{const v=!withCarry;setWithCarry(v);try{localStorage.setItem("cmg-carryin",v?"1":"0")}catch(e){}};
  const carryIn=useMemo(()=>pyear==="All"?[]:data.filter(p=>isCarryYear(p)),[data,pyear,withCarry]);
  const central=useCentral(setData);
  const [rawView,setView]=useState("dashboard");
  const [q,setQ]=useState(""),[bu,setBu]=useState("All"),[phase,setPhase]=useState("All"),[owner,setOwner]=useState("All");
  const [prios,setPrios]=useState([]),[healths,setHealths]=useState([]),[team,setTeam]=useState("All"),[scales,setScales]=useState([]);
  const [origin,setOrigin]=useState("All"),[year,setYear]=useState("All"),[carry,setCarry]=useState(false),[more,setMore]=useState(false);
  const YEARS=useMemo(()=>[...new Set(data.map(targetYearOf))].sort(),[data]);
  const [sort,setSort]=useState({k:"golive",dir:1});
  const [openId,setOpenId]=useState(null),[openEdit,setOpenEdit]=useState(false),[form,setForm]=useState(null),[ask,setAsk]=useState(null),[toast,setToast]=useState(""),[appr,setAppr]=useState(null);
  useEffect(()=>{try{localStorage.setItem(KEY,JSON.stringify({seed:SEED_VERSION,rows:data,pub:pubDate}))}catch(e){}},[data,pubDate]);
  /* A hosted copy can ship a data.json next to the page: that published snapshot is the
     source of truth, and supersedes whatever this browser had saved from an older one. */
  useEffect(()=>{let live=true;fetchShared().then(d=>{if(!live||!d)return;
    let saved=null;try{saved=JSON.parse(localStorage.getItem(KEY)||"null")}catch(e){}
    if(saved&&saved.pub===d.updated)return;
    setData(d.rows);setPubDate(d.updated);
    if(d.lists)setLists(d.lists);
    setToast("Loaded the published data — "+d.rows.length+" rows, "+d.updated)});
    return()=>{live=false}},[]);
  useEffect(()=>{if(!toast)return;const t=setTimeout(()=>setToast(""),2200);return()=>clearTimeout(t)},[toast]);
  useEffect(()=>{const h=e=>{if(e.key==="Escape"){setOpenId(null);setForm(null);setAsk(null);setAppr(null)}};window.addEventListener("keydown",h);return()=>window.removeEventListener("keydown",h)},[]);

  /* Reconcile-safe dimensions only: the dashboard universe ignores status / flag filters
     so Committed + Demand + Cancelled + Postponed always sums to the total shown. */
  const uniBase=p=>(!ro||p.bu===myBu)&&(pyear==="All"||portfolioYearOf(p)===Number(pyear)||(withCarry&&isCarryYear(p)))&&(bu==="All"||p.bu===bu)&&(owner==="All"||p.owner===owner)&&(team==="All"||p.team===team)
    &&(origin==="All"||originOf(p)===origin)&&(year==="All"||String(targetYearOf(p))===String(year))&&(!carry||carriesOut(p))
    &&(!prios.length||prios.includes(p.priority))&&(!scales.length||scales.includes(p.scale))
    &&(!q||(p.name+p.desc+p.code+p.app+p.owner+p.requester+p.target).toLowerCase().includes(q.toLowerCase()));
  const uni=useMemo(()=>data.filter(uniBase),[data,q,bu,owner,team,origin,year,carry,prios,scales,ro,myBu,pyear,withCarry]);
  const list=useMemo(()=>{
    let r=data.filter(p=>uniBase(p)&&(bu==="All"||p.bu===bu)&&(phase==="All"||(p.stage==="demand"?p.demandStage:p.phase)===phase)&&(owner==="All"||p.owner===owner)
      &&(!prios.length||prios.includes(p.priority))&&(!healths.length||(isCommitted(p)&&healths.includes(healthOf(p))))
      );
    const k=sort.k;return r.sort((a,b)=>{let x=a[k],y=b[k];if(k==="priority"){x=PRIO_RANK[x]||9;y=PRIO_RANK[y]||9}return (typeof x==="number"?x-y:String(x).localeCompare(String(y)))*sort.dir});
  },[data,q,bu,phase,owner,prios,healths,sort,ro,myBu,team,scales,origin,year,carry,pyear,withCarry]);
  const projList=useMemo(()=>list.filter(p=>p.stage==="project"),[list]);
  const demandList=useMemo(()=>list.filter(p=>p.stage==="demand"),[list]);
  const view=(ro&&(rawView==="reports"||rawView==="config"||rawView==="financial"))?"dashboard":rawView;
  const onDemand=view==="demand";
  const cur=data.find(p=>p.id===openId);
  const openRec=(id,edit)=>{setOpenEdit(!!edit);setOpenId(id)};

  const patch=(id,fields,note)=>{
    const rec=data.find(p=>p.id===id);
    setData(d=>d.map(p=>p.id!==id?p:{...p,...fields,updated:"2026-08-26",
      log:[{d:"2026-08-26",t:note||"Record updated",by:"K. Thapat S."},...p.log]}));
    if(rec)central.push(rec,fields,note);
  };
  const move=(id,ph)=>setAsk({id,phase:ph,text:""});
  const moveStage=(id,st)=>{const p=data.find(x=>x.id===id);patch(id,{demandStage:st},`Demand stage ${p.demandStage} → ${st}`);setToast(`${p.name} → ${st}`)};
  const openApprove=id=>{const p=data.find(x=>x.id===id);setAppr({id,owner:p.owner,budget:p.estBudget||p.budget,start:p.start,golive:p.golive,note:"",gates:[]})};
  const commitApprove=()=>{const p=data.find(x=>x.id===appr.id);
    patch(appr.id,{stage:"project",demandStage:"Approved",phase:"Not-Started",pct:0,health:"On Track",owner:appr.owner,
      budget:Number(appr.budget)||0,approvedBudget:Number(appr.budget)||0,spent:0,start:appr.start,golive:appr.golive,approved:"2026-08-26",ledger:classify(Number(appr.budget)||0).ledger},
      `Approved via ${classify(Number(appr.budget)||0).forum} (${(appr.gates||[]).join(", ")}) — logged under ${classify(Number(appr.budget)||0).ledger}${appr.note?" — "+appr.note:""}`);
    setToast(`${p.name} approved — moved to approved projects`);setAppr(null);setView("table")};
  /* Cancelling a demand is a status change like any other, so it reconciles into
     "Moved out of 2026" without a separate flag. */
  const cancelDemand=id=>{const p=data.find(x=>x.id===id);
    if(p.phase==="Cancelled"){patch(id,{phase:"Not-Started"},"Cancellation reversed — back in demand");setToast(p.name+" restored to demand");return}
    patch(id,{phase:"Cancelled"},"Demand cancelled");setToast(p.name+" cancelled")};
  const commit=()=>{const p=data.find(x=>x.id===ask.id);patch(ask.id,{phase:ask.phase,pct:PHASE_PCT[ask.phase]},`Phase ${p.phase} → ${ask.phase}${ask.text?" — "+ask.text:""}`);setToast(`${p.name} moved to ${ask.phase}`);setAsk(null)};
  const saveForm=()=>{
    const f=form;if(!f.name.trim()||!f.target.trim()){setForm({...f,err:"Project name and target are both required."});return}
    if(f.id){patch(f.id,f,"Details edited");setToast("Changes saved")}
    else{const id="P"+(2000+data.length);const dem=f.stage==="demand";setData(d=>[{...f,id,code:(dem?"DEM-2026-":"CMG-2026-")+(200+d.length),budget:Number(f.budget)||0,estBudget:Number(f.budget)||0,spent:Number(f.spent)||0,pct:dem?0:Number(f.pct)||0,updated:"2026-08-26",log:[{d:"2026-08-26",t:dem?"Demand submitted":"Project created",by:"K. Thapat S."}]},...d]);setToast(dem?"Demand item logged":"Project added")}
    setForm(null)};
  const exportCsv=kind=>{
    let rows;
    if(kind==="rollup"){rows=[["Function","Projects","Planned budget THB","Approved THB","Actual THB","Stated benefit THB"]];BUS.forEach(b=>{const g=[...projList,...demandList].filter(p=>p.bu===b);if(g.length)rows.push([b,g.length,g.reduce((s,p)=>s+p.estBudget,0),g.reduce((s,p)=>s+p.approvedBudget,0),g.reduce((s,p)=>s+p.spent,0),g.reduce((s,p)=>s+(p.salesBenefit||0)+(p.costBenefit||0),0)])})}
    else{rows=[["ID","Stage","Project","Project scope","Function","Function owner","IT team","IT owner","App","Type","Scale","CMG priority","Function priority","IT priority","Status","Health (derived)","Progress %","Start","Target","Planned budget","Approved budget","Actual","Sales benefit","OPEX saving","Target year","Carries into next year","Group direction"]];
      (onDemand?demandList:projList).forEach(p=>rows.push([p.code,p.stage==="demand"?"Demand":"Project",p.name,p.desc,p.bu,p.requester,p.team,p.owner,p.app,p.type,p.scale,p.priority,p.funcPriority,p.itPriority,p.stage==="demand"?p.demandStage:p.phase,isCommitted(p)?healthOf(p):stateOf(p),p.pct,p.start,p.golive,p.estBudget,p.approvedBudget,p.spent,p.salesBenefit,p.costBenefit,targetYearOf(p),carriesOut(p)?"Yes":"No",p.groupDirection?"Y":"N"]))}
    const csv="\ufeff"+rows.map(r=>r.map(c=>`"${String(c).replace(/"/g,'""')}"`).join(",")).join("\r\n");
    const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([csv],{type:"text/csv"}));a.download=(kind==="rollup"?"cmg-it-rollup":"cmg-it-projects")+"-2026-08-26.csv";a.click();setToast("CSV downloaded ("+(rows.length-1)+" rows)")};

  const TABS=[["dashboard","Dashboard","grid"],["financial","Financial","coin"],["process","Process","route"],["demand",ro?"My requests":"Demand","plus"],["table",ro?"Our projects":"Projects","list"],["board","Board","board"],["timeline","Timeline","clock"],["reports","Reports","chart"],["config","Settings","cog"]].filter(t=>!ro||(t[0]!=="reports"&&t[0]!=="config"));

  return <div className="shell">
    {/* Two bands: identity and scope on top, navigation and the primary action below.
        Tabs get the full width, so they never scroll sideways. */}
    <header className="topbar">
      <div className="topA">
        <div className="brand"><b>CMG<i> / </i>IT Portfolio</b><span className="bsub">{ro?"Function view":"IT project master"}</span></div>
        <div className="yearpick" role="group" aria-label="Portfolio year">
          <span className="ylabel">Year</span>
          {["2026","2027","All"].map(y=><button key={y} className="ybtn" aria-pressed={pyear===y} onClick={()=>setPyear(y)}>{y==="All"?"All":y}</button>)}
        </div>
        {pyear!=="All"&&carryIn.length>0&&<button className="carrytoggle" aria-pressed={withCarry} onClick={toggleCarry}
          title={withCarry?"Hide work planned in an earlier year":"Show work planned in an earlier year that finishes in "+pyear}>
          <i></i><span className="clong">+{carryIn.length} carried in</span><em className="cshort">+{carryIn.length}</em></button>}
        <span className="spacer"></span>
        <SyncPill c={central}/>
        {!roleLocked&&<div className="roleswitch">
          <button className="chip" aria-pressed={!ro} onClick={()=>setRole("admin")}>PMO admin</button>
          <button className="chip" aria-pressed={ro} onClick={()=>setRole("user")}>BU user</button>
        </div>}
        {ro&&<select className="input bupick" value={myBu} onChange={e=>setMyBu(e.target.value)}>{BUS.map(b=><option key={b}>{b}</option>)}</select>}
        <div className="who"><Bp className="avatar">{auth.user?auth.user.initials:(ro?"BU":"TS")}</Bp>
          <div className="whotext"><div className="whoname">{auth.user?auth.user.name:(ro?"K. Pimchanok T.":"K. Thapat S.")}</div>
          {auth.user
            ?<div className="count"><span className="ssobadge"><I n="lock" s={10}/>M365</span> · {ro?"Requester":"PMO admin"} · <button className="signout" onClick={auth.signOut}>Sign out</button></div>
            :<div className="count">{ro?"Requester":"PMO admin"}{auth.configured?<React.Fragment> · <button className="signout" onClick={()=>location.reload()}>Sign in</button></React.Fragment>:null}</div>}
          </div></div>
      </div>
      <div className="topB">
        <nav className="tabs" role="tablist">{TABS.map(([k,l,i])=><button key={k} className="tab" role="tab" aria-selected={view===k} onClick={()=>setView(k)}><I n={i} s={15}/>{l}</button>)}</nav>
        <span className="spacer"></span>
        {view!=="config"&&view!=="financial"&&<button className="btn btn-primary newbtn" onClick={()=>setForm(blank(ro?"demand":(onDemand?"demand":"project"),pyear==="All"?activeYear():pyear))}><I n="plus" s={15}/>{ro?"Submit request":(onDemand?"New demand":"New project")}</button>}
      </div>
    </header>
    <div className="main">
      <div className="pagehead"><div><div className="eyebrow">{pyear==="All"?"All portfolio years":"FY"+pyear+" book of work"} · synced 28 Aug 2026</div><h2>{(TABS.find(t=>t[0]===view)||TABS[0])[1]}</h2></div>
        {pyear!=="All"&&withCarry&&carryIn.length>0&&<div className="carrynote">Includes <b>{carryIn.length}</b> project{carryIn.length===1?"":"s"} planned in an earlier year but still due to finish in {pyear} — {carryIn.slice(0,3).map(p=>p.code).join(", ")}{carryIn.length>3?" +"+(carryIn.length-3):""}. <span className="carryhint"> Switch off <b>+{carryIn.length} carried in</b> in the topbar to see {pyear}'s own book only.</span></div>}
        <div className="sub spacer" style={{textAlign:"right"}}>{ro?`${myBu} · `:""}{view==="config"?"master lists":view==="process"?"governance":view==="financial"?"budget · benefit · spend":onDemand?`${demandList.length} demand items`:`${projList.length} projects`}</div></div>
      {view!=="config"&&view!=="process"&&<React.Fragment>
      <div className="toolbar">
        <label className="field" style={{position:"relative"}}><input className="input" style={{paddingLeft:30,minWidth:250}} placeholder="Search project, app, owner, benefit…" value={q} onChange={e=>setQ(e.target.value)}/>
          <span style={{position:"absolute",left:8,top:9,opacity:.5}}><I n="search" s={15}/></span></label>
        <select className="input" style={{width:"auto"}} value={bu} onChange={e=>setBu(e.target.value)} disabled={ro}><option value="All">{ro?myBu:"All functions"}</option>{BUS.map(b=><option key={b}>{b}</option>)}</select>
        <select className="input" style={{width:"auto"}} value={phase} onChange={e=>setPhase(e.target.value)}><option value="All">{onDemand?"All demand stages":"All statuses"}</option>{(onDemand?DEMAND_STAGES:STATUSES).map(b=><option key={b}>{b}</option>)}</select>
        <select className="input" style={{width:"auto"}} value={owner} onChange={e=>setOwner(e.target.value)}><option value="All">All IT owners</option>{OWNERS.map(b=><option key={b}>{b}</option>)}</select>
        <select className="input" style={{width:"auto"}} value={team} onChange={e=>setTeam(e.target.value)}><option value="All">All IT teams</option>{TEAMS.map(b=><option key={b}>{b}</option>)}</select>
        <div className="chipset">{PRIOS.filter(h=>h!=="N/A").map(h=><button key={h} className="chip" aria-pressed={prios.includes(h)} onClick={()=>setPrios(s=>s.includes(h)?s.filter(x=>x!==h):[...s,h])}>{h}</button>)}</div>
        <button className="btn btn-secondary" aria-expanded={more} onClick={()=>setMore(m=>!m)}><I n="filter" s={15}/>More filters{(origin!=="All"||year!=="All"||carry||scales.length||healths.length)?" ·":""}</button>
        {(q||bu!=="All"||phase!=="All"||owner!=="All"||team!=="All"||prios.length||healths.length||scales.length||origin!=="All"||year!=="All"||carry)?<button className="btn btn-ghost" onClick={()=>{setQ("");setBu("All");setPhase("All");setOwner("All");setTeam("All");setPrios([]);setHealths([]);setScales([]);setOrigin("All");setYear("All");setCarry(false)}}>Clear filters</button>:null}
        <span className="spacer"></span>
        <button className="btn btn-secondary" onClick={()=>exportCsv("projects")}><I n="down" s={15}/>Export CSV</button>
      </div>
      {more&&<div className="toolbar more">
        <span className="flabel">Origin</span>
        <div className="chipset">{["Plan","Unplanned"].map(o=><button key={o} className="chip" aria-pressed={origin===o} onClick={()=>setOrigin(x=>x===o?"All":o)}>{o}</button>)}</div>
        <span className="flabel">Size</span>
        <div className="chipset">{SCALES.map(s=><button key={s} className="chip" aria-pressed={scales.includes(s)} onClick={()=>setScales(x=>x.includes(s)?x.filter(y=>y!==s):[...x,s])}>{s}</button>)}</div>
        <span className="flabel">Priority</span>
        <div className="chipset">{PRIOS.map(h=><button key={h} className="chip" aria-pressed={prios.includes(h)} onClick={()=>setPrios(s=>s.includes(h)?s.filter(x=>x!==h):[...s,h])}>{h==="N/A"?"Normal":h}</button>)}</div>
        <span className="flabel">Health</span>
        <div className="chipset">{HEALTH3.map(h=><button key={h} className="chip" aria-pressed={healths.includes(h)} onClick={()=>setHealths(s=>s.includes(h)?s.filter(x=>x!==h):[...s,h])}>{h}</button>)}</div>
        <span className="flabel">Target year</span>
        <select className="input" style={{width:"auto"}} value={year} onChange={e=>setYear(e.target.value)}><option value="All">All target years</option>{YEARS.map(y=><option key={y}>{y}</option>)}</select>
        <span className="flabel">Carry-over</span>
        <div className="chipset"><button className="chip" aria-pressed={carry} onClick={()=>setCarry(c=>!c)}>Not finishing in 2026</button></div>
      </div>}
      </React.Fragment>}
      {view==="dashboard"&&<Dashboard uni={uni} open={openRec} ro={ro} masked={phase!=="All"||!!healths.length}/>}
      {view==="financial"&&<Financial uni={uni} open={openRec} ro={ro}/>}
      {view==="process"&&<Process list={projList} demand={demandList} go={setView} ro={ro}/>}
      {view==="demand"&&<Demand list={demandList} open={openRec} moveStage={moveStage} approve={openApprove} cancel={cancelDemand} ro={ro}/>}
      {view==="table"&&<Table list={projList} all={uni.filter(p=>p.stage==="project")} phase={phase} setPhase={setPhase} open={openRec} patch={patch} sort={sort} setSort={setSort} ro={ro}/>}
      {view==="board"&&<Board list={projList} open={openRec} move={move} ro={ro}/>}
      {view==="timeline"&&<Timeline list={projList} open={openRec}/>}
      {view==="reports"&&<Reports list={projList} demand={demandList} exportCsv={exportCsv}/>}
      {view==="config"&&<Config lists={lists} setLists={setLists} data={data} rename={rename} apply={applyImport} pubDate={pubDate}/>}
    </div>
    {cur&&<Drawer key={cur.id+(openEdit?"-e":"")} p={cur} close={()=>{setOpenId(null);setOpenEdit(false)}} patch={patch} approve={openApprove} ro={ro} startEdit={openEdit}/>}
    {appr&&<ApproveModal p={data.find(p=>p.id===appr.id)} st={appr} setSt={setAppr} commit={commitApprove} close={()=>setAppr(null)}/>}
    {form&&<FormModal f={form} setF={setForm} save={saveForm} close={()=>setForm(null)}/>}
    {ask&&<AskModal ask={ask} setAsk={setAsk} commit={commit} name={(data.find(p=>p.id===ask.id)||{}).name}/>}
    {toast&&<div className="toast">{toast}</div>}
    {/* The launcher stands down while any modal surface owns the screen. */}
    {!cur&&!appr&&!form&&!ask&&<ChatWidget uni={uni} open={openRec}/>}
  </div>;
}

function FormModal({f,setF,save,close}){
  const set=(k,v)=>setF({...f,[k]:v});
  const dem=f.stage==="demand";
  const F=({label,k,type="text",wide,children})=><div className={"field"+(wide?" wide":"")}><label>{label}</label>{children||<input className="input" type={type} value={f[k]} onChange={e=>set(k,e.target.value)}/>}</div>;
  return <div className="center" onClick={close}><Bp className="modal" onClick={e=>e.stopPropagation()}>
    <div className="eyebrow">{f.id?(dem?"Edit demand item":"Edit project"):(dem?"New demand — intake form":"New project")}</div>
    <h3 style={{marginTop:4}}>{f.id?f.name||"Untitled":(dem?"Log an initiative":"Register a project")}</h3>
    <div className="formgrid" style={{marginTop:"var(--space-3)"}}>
      <F label={(dem?"Initiative":"Project")+" name *"} k="name" wide/>
      <F label="Target / objective *" k="target" wide/>
      <div className="field wide"><label>Description</label><textarea className="input th" value={f.desc} onChange={e=>set("desc",e.target.value)} placeholder="รายละเอียดโครงการ…"/></div>
      <F label="Requester / business unit" k="bu"><select className="input" value={f.bu} onChange={e=>set("bu",e.target.value)}>{BUS.map(b=><option key={b}>{b}</option>)}</select></F>
      <F label={dem?"Sponsor / owner":"Project owner"} k="owner"><select className="input" value={f.owner} onChange={e=>set("owner",e.target.value)}>{OWNERS.map(b=><option key={b}>{b}</option>)}</select></F>
      <F label="System / app" k="app"/>
      <F label="Function owner" k="requester"/>
      <F label="IT team" k="team"><select className="input" value={f.team} onChange={e=>set("team",e.target.value)}>{TEAMS.map(b=><option key={b}>{b}</option>)}</select></F>
      <F label="Type" k="type"><select className="input" value={f.type} onChange={e=>set("type",e.target.value)}>{TYPES.map(b=><option key={b}>{b}</option>)}</select></F>
      <F label="Scale" k="scale"><div className="seg">{SCALES.map(s=><label className="seg-opt" key={s}><input type="radio" name="scale" checked={f.scale===s} onChange={()=>set("scale",s)}/>{s}</label>)}</div></F>
      <F label="Sales benefit (THB)" k="salesBenefit" type="number"/>
      <F label="OPEX saving / yr (THB)" k="costBenefit" type="number"/>
      {dem?<F label="Demand stage" k="demandStage"><select className="input" value={f.demandStage} onChange={e=>set("demandStage",e.target.value)}>{DEMAND_STAGES.map(b=><option key={b}>{b}</option>)}</select></F>
        :<F label="Status" k="phase"><select className="input" value={f.phase} onChange={e=>setF({...f,phase:e.target.value,pct:PHASE_PCT[e.target.value]})}>{STATUSES.map(b=><option key={b}>{b}</option>)}</select></F>}

      <F label="CMG priority" k="priority"><select className="input" value={f.priority} onChange={e=>set("priority",e.target.value)}>{PRIOS.map(b=><option key={b}>{b}</option>)}</select></F>
      <F label="Start" k="start" type="date"/>
      <F label="Target completion" k="golive" type="date"/>
      <F label={dem?"Planned budget (THB)":"Approved budget (THB)"} k={dem?"estBudget":"budget"} type="number"/>
      {!dem&&<F label="Actual spend (THB)" k="spent" type="number"/>}
      {!dem&&<F label="Progress %" k="pct" type="number"/>}
    </div>
    {f.err&&<div className="err">{f.err}</div>}
    <div className="dialog-actions"><button className="btn btn-secondary" onClick={close}>Cancel</button><button className="btn btn-primary" onClick={save}>{f.id?"Save changes":"Add project"}</button></div>
  </Bp></div>;
}

function AskModal({ask,setAsk,commit,name}){
  return <div className="center" onClick={()=>setAsk(null)}><Bp className="modal" style={{width:"min(460px,100%)"}} onClick={e=>e.stopPropagation()}>
    <div className="eyebrow">Phase change</div>
    <h3 style={{marginTop:4,fontSize:22}}>{name} → {ask.phase}</h3>
    <div className="field" style={{marginTop:"var(--space-3)"}}><label>Note for the activity log (optional)</label>
      <textarea className="input" autoFocus value={ask.text} onChange={e=>setAsk({...ask,text:e.target.value})} placeholder="e.g. SIT exit signed off by BU on 25 Aug"/></div>
    <div className="dialog-actions"><button className="btn btn-secondary" onClick={()=>setAsk(null)}>Cancel</button><button className="btn btn-primary" onClick={commit}>Confirm move</button></div>
  </Bp></div>;
}
/* The gate owns the first paint: nothing behind it mounts until the session is settled. */
function Root(){
  const auth=useAuth();
  /* No gate: the dashboard opens straight away. Sign-in is optional — when an Entra
     client ID is configured the topbar offers it, and a live session still sets the role. */
  return <AuthCtx.Provider value={auth}><App/></AuthCtx.Provider>;
}
ReactDOM.createRoot(document.getElementById("root")).render(<Root/>);
