/* Shared data — a hosted copy (GitHub Pages, SharePoint, Cloud Run, any web server)
   serves one snapshot to every viewer instead of each browser keeping its own.
   Two sources, tried in order: a live JSON endpoint, then a static file beside the page. */
const SHARED_FILE="data.json";
const SHARED_API=""; /* e.g. "https://cmg-portfolio-api-xxxx.a.run.app/api/projects" — leave empty to use the file only */
async function fetchOne(url){
  try{
    const r=await fetch(url,{cache:"no-store",credentials:"omit"});
    if(!r.ok)return null;
    const d=await r.json();
    const rows=Array.isArray(d)?d:d&&d.rows;
    if(!Array.isArray(rows)||!rows.length)return null;
    return Array.isArray(d)?{source:url,updated:new Date().toISOString().slice(0,10),count:rows.length,rows}:d;
  }catch(e){return null}
}
/* The live endpoint is set in Settings and kept per browser, so IT can change the flow
   URL without touching the page. Falls back to the static file beside the page. */
const EKEY="cmg-endpoint";
const loadEndpoint=()=>{try{return localStorage.getItem(EKEY)||SHARED_API}catch(e){return SHARED_API}};
const saveEndpoint=u=>{try{u?localStorage.setItem(EKEY,u):localStorage.removeItem(EKEY)}catch(e){}};
async function fetchShared(){
  const api=loadEndpoint();
  if(api){const live=await fetchOne(api);if(live)return {...live,live:true}}
  return await fetchOne(SHARED_FILE);
}
/* One explicit pull, used by the Sync button. Throws with a readable reason so the
   panel can show what went wrong instead of failing silently. */
async function syncFromEndpoint(url){
  if(!/^https:\/\//i.test(url))throw new Error("The endpoint must be an https:// URL.");
  let r;
  try{r=await fetch(url,{cache:"no-store",credentials:"omit"})}
  catch(e){throw new Error("Could not reach the endpoint. Usually this is CORS — the flow's Response action needs an Access-Control-Allow-Origin header, or the URL is wrong / expired.")}
  if(!r.ok)throw new Error("The endpoint answered HTTP "+r.status+(r.statusText?" "+r.statusText:"")+". Check the flow run history in Power Automate.");
  let d;
  try{d=await r.json()}catch(e){throw new Error("The response was not JSON. The Response action must return application/json.")}
  const raw=Array.isArray(d)?d:(d&&(d.rows||d.value));
  if(!Array.isArray(raw)||!raw.length)throw new Error("The response carried no rows. Check that the Excel table is not empty and that the flow returns the table rows.");
  return {raw,updated:(d&&d.updated)||new Date().toISOString().slice(0,10),count:raw.length,source:url};
}
function buildShared(rows,lists,note){
  return JSON.stringify({source:"CMG IT 2026 project master",updated:new Date().toISOString().slice(0,10),
    note:note||"",count:rows.length,lists,rows},null,1);
}
function downloadShared(rows,lists,note){
  const a=document.createElement("a");
  a.href=URL.createObjectURL(new Blob([buildShared(rows,lists,note)],{type:"application/json"}));
  a.download="data.json";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000);
}
Object.assign(window,{fetchShared,syncFromEndpoint,loadEndpoint,saveEndpoint,buildShared,downloadShared,SHARED_FILE,SHARED_API,EKEY});
