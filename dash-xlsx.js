/* Excel back end — read and write the 2026 project master workbook in the browser.
   No server: the .xlsx is parsed here, diffed against the live data, and written back out. */
const XL_COLS=["ID","PROJECT","PROJECT SCOPE","FUNCTION","FUNCTION OWNER","IT TEAM","IT TEAM NAME","APP","TYPE OF PROJECTS","PROJECT SCALE","CMG PRIORITY","FUNCTION PRIORITY","IT TEAM PRIORITY","Group Direction/Control","CARRYOVER?","STATUS","SUGGESTION","START","END","TIMELINE TARGET","PROJECT PLANNED BUDGET (INVAT)","PROJECT APPROVED BUDGET (INVAT)","PROJECT ACTUAL (INVAT)","SALES BENEFIT","COST SAVING BENEFIT (OPEX) / YEAR","DEMAND STAGE"];
const XL_SHEET="PROJECT";

/* ---- zip ---- */
const CRCT=(()=>{const t=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0}return t})();
function crc32(u8){let c=0xFFFFFFFF;for(let i=0;i<u8.length;i++)c=CRCT[(c^u8[i])&0xFF]^(c>>>8);return (c^0xFFFFFFFF)>>>0}
function zip(files){
  const enc=new TextEncoder(),parts=[],central=[];let off=0;
  for(const f of files){
    const name=enc.encode(f.name),body=typeof f.data==="string"?enc.encode(f.data):f.data;
    const crc=crc32(body),lh=new DataView(new ArrayBuffer(30));
    lh.setUint32(0,0x04034b50,true);lh.setUint16(4,20,true);lh.setUint16(6,0x0800,true);lh.setUint16(8,0,true);
    lh.setUint32(14,crc,true);lh.setUint32(18,body.length,true);lh.setUint32(22,body.length,true);
    lh.setUint16(26,name.length,true);
    parts.push(new Uint8Array(lh.buffer),name,body);
    const ch=new DataView(new ArrayBuffer(46));
    ch.setUint32(0,0x02014b50,true);ch.setUint16(4,20,true);ch.setUint16(6,20,true);ch.setUint16(8,0x0800,true);
    ch.setUint32(16,crc,true);ch.setUint32(20,body.length,true);ch.setUint32(24,body.length,true);
    ch.setUint16(28,name.length,true);ch.setUint32(42,off,true);
    central.push(new Uint8Array(ch.buffer),name);
    off+=30+name.length+body.length;
  }
  let csize=0;central.forEach(p=>csize+=p.length);
  const eo=new DataView(new ArrayBuffer(22));
  eo.setUint32(0,0x06054b50,true);eo.setUint16(8,files.length,true);eo.setUint16(10,files.length,true);
  eo.setUint32(12,csize,true);eo.setUint32(16,off,true);
  return new Blob([...parts,...central,new Uint8Array(eo.buffer)],{type:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"});
}
async function unzip(buf){
  const u8=new Uint8Array(buf),dv=new DataView(u8.buffer);
  let e=-1;for(let i=u8.length-22;i>=0;i--)if(dv.getUint32(i,true)===0x06054b50){e=i;break}
  if(e<0)throw new Error("Not a valid .xlsx file.");
  const n=dv.getUint16(e+10,true);let off=dv.getUint32(e+16,true);const out={};
  const ent=[];
  for(let i=0;i<n;i++){const nl=dv.getUint16(off+28,true),el=dv.getUint16(off+30,true),cl=dv.getUint16(off+32,true);
    ent.push({name:new TextDecoder().decode(u8.slice(off+46,off+46+nl)),lho:dv.getUint32(off+42,true),m:dv.getUint16(off+10,true),cs:dv.getUint32(off+20,true)});off+=46+nl+el+cl}
  for(const x of ent){const lnl=dv.getUint16(x.lho+26,true),lel=dv.getUint16(x.lho+28,true),st=x.lho+30+lnl+lel;const sub=u8.slice(st,st+x.cs);
    out[x.name]=x.m===0?new TextDecoder().decode(sub):await new Response(new Blob([sub]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).text()}
  return out;
}
const esc=s=>String(s==null?"":s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
const unesc=s=>String(s==null?"":s).replace(/&amp;/g,"&").replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/\s+/g," ").trim();
const colName=i=>{let s="";i++;while(i>0){const m=(i-1)%26;s=String.fromCharCode(65+m)+s;i=(i-m-1)/26}return s};

/* ---- read ---- */
async function readWorkbook(file){
  const z=await unzip(await file.arrayBuffer());
  const wb=z["xl/workbook.xml"];if(!wb)throw new Error("No workbook found inside the file.");
  const sheets=[...wb.matchAll(/<sheet [^>]*name="([^"]*)"[^>]*r:id="(rId\d+)"/g)].map(m=>({name:unesc(m[1]),rid:m[2]}));
  const rels=z["xl/_rels/workbook.xml.rels"]||"";
  const relMap={};for(const m of rels.matchAll(/Id="(rId\d+)"[^>]*Target="([^"]*)"/g))relMap[m[1]]=m[2].replace(/^\/?xl\//,"").replace(/^\.\//,"");
  const strs=(z["xl/sharedStrings.xml"]?[...z["xl/sharedStrings.xml"].matchAll(/<si>([\s\S]*?)<\/si>/g)]:[])
    .map(m=>[...m[1].matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)].map(x=>unesc(x[1])).join(""));
  const pick=sheets.find(s=>s.name.toUpperCase()===XL_SHEET)||sheets.find(s=>/project/i.test(s.name))||sheets[0];
  const xml=z["xl/"+(relMap[pick.rid]||"worksheets/sheet1.xml")];
  if(!xml)throw new Error("Sheet “"+pick.name+"” could not be read.");
  const rows=[];
  for(const m of xml.matchAll(/<row r="(\d+)"[^>]*>([\s\S]*?)<\/row>/g)){
    const cells={};
    for(const c of m[2].matchAll(/<c r="([A-Z]+)\d+"([^>]*)>([\s\S]*?)<\/c>/g)){
      const t=(c[2].match(/t="([^"]+)"/)||[])[1],v=(c[3].match(/<v>([\s\S]*?)<\/v>/)||[])[1],
        is=(c[3].match(/<is>[\s\S]*?<t[^>]*>([\s\S]*?)<\/t>/)||[])[1];
      const val=t==="s"?strs[+v]:t==="inlineStr"?unesc(is):unesc(v);
      if(val!=null&&val!=="")cells[c[1]]=val;
    }
    if(Object.keys(cells).length)rows.push({r:+m[1],cells});
  }
  // header = first row carrying a recognised column name
  let hi=rows.findIndex(r=>Object.values(r.cells).some(v=>/^PROJECT$/i.test(v)));
  if(hi<0)hi=0;
  const hdr=rows[hi].cells;
  const recs=rows.filter(r=>r.r>rows[hi].r&&r.cells).map(r=>{const o={};for(const k in hdr)o[hdr[k]]=r.cells[k]||"";return o})
    .filter(o=>String(o["PROJECT"]||"").trim());
  return {sheet:pick.name,sheets:sheets.map(s=>s.name),headers:Object.values(hdr),rows:recs};
}

/* ---- map workbook rows onto dashboard records ---- */
const numOf=s=>{const n=Number(String(s).replace(/[^0-9.\-]/g,""));return isFinite(n)?n:0};
const tbc=s=>/tbc/i.test(String(s));
const m2d=(s,end)=>{const t=String(s||"").trim();if(!/^\d{4}-\d{1,2}$/.test(t))return null;const [y,m]=t.split("-").map(Number);
  return end?`${y}-${String(m).padStart(2,"0")}-${new Date(y,m,0).getDate()}`:`${y}-${String(m).padStart(2,"0")}-01`};
const SMAP={"IN-PROGRESS":"In-Progress","GO-LIVE":"Go-Live","NOT-STARTED":"Not-Started","POSTPONE":"Postponed","POSTPONED":"Postponed","CANCELLED":"Cancelled","CANCELED":"Cancelled","PROPOSAL":"Proposal","":"Not-Started"};
const prioOf=v=>{const s=String(v||"").trim().toUpperCase();if(s==="TOP5"||s==="TOP10")return s;const n=parseInt(s.replace(/[^0-9]/g,""));return isFinite(n)?(n<=5?"TOP5":"TOP10"):"N/A"};
function rowToRecord(r,i,today){
  const st=SMAP[String(r["STATUS"]||"").trim().toUpperCase()]||"Not-Started";
  const planned=numOf(r["PROJECT PLANNED BUDGET (INVAT)"]),approved=numOf(r["PROJECT APPROVED BUDGET (INVAT)"]),actual=numOf(r["PROJECT ACTUAL (INVAT)"]);
  const start=m2d(r["START"])||m2d(r["TIMELINE TARGET"])||"2026-01-01";
  const end=m2d(r["END"],1)||m2d(r["TIMELINE TARGET"],1)||"2026-12-31";
  const declared=String(r["DEMAND STAGE"]||"").trim();
  const dem=declared?declared!=="Approved":(st==="Proposal"||(st==="Not-Started"&&approved===0));
  let pct=0;
  if(st==="Go-Live")pct=100;
  else if(st==="In-Progress"){const a=+new Date(start),b=+new Date(end),n=+new Date(today);pct=Math.max(5,Math.min(95,Math.round((n-a)/(b-a)*100)))}
  else if(st==="Postponed")pct=10;
  const sug=String(r["SUGGESTION"]||"").trim();
  const it=parseInt(r["IT TEAM PRIORITY"]);
  let stage=declared&&DEMAND_STAGES.includes(declared)?declared:"Approved";
  if(dem&&!declared){
    if(/CANCEL|POSTPONE|HOLD/i.test(sug)||(!isFinite(it)&&!planned&&!approved))stage="Backlog";
    else if(approved>0||(isFinite(it)&&it<=3&&planned))stage=DEMAND_STAGES[3];
    else if(isFinite(it)&&it<=7&&planned)stage=DEMAND_STAGES[2];
    else if(planned)stage=DEMAND_STAGES[1];
    else stage=DEMAND_STAGES[0];
  }
  const overdue=st==="In-Progress"&&end<today;
  const health=stage==="Backlog"?"Backlog":st==="Go-Live"?"Delivered":st==="Cancelled"?"Cancelled":st==="Postponed"?"Postponed":dem?"Under Review":overdue?"Overdue":"On Track";
  const sales=r["SALES BENEFIT"],cost=r["COST SAVING BENEFIT (OPEX) / YEAR"];
  const bits=[];
  if(tbc(sales)||tbc(cost))bits.push("Benefit to be confirmed");
  else{if(numOf(sales)>0)bits.push("Sales benefit "+(numOf(sales)/1e6).toFixed(2)+"M THB");if(numOf(cost)>0)bits.push("OPEX saving "+(numOf(cost)/1e6).toFixed(2)+"M THB/yr")}
  if(!bits.length)bits.push(unesc(r["TYPE OF PROJECTS"])+" — delivery by "+unesc(r["TIMELINE TARGET"]||"2026-12"));
  const scope=unesc(r["PROJECT SCOPE"]);
  const ask=approved||planned;
  return {id:"X"+(1000+i),code:unesc(r["ID"]),name:unesc(r["PROJECT"]),
    stage:dem?"demand":"project",demandStage:stage,phase:dem?"Not-Started":st,health,
    bu:unesc(r["FUNCTION"]),requester:unesc(r["FUNCTION OWNER"]),owner:unesc(r["IT TEAM NAME"])||"Unassigned",team:unesc(r["IT TEAM"])||"—",
    app:unesc(r["APP"])||"—",type:unesc(r["TYPE OF PROJECTS"]),scale:unesc(r["PROJECT SCALE"])||"M",
    priority:prioOf(r["CMG PRIORITY"]),funcPriority:unesc(r["FUNCTION PRIORITY"])||"—",itPriority:unesc(r["IT TEAM PRIORITY"])||"—",
    groupDirection:/^Y/i.test(String(r["Group Direction/Control"]||"")),carryover:!/^no$/i.test(String(r["CARRYOVER?"]||"No")),
    salesBenefit:tbc(sales)?null:numOf(sales),costBenefit:tbc(cost)?null:numOf(cost),
    desc:scope&&!/^\d+$/.test(scope)?scope:"",target:bits.join(" · "),
    start,golive:end,timelineTarget:unesc(r["TIMELINE TARGET"]),pct,
    budget:approved||planned,estBudget:planned,approvedBudget:approved,spent:actual,
    ledger:dem?"":(ask<500000?"SIR":"IO / CAPEX"),suggestion:sug,submitted:start,updated:today,
    log:[{d:today,t:"Imported from workbook · status "+st+(sug?" · IT suggestion "+sug:""),by:"Excel import"}]};
}

/* ---- write ---- */
function recordToRow(p){
  const mm=s=>String(s||"").slice(0,7);
  return {"ID":p.code,"PROJECT":p.name,"PROJECT SCOPE":p.desc,"FUNCTION":p.bu,"FUNCTION OWNER":p.requester,
    "IT TEAM":p.team,"IT TEAM NAME":p.owner,"APP":p.app,"TYPE OF PROJECTS":p.type,"PROJECT SCALE":p.scale,
    "CMG PRIORITY":p.priority,"FUNCTION PRIORITY":p.funcPriority,"IT TEAM PRIORITY":p.itPriority,
    "Group Direction/Control":p.groupDirection?"Y":"N","CARRYOVER?":p.carryover?"Yes":"No",
    "STATUS":p.stage==="demand"?"Proposal":p.phase,"SUGGESTION":p.suggestion,
    "START":mm(p.start),"END":mm(p.golive),"TIMELINE TARGET":p.timelineTarget||mm(p.golive),
    "PROJECT PLANNED BUDGET (INVAT)":p.estBudget||0,"PROJECT APPROVED BUDGET (INVAT)":p.approvedBudget||0,
    "PROJECT ACTUAL (INVAT)":p.spent||0,
    "SALES BENEFIT":p.salesBenefit==null?"TBC":p.salesBenefit,"COST SAVING BENEFIT (OPEX) / YEAR":p.costBenefit==null?"TBC":p.costBenefit,
    "DEMAND STAGE":p.stage==="demand"?p.demandStage:"Approved"};
}
function buildWorkbook(records,stamp){
  const rows=[XL_COLS,...records.map(p=>{const o=recordToRow(p);return XL_COLS.map(c=>o[c])})];
  const body=rows.map((r,ri)=>"<row r=\""+(ri+1)+"\">"+r.map((v,ci)=>{
    const ref=colName(ci)+(ri+1);
    return typeof v==="number"&&isFinite(v)?`<c r="${ref}"><v>${v}</v></c>`:`<c r="${ref}" t="inlineStr"><is><t xml:space="preserve">${esc(v)}</t></is></c>`;
  }).join("")+"</row>").join("");
  const dim="A1:"+colName(XL_COLS.length-1)+rows.length;
  return zip([
    {name:"[Content_Types].xml",data:`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>`},
    {name:"_rels/.rels",data:`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`},
    {name:"xl/workbook.xml",data:`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="${XL_SHEET}" sheetId="1" r:id="rId1"/></sheets></workbook>`},
    {name:"xl/_rels/workbook.xml.rels",data:`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`},
    {name:"xl/styles.xml",data:`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="1"><font><sz val="11"/><name val="Calibri"/></font></fonts><fills count="1"><fill><patternFill patternType="none"/></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="1"><xf xfId="0"/></cellXfs></styleSheet>`},
    {name:"xl/worksheets/sheet1.xml",data:`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><dimension ref="${dim}"/><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><sheetData>${body}</sheetData></worksheet>`},
  ]);
}
function downloadWorkbook(records,name){
  const a=document.createElement("a");a.href=URL.createObjectURL(buildWorkbook(records));
  a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000);
}
/* ---- diff ---- */
const CMP=["name","bu","requester","owner","team","app","type","scale","priority","funcPriority","itPriority","phase","demandStage","start","golive","estBudget","approvedBudget","spent","desc","suggestion"];
function diff(current,incoming){
  const byCode=new Map(current.filter(p=>p.code).map(p=>[p.code,p]));
  const seen=new Set(),added=[],changed=[],same=[];
  incoming.forEach(n=>{
    const o=byCode.get(n.code);
    if(!o){added.push(n);return}
    seen.add(n.code);
    const fields=CMP.filter(k=>String(o[k]??"")!==String(n[k]??""));
    if(fields.length)changed.push({old:o,next:n,fields});else same.push(n);
  });
  const removed=current.filter(p=>p.code&&!incoming.some(n=>n.code===p.code));
  return {added,changed,same,removed};
}
Object.assign(window,{readWorkbook,rowToRecord,buildWorkbook,downloadWorkbook,diff,XL_COLS,XL_SHEET});
