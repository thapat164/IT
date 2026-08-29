/* Settings — master lists for Function, IT owner and IT team. PMO admin only. */
const LKEY="cmg-lists";
const FIELD={bu:"bu",owners:"owner",teams:"team"};
const LABEL={bu:"Function",owners:"IT owner",teams:"IT team"};
function loadLists(){const base={bu:[...BUS],owners:[...OWNERS],teams:[...TEAMS]};
  try{const s=localStorage.getItem(LKEY);if(s){const d=JSON.parse(s);if(d&&d.seed===SEED_VERSION&&d.lists)return {...base,...d.lists}}}catch(e){}return base}
function syncLists(l){const put=(arr,vals)=>{arr.length=0;vals.forEach(v=>arr.push(v))};
  put(BUS,l.bu);put(OWNERS,l.owners);put(TEAMS,l.teams)}

function ListEditor({kind,items,data,onAdd,onRename,onRemove}){
  const [add,setAdd]=useState("");
  const [ren,setRen]=useState(null),[val,setVal]=useState("");
  const f=FIELD[kind];
  const used=v=>data.filter(p=>p[f]===v).length;
  return <Panel title={LABEL[kind]+"s"} right={<span className="count">{items.length} values</span>}>
    <table className="table"><tbody>{items.map(v=><tr key={v}>
      <td>{ren===v?<div className="pedit-row"><TI v={val} set={setVal}/>
          <button className="btn btn-primary" style={{padding:"3px 9px"}} onClick={()=>{onRename(kind,v,val.trim());setRen(null)}}>Save</button>
          <button className="btn btn-secondary" style={{padding:"3px 9px"}} onClick={()=>setRen(null)}>×</button></div>
        :<React.Fragment><b>{v}</b><div className="pcode">{used(v)} record{used(v)===1?"":"s"}</div></React.Fragment>}</td>
      <td className="num" style={{whiteSpace:"nowrap",width:96}}>{ren===v?null:<div style={{display:"flex",gap:4,justifyContent:"flex-end"}}>
        <button className="btn btn-ghost btn-icon" title="Rename" onClick={()=>{setRen(v);setVal(v)}}><I n="pencil" s={15}/></button>
        <button className="btn btn-ghost btn-icon" title={used(v)?"In use — cannot remove":"Remove"} disabled={!!used(v)} onClick={()=>onRemove(kind,v)}><I n="x" s={15}/></button></div>}</td>
    </tr>)}</tbody></table>
    <div className="pedit-row" style={{marginTop:"var(--space-3)"}}>
      <TI v={add} set={setAdd} placeholder={"New "+LABEL[kind].toLowerCase()}/>
      <button className="btn btn-secondary" disabled={!add.trim()} onClick={()=>{onAdd(kind,add.trim());setAdd("")}}><I n="plus" s={15}/>Add</button>
    </div>
  </Panel>;
}

const SKEY="cmg-source";
function loadSource(){try{const s=localStorage.getItem(SKEY);if(s){const d=JSON.parse(s);if(d&&d.seed===SEED_VERSION)return d}}catch(e){}
  return {url:"https://centralgroup.sharepoint.com/sites/CMGITProject/Shared Documents/IT Project 2026/CMG IT Project Master 2026.xlsx",
    file:"CMG IT Project Master 2026.xlsx",when:"2026-08-28",rows:71}}

const YKEY="cmg-lastsync";
const loadSync=()=>{try{return JSON.parse(localStorage.getItem(YKEY)||"null")||{when:"",count:0,mode:""}}catch(e){return {when:"",count:0,mode:""}}};
/* Entra ID application settings. Sign-in itself is handled in dash-auth.js; this panel
   only holds the two IDs and shows IT exactly what to register. */
function SsoPanel(){
  const [cfg,setCfg]=useState(loadAuthCfg);
  const set=c=>{const n={...cfg,...c};setCfg(n);saveAuthCfg(n)};
  const redirectUri=location.href.split("#")[0].split("?")[0];
  const live=authConfigured(cfg);
  return <Panel title="Sign-in — Microsoft 365 single sign-on" right={<span className="count">{live?"Configured · sign-in required":"Not configured · open access"}</span>}>
    <div className="count" style={{maxWidth:"92ch"}}>Once the two IDs below are set, the dashboard asks for a Microsoft 365 sign-in before it renders and only accepts <b>@{cfg.domain||"cmg.co.th"}</b> accounts. Authentication runs in the browser with auth code + PKCE — there is no client secret in this page and nothing to leak if it is shared.</div>
    <dl className="kv">
      <dt>Application (client) ID</dt><dd><TI v={cfg.clientId} set={v=>set({clientId:v.trim()})} placeholder="00000000-0000-0000-0000-000000000000"/></dd>
      <dt>Directory (tenant)</dt><dd><TI v={cfg.tenantId} set={v=>set({tenantId:v.trim()})} placeholder="Central Group tenant GUID"/>
        <div className="fhint">Both values are on the app registration's Overview page in the Entra admin centre.</div></dd>
      <dt>Allowed email domain</dt><dd><TI v={cfg.domain} set={v=>set({domain:v.trim().replace(/^@/,"")})} placeholder="cmg.co.th"/>
        <div className="fhint">Accounts outside this domain are signed straight back out, even if they exist in the tenant.</div></dd>
      <dt>Redirect URI</dt><dd><code className="uri">{redirectUri}</code>
        <div className="fhint">Register this under platform <b>Single-page application</b>. Add one entry per host — the local copy, the SharePoint page and any test host each need their own.</div></dd>
      <dt>PMO admins</dt><dd>{PMO_ADMINS.join(", ")||"—"}
        <div className="fhint">These accounts get full edit rights; every other CMG account lands in the read-only function view. Edit the list in <code>dash-auth.js</code>, or ask IT for an Entra security group claim and switch to that.</div></dd>
      <dt>Config stored</dt><dd>{live?"In this browser":"Nowhere yet"}
        <div className="fhint">Bake the IDs into <code>AUTH_DEFAULTS</code> in <code>dash-auth.js</code> before hosting, so every viewer gets the gate without setting it up.</div></dd>
    </dl>
    <div className="fsec">What IT registers — once</div>
    <table className="table"><tbody>
      <tr><td style={{width:"34%"}}><b>1 · New registration</b><div className="pcode">Entra admin centre → App registrations → New registration. Name it <b>CMG IT Portfolio Dashboard</b>. Supported account types: accounts in this organizational directory only.</div></td>
        <td className="count">Single tenant is correct — this is an internal tool.</td></tr>
      <tr><td><b>2 · Platform: Single-page application</b><div className="pcode">Authentication → Add a platform → Single-page application → add the redirect URI above.</div></td>
        <td className="count">Do not pick Web. The Web platform expects a client secret, which a static page cannot hold safely.</td></tr>
      <tr><td><b>3 · Permission: User.Read</b><div className="pcode">API permissions → Microsoft Graph → Delegated → <b>User.Read</b>.</div></td>
        <td className="count">Granted to every user by default — no admin consent step, no access to mail or files.</td></tr>
      <tr><td><b>4 · Optional: restrict who can sign in</b><div className="pcode">Enterprise applications → the app → Properties → <b>Assignment required: Yes</b>, then add the IT PMO and function-owner groups under Users and groups.</div></td>
        <td className="count">Turns the domain check into a real access list. Recommended before this leaves IT.</td></tr>
    </tbody></table>
    <div className="count" style={{marginTop:"var(--space-3)"}}>Sign-in gates <i>this page</i>. It does not authenticate the data behind it — the Power Automate flow URL and any hosted <code>data.json</code> stay separately protected.</div>
  </Panel>;
}

function DataSource({data,apply,lists,pubDate}){
  const [src,setSrc]=useState(loadSource);
  const [busy,setBusy]=useState(false),[err,setErr]=useState(""),[pend,setPend]=useState(null),[drop,setDrop]=useState(false);
  const [ccRaw,setCCRaw]=useState(loadCentral);
  const cc=ccRaw;const setCC=o=>{const n={...ccRaw,...o};setCCRaw(n);saveCentral(n)};
  const [ep,setEp]=useState(loadEndpoint),[syncing,setSyncing]=useState(false),[serr,setSerr]=useState(""),[last,setLast]=useState(loadSync);
  const setEndpoint=v=>{setEp(v);saveEndpoint(v.trim())};
  const pull=async()=>{
    setSerr("");setPend(null);setSyncing(true);
    try{
      const res=await syncFromEndpoint(ep.trim());
      const today=new Date().toISOString().slice(0,10);
      const excelShaped=res.raw[0]&&("PROJECT" in res.raw[0]||"ID" in res.raw[0]);
      const incoming=excelShaped?res.raw.map((r,i)=>rowToRecord(r,i,today)):res.raw;
      if(!incoming.length||!incoming[0].code)throw new Error("Rows came back in an unexpected shape — the flow should return the Excel table rows with their original column names.");
      setPend({file:"live endpoint · "+res.count+" rows · "+res.updated,wb:null,incoming,d:diff(data,incoming)});
    }catch(e){setSerr(e.message||String(e))}
    setSyncing(false);
  };
  const inp=useRef(null);
  const save=s=>{setSrc(s);try{localStorage.setItem(SKEY,JSON.stringify({...s,seed:SEED_VERSION}))}catch(e){}};
  const take=async file=>{
    if(!file)return;setErr("");setPend(null);setBusy(true);
    try{
      if(!/\.xlsx$/i.test(file.name))throw new Error("Please choose an .xlsx workbook (.xls and .csv are not supported).");
      const wb=await readWorkbook(file);
      if(!wb.rows.length)throw new Error("No project rows found on sheet “"+wb.sheet+"”.");
      const missing=["ID","PROJECT","FUNCTION","STATUS"].filter(h=>!wb.headers.includes(h));
      if(missing.length)throw new Error("Missing required column"+(missing.length>1?"s":"")+": "+missing.join(", ")+".");
      const today=new Date().toISOString().slice(0,10);
      const incoming=wb.rows.map((r,i)=>rowToRecord(r,i,today));
      setPend({file:file.name,wb,incoming,d:diff(data,incoming)});
    }catch(e){setErr(e.message||String(e))}
    setBusy(false);
  };
  const commit=mode=>{
    const {incoming,d,file}=pend;
    apply(mode==="replace"?incoming:[...d.added,...d.changed.map(c=>c.next),...d.same,...d.removed],mode,d);
    save({...src,file,when:new Date().toISOString().slice(0,10),rows:incoming.length});
    if(/^live endpoint/.test(file)){const l={when:new Date().toISOString().slice(0,16).replace("T"," "),count:incoming.length,mode};setLast(l);try{localStorage.setItem(YKEY,JSON.stringify(l))}catch(e){}}
    setPend(null);
  };
  const D=pend&&pend.d;
  return <div>
    <Panel title="Excel data source" right={<div style={{display:"flex",gap:"var(--space-2)"}}>
      <button className="btn btn-secondary" onClick={()=>downloadWorkbook(data,"CMG IT Project Master — "+new Date().toISOString().slice(0,10)+".xlsx")}><I n="down" s={15}/>Export workbook</button>
      <button className="btn btn-primary" onClick={()=>inp.current.click()}><I n="up" s={15}/>Import workbook</button></div>}>
      <input ref={inp} type="file" accept=".xlsx" style={{display:"none"}} onChange={e=>{take(e.target.files[0]);e.target.value=""}}/>
      <div className={"dropzone"+(drop?" over":"")} onDragOver={e=>{e.preventDefault();setDrop(true)}} onDragLeave={()=>setDrop(false)}
        onDrop={e=>{e.preventDefault();setDrop(false);take(e.dataTransfer.files[0])}} onClick={()=>inp.current.click()}>
        <b>{busy?"Reading workbook…":"Drop the .xlsx here"}</b>
        <span className="count">Sheet “{XL_SHEET}” · matched on the ID column · read in this browser, nothing is uploaded</span>
      </div>
      {err&&<div className="err">{err}</div>}
      <dl className="kv" style={{marginBottom:0}}>
        <dt>Loaded from</dt><dd>{src.file}</dd>
        <dt>Last import</dt><dd>{src.when} · {src.rows} rows</dd>
        <dt>Live records</dt><dd>{data.length} ({data.filter(p=>p.stage==="project").length} projects · {data.filter(p=>p.stage==="demand").length} demand)</dd>
        <dt>SharePoint location</dt><dd><div className="pedit-row"><TI v={src.url} set={v=>save({...src,url:v})} placeholder="https://…sharepoint.com/…/2026 Project.xlsx"/>
          {src.url?<a className="btn btn-secondary" href={src.url} target="_blank" rel="noopener">Open</a>:null}</div></dd>
      </dl>
    </Panel>
    {D&&<Panel title={"Review import — "+pend.file} right={<div style={{display:"flex",gap:"var(--space-2)"}}>
        <button className="btn btn-ghost" onClick={()=>setPend(null)}>Discard</button>
        <button className="btn btn-secondary" onClick={()=>commit("merge")}>Merge changes</button>
        <button className="btn btn-primary" onClick={()=>commit("replace")}>Replace all {pend.incoming.length} rows</button></div>}>
      <div className="grid kpis" style={{"--n":4,borderTop:"2px solid var(--color-text)"}}>
        <Kpi n={D.added.length} l="New rows" d="not in the dashboard yet"/>
        <Kpi n={D.changed.length} l="Changed rows" d="field values differ"/>
        <Kpi n={D.same.length} l="Unchanged" d="identical to the live record"/>
        <Kpi n={D.removed.length} l="Not in workbook" d="merge keeps · replace drops"/>
      </div>
      {(D.added.length||D.changed.length||D.removed.length)?
        <div className="tablewrap" style={{border:0,maxHeight:420}}><table className="table"><thead><tr><th>Row</th><th>Project</th><th>Function</th><th>What changes</th></tr></thead><tbody>
        {D.added.map(p=><tr key={"a"+p.code}><td><span className="tag tag-accent">New</span></td><td><div className="pname">{p.name}</div><div className="pcode">{p.code}</div></td><td style={{fontSize:11}}>{p.bu}</td><td className="count">Added as {p.stage==="demand"?"demand · "+p.demandStage:"project · "+p.phase}</td></tr>)}
        {D.changed.map(c=><tr key={"c"+c.next.code}><td><span className="tag tag-outline">Changed</span></td><td><div className="pname">{c.next.name}</div><div className="pcode">{c.next.code}</div></td><td style={{fontSize:11}}>{c.next.bu}</td>
          <td className="count">{c.fields.slice(0,4).map(f=><div key={f}><b>{f}</b>: {String(c.old[f]||"—")} → {String(c.next[f]||"—")}</div>)}{c.fields.length>4?<div>+{c.fields.length-4} more</div>:null}</td></tr>)}
        {D.removed.map(p=><tr key={"r"+p.code}><td><span className="tag tag-neutral">Missing</span></td><td><div className="pname">{p.name}</div><div className="pcode">{p.code}</div></td><td style={{fontSize:11}}>{p.bu}</td><td className="count">Not present in the imported workbook</td></tr>)}
      </tbody></table></div>:<div className="count">The workbook matches the live data exactly — nothing to apply.</div>}
    </Panel>}
    <SsoPanel/>
    <Panel title="Central store — one shared copy for everyone" right={<span className="count">{cc.read||cc.write?"connected":"not connected"}</span>}>
      <div className="count" style={{maxWidth:"92ch"}}>Without this, every browser keeps its own edits. With it, edits are written through to one shared record and everyone reads the same portfolio. Both endpoints are optional — set the read one for shared viewing, the write one for shared editing. See <b>Central backend — build guide</b> for the SharePoint List and flows behind them.</div>
      <dl className="kv" style={{marginBottom:0}}>
        <dt>Read endpoint (GET)</dt><dd><TI v={cc.read} set={v=>setCC({read:v.trim()})} placeholder="https://prod-xx.logic.azure.com/…/read?sig=…"/>
          <div className="fhint">Returns <code>{"{ rows: [...], updated }"}</code>. Polled while the page is open if a refresh interval is set.</div></dd>
        <dt>Write endpoint (POST)</dt><dd><TI v={cc.write} set={v=>setCC({write:v.trim()})} placeholder="https://prod-xx.logic.azure.com/…/write?sig=…"/>
          <div className="fhint">Receives one changed record at a time: <code>{"{ code, fields, note, by, at }"}</code>. Failed writes queue in this browser and retry — nothing is lost offline.</div></dd>
        <dt>Auto-refresh</dt><dd><div className="chipset">{[0,60,300,900].map(s=><button key={s} className="chip" aria-pressed={(cc.poll||0)===s} onClick={()=>setCC({poll:s})}>{s?(s<300?"1 min":s/60+" min"):"Off"}</button>)}</div></dd>
        <dt>Queued writes</dt><dd>{loadQueue().length?loadQueue().length+" waiting to send":"none"}</dd>
      </dl>
      <div className="reconbar">Both URLs carry their own access signature — treat them as credentials. They are saved in this browser only, never written into the page.</div>
    </Panel>
    <Panel title="Live sync — Excel master via Power Automate" right={<div style={{display:"flex",alignItems:"center",gap:"var(--space-3)"}}>
      {!ep.trim()&&<span className="count">Paste a flow URL below to enable this</span>}
      <button className="btn btn-primary" disabled={!ep.trim()||syncing} onClick={pull}><I n="down" s={15}/>{syncing?"Syncing…":"Sync now"}</button></div>}>
      <div className="count" style={{maxWidth:"92ch"}}>Point this at a Power Automate flow that returns the rows of the <b>PROJECT</b> table in <b>CMG IT Project Master 2026.xlsx</b> as JSON. Sync now pulls the flow, shows the same diff as a file import, and you choose merge or replace — nothing changes until you apply it.</div>
      <dl className="kv" style={{marginBottom:0}}>
        <dt>Flow endpoint (HTTP GET)</dt><dd><div className="pedit-row"><TI v={ep} set={setEndpoint} placeholder="https://prod-xx.westus.logic.azure.com/workflows/…?api-version=2016-06-01&amp;sig=…"/>
          {ep.trim()?<button className="btn btn-secondary" onClick={()=>setEndpoint("")}>Clear</button>:null}</div>
          <div className="fhint">Saved in this browser only. The URL contains its own access signature — treat it as a credential and do not publish it.</div></dd>
        <dt>Last live sync</dt><dd>{last.when?last.when+" · "+last.count+" rows · "+last.mode:"never — no flow connected yet"}</dd>
        <dt>On page load</dt><dd>{ep.trim()?"This endpoint is tried first, then data.json beside the page.":"No endpoint set — the page uses data.json beside it, then the built-in snapshot."}</dd>
      </dl>
      {serr&&<div className="err">{serr}</div>}
      <div className="fsec">The flow — four actions</div>
      <table className="table"><tbody>
        <tr><td style={{width:"34%"}}><b>1 · When an HTTP request is received</b><div className="pcode">Method GET. No app registration needed — the trigger issues its own signed URL. Copy that URL into the field above after the first save.</div></td>
          <td className="count">Restrict who can call it with the flow's <b>Who can trigger</b> setting; the URL alone grants read access.</td></tr>
        <tr><td><b>2 · Excel Online (Business) — List rows present in a table</b><div className="pcode">Location: SharePoint site <b>CMGITProject</b> · Library: Shared Documents · File: IT Project 2026/CMG IT Project Master 2026.xlsx · Table: the PROJECT sheet's table.</div></td>
          <td className="count">The sheet must be a real Excel table (select the range → Ctrl+T) or this action cannot see it. Keep the header names exactly as they are — the dashboard matches on them.</td></tr>
        <tr><td><b>3 · Select (optional)</b><div className="pcode">Only needed if you want to drop columns before sending. Leave it out to pass the table straight through.</div></td>
          <td className="count">Rows over ~500 need pagination switched on in the Excel action's settings.</td></tr>
        <tr><td><b>4 · Response</b><div className="pcode">Status 200 · Headers <b>Content-Type: application/json</b> and <b>Access-Control-Allow-Origin: *</b> · Body <code>{"{ \"updated\": \"@{utcNow('yyyy-MM-dd')}\", \"rows\": @{body('List_rows_present_in_a_table')?['value']} }"}</code></div></td>
          <td className="count">The CORS header is what lets this page read the flow from a browser. Without it Sync now fails with a reach error.</td></tr>
      </tbody></table>
      <div className="count" style={{marginTop:"var(--space-3)"}}>Add a second flow on a <b>Recurrence</b> trigger with the same two Excel actions plus <b>Create file</b> to write <b>data.json</b> beside the hosted page, and every viewer gets the refresh without pressing anything.</div>
    </Panel>
    <Panel title="Publishing a shared copy" right={<button className="btn btn-primary" onClick={()=>downloadShared(data,lists,"Published from the dashboard")}><I n="down" s={15}/>Export data.json</button>}>
      <div className="count" style={{maxWidth:"92ch"}}>Host this dashboard anywhere static — GitHub Pages, SharePoint, an internal web server — and put a <b>data.json</b> next to the page. Everyone opening the link then sees that one published snapshot instead of their own browser's copy. Re-publishing the file updates every viewer on their next load.</div>
      <dl className="kv" style={{marginBottom:0}}>
        <dt>Published snapshot</dt><dd>{pubDate?pubDate+" — this page is showing the published data":"none found next to this page — showing the built-in snapshot"}</dd>
        <dt>To publish</dt><dd>Export data.json above, commit or upload it beside the page, done — no rebuild needed.</dd>
        <dt>Still local</dt><dd>Edits made in the browser stay in that browser. Publishing is how a change reaches everyone.</dd>
      </dl>
    </Panel>
    <Panel title="Hosting options">
      <div className="count" style={{maxWidth:"92ch"}}>This page runs entirely in the browser, so it cannot sign in to SharePoint and read a file by itself. How to get it in front of people:</div>
      <table className="table" style={{marginTop:"var(--space-3)"}}><tbody>
        <tr><td style={{width:"46%"}}><b>GitHub Pages — public or org-restricted link</b><div className="pcode">Commit the page, its scripts and data.json to the repo, switch Pages on. Everyone with the link sees the same published snapshot, and every update is a versioned commit.</div></td>
          <td className="count">Free, no server to run. A public repo means a public link — use a private repo with GitHub Enterprise, or an internal host, if the portfolio is confidential.</td></tr>
        <tr><td><b>SharePoint / Teams</b><div className="pcode">Upload the standalone file to a document library and share the link — access follows your existing Microsoft permissions.</div></td>
          <td className="count">Best fit when only CMG staff should see it.</td></tr>
        <tr><td><b>Manual workbook refresh</b><div className="pcode">Download the master from SharePoint, drop it above, review the diff, apply. Export the workbook back and upload it to the same location.</div></td>
          <td className="count">No IT work. Suits a weekly or monthly refresh cadence.</td></tr>
        <tr><td><b>Automated — needs a deployment</b><div className="pcode">Host this dashboard, then have IT connect the SharePoint file through Microsoft Graph, or push rows from a SharePoint List with Power Automate.</div></td>
          <td className="count">Recommended: move the master to a SharePoint List first — it syncs cleanly, handles concurrent editing and carries its own version history. This build is the working specification for that.</td></tr>
      </tbody></table>
      <div className="count" style={{marginTop:"var(--space-3)"}}>Exported workbooks carry an extra <b>DEMAND STAGE</b> column so the governance step of every item survives the round trip. All other columns keep your original names and order.</div>
    </Panel>
  </div>;
}

function Config({lists,setLists,data,rename,apply,pubDate}){
  const onAdd=(kind,v)=>{if(!v||lists[kind].includes(v))return;setLists({...lists,[kind]:[...lists[kind],v].sort()})};
  const onRemove=(kind,v)=>setLists({...lists,[kind]:lists[kind].filter(x=>x!==v)});
  const onRename=(kind,from,to)=>{if(!to||to===from)return;
    setLists({...lists,[kind]:[...new Set(lists[kind].map(x=>x===from?to:x))].sort()});
    rename(FIELD[kind],from,to)};
  const orphan=Object.keys(FIELD).flatMap(k=>[...new Set(data.map(p=>p[FIELD[k]]))].filter(v=>v&&!lists[k].includes(v)).map(v=>[k,v]));
  return <div>
    <DataSource data={data} apply={apply} lists={lists} pubDate={pubDate}/>
    <Panel title="Master lists">
      <div className="count" style={{maxWidth:"92ch"}}>These lists fill the filters and the intake form. They are seeded from the 2026 project master and saved on this device. Renaming a value rewrites the field on every matching project and demand item; values still in use cannot be removed.</div>
      {orphan.length>0&&<div className="err" style={{marginTop:"var(--space-2)"}}>Values on records but missing from the lists: {orphan.map(([k,v])=>LABEL[k]+" “"+v+"”").join(", ")}</div>}
    </Panel>
    <div className="grid three">
      {["bu","owners","teams"].map(k=><ListEditor key={k} kind={k} items={lists[k]} data={data} onAdd={onAdd} onRename={onRename} onRemove={onRemove}/>)}
    </div>
  </div>;
}
Object.assign(window,{Config,DataSource,loadLists,syncLists,LKEY});
