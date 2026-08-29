/* Microsoft 365 single sign-on (Entra ID).
   Browser-only auth code + PKCE — no client secret, nothing to leak from this page.
   IT registers a SPA app once and pastes the two IDs into Settings → Sign-in; the values
   are per-browser until they are baked into AUTH_DEFAULTS below for the hosted copy. */
/* The tenant can be addressed by domain, so IT only has to supply the client ID.
   A GUID still works if they prefer it. */
const AUTH_DEFAULTS={clientId:"",tenantId:"cmg.co.th",domain:"cmg.co.th"};
const AKEY="cmg-auth-cfg",SKIPKEY="cmg-auth-skip";
const MSAL_SRC="https://alcdn.msauth.net/browser/3.28.1/js/msal-browser.min.js";
function loadAuthCfg(){
  try{const s=JSON.parse(localStorage.getItem(AKEY)||"null");if(s&&typeof s==="object")return {...AUTH_DEFAULTS,...s}}catch(e){}
  return {...AUTH_DEFAULTS};
}
function saveAuthCfg(c){try{localStorage.setItem(AKEY,JSON.stringify(c))}catch(e){}}
const authConfigured=c=>!!(c&&c.clientId&&(c.tenantId||c.domain));

let _msalScript=null;
function loadMsal(){
  if(window.msal)return Promise.resolve(window.msal);
  if(_msalScript)return _msalScript;
  _msalScript=new Promise((res,rej)=>{
    const s=document.createElement("script");s.src=MSAL_SRC;s.async=true;
    s.onload=()=>window.msal?res(window.msal):rej(new Error("MSAL loaded but did not register."));
    s.onerror=()=>rej(new Error("Could not load the Microsoft sign-in library. Check network access to alcdn.msauth.net."));
    document.head.appendChild(s);
  });
  return _msalScript;
}
let _pca=null,_pcaKey="";
async function getPca(cfg){
  const key=cfg.clientId+"|"+cfg.tenantId;
  if(_pca&&_pcaKey===key)return _pca;
  const msal=await loadMsal();
  _pca=new msal.PublicClientApplication({
    auth:{clientId:cfg.clientId,authority:"https://login.microsoftonline.com/"+(cfg.tenantId||cfg.domain),
      redirectUri:location.href.split("#")[0].split("?")[0]},
    cache:{cacheLocation:"localStorage",storeAuthStateInCookie:false}});
  await _pca.initialize();
  _pcaKey=key;
  return _pca;
}
const SCOPES=["User.Read"];
/* Two initials from a display name, for the topbar avatar. */
function initialsOf(name){
  const parts=String(name||"").replace(/^K[.'’]\s*/i,"").split(/\s+/).filter(Boolean);
  return ((parts[0]||"?")[0]+((parts[1]||"")[0]||"")).toUpperCase();
}
function accountToUser(a){
  const upn=(a.username||"").toLowerCase();
  return {name:a.name||a.username,email:upn,initials:initialsOf(a.name||upn),tenantId:a.tenantId,oid:a.localAccountId};
}
/* PMO admins keep full edit rights; everyone else lands in their own function's view.
   Replace this with an Entra security group once IT can add a groups claim to the token. */
const PMO_ADMINS=["thapat.so@cmg.co.th"];
const roleFor=u=>u&&PMO_ADMINS.includes(u.email)?"admin":"user";

function useAuth(){
  const [cfg,setCfg]=useState(loadAuthCfg);
  const [user,setUser]=useState(null);
  const [phase,setPhase]=useState("checking");
  const [err,setErr]=useState("");
  const setConfig=c=>{const n={...cfg,...c};setCfg(n);saveAuthCfg(n);setErr("")};
  const skipped=()=>{try{return sessionStorage.getItem(SKIPKEY)==="1"}catch(e){return false}};
  useEffect(()=>{
    let dead=false;
    (async()=>{
      if(!authConfigured(cfg)){setPhase(skipped()?"skipped":"setup");return}
      setPhase("checking");
      try{
        const pca=await getPca(cfg);
        const redirect=await pca.handleRedirectPromise();
        const acct=(redirect&&redirect.account)||pca.getAllAccounts()[0];
        if(dead)return;
        if(!acct){setPhase(skipped()?"skipped":"signedout");return}
        const u=accountToUser(acct);
        if(cfg.domain&&!u.email.endsWith("@"+cfg.domain.toLowerCase())){
          await pca.logoutRedirect({account:acct,onRedirectNavigate:()=>false}).catch(()=>{});
          setErr(u.email+" is outside @"+cfg.domain+". Sign in with your CMG account.");
          setPhase("signedout");return;
        }
        pca.setActiveAccount(acct);
        setUser(u);setPhase("signedin");
      }catch(e){if(!dead){setErr(e.message||String(e));setPhase(skipped()?"skipped":"signedout")}}
    })();
    return()=>{dead=true};
  },[cfg.clientId,cfg.tenantId,cfg.domain]);
  const signIn=async()=>{
    setErr("");setPhase("working");
    try{
      const pca=await getPca(cfg);
      const res=await pca.loginPopup({scopes:SCOPES,prompt:"select_account",
        ...(cfg.domain?{loginHint:"",extraQueryParameters:{domain_hint:cfg.domain}}:{})});
      const u=accountToUser(res.account);
      if(cfg.domain&&!u.email.endsWith("@"+cfg.domain.toLowerCase())){
        await pca.logoutPopup({account:res.account}).catch(()=>{});
        throw new Error(u.email+" is outside @"+cfg.domain+". Sign in with your CMG account.");
      }
      pca.setActiveAccount(res.account);
      try{sessionStorage.removeItem(SKIPKEY)}catch(e){}
      setUser(u);setPhase("signedin");
    }catch(e){
      const m=e&&e.errorCode==="popup_window_error"?"The sign-in popup was blocked. Allow popups for this page, or host the dashboard and use redirect sign-in.":(e.message||String(e));
      setErr(m);setPhase("signedout");
    }
  };
  const signOut=async()=>{
    try{const pca=await getPca(cfg);const account=pca.getActiveAccount()||pca.getAllAccounts()[0];
      await pca.logoutPopup({account}).catch(()=>pca.clearCache())}catch(e){}
    setUser(null);setPhase(authConfigured(cfg)?"signedout":"setup");
  };
  const skip=()=>{try{sessionStorage.setItem(SKIPKEY,"1")}catch(e){}setPhase("skipped")};
  return {cfg,setConfig,user,phase,err,signIn,signOut,skip,configured:authConfigured(cfg)};
}

const TI=({v,set,...p})=><input className="pedit" value={v} onChange={e=>set(e.target.value)} {...p}/>;

/* Full-page gate. Nothing behind it renders until the user signs in or explicitly
   continues without SSO, so the hosted copy is closed by default. */
function SignInGate({auth}){
  const {cfg,setConfig,phase,err,signIn,skip,configured}=auth;
  const [setup,setSetup]=useState(!configured);
  const redirectUri=location.href.split("#")[0].split("?")[0];
  const busy=phase==="working"||phase==="checking";
  return <div className="gate">
    <div className="gatecard">
      <div className="gatebrand"><b>CMG<i> / </i>IT Portfolio</b><span>2026 project master</span></div>
      <h1>Sign in</h1>
      <p className="gatelede">This dashboard carries the 2026 project master — budgets, benefits and delivery status. Access is restricted to <b>@{cfg.domain}</b> accounts.</p>
      {err&&<div className="err">{err}</div>}
      {configured&&!setup&&<React.Fragment>
        <button className="btn btn-primary btn-block gatebtn" disabled={busy} onClick={signIn}>
          <I n="user" s={17}/>{busy?"Working…":"Sign in with Microsoft 365"}</button>
        <div className="gatemeta">Signed in with your CMG account — the same one you use for SharePoint and Outlook.</div>
      </React.Fragment>}
      {setup&&<div className="gatesetup">
        <div className="fsec">Entra ID application — IT setup</div>
        <p className="count">Register a <b>Single-page application</b> in Entra ID (Microsoft Entra admin centre → App registrations → New registration), add the redirect URI below, then paste the <b>Application (client) ID</b> from the app's Overview page. Nothing else is required — no client secret, no admin consent.</p>
        <dl className="kv">
          <dt>Application (client) ID</dt><dd><TI v={cfg.clientId} set={v=>setConfig({clientId:v.trim()})} placeholder="00000000-0000-0000-0000-000000000000"/></dd>
          <dt>Directory (tenant)</dt><dd><TI v={cfg.tenantId} set={v=>setConfig({tenantId:v.trim()})} placeholder="cmg.co.th"/>
            <div className="fhint">The domain works as the authority — a tenant GUID is optional.</div></dd>
          <dt>Allowed email domain</dt><dd><TI v={cfg.domain} set={v=>setConfig({domain:v.trim().replace(/^@/,"")})} placeholder="cmg.co.th"/></dd>
          <dt>Redirect URI to register</dt><dd><code className="uri">{redirectUri}</code><div className="fhint">Platform: Single-page application. Add one entry per host the dashboard is served from.</div></dd>
          <dt>API permission</dt><dd><code className="uri">Microsoft Graph → User.Read</code> <span className="count">(delegated, no admin consent needed)</span></dd>
        </dl>
      </div>}
      <div className="gateactions">
        {configured&&<button className="btn btn-ghost" onClick={()=>setSetup(s=>!s)}>{setup?"Back to sign in":"Configuration"}</button>}
        <span className="spacer"></span>
        <button className="btn btn-secondary" onClick={skip}>Continue without signing in</button>
      </div>
      <div className="gatefoot">Continuing without sign-in opens the local snapshot for this browser session only. Use it for review; the hosted copy should always require sign-in.</div>
    </div>
  </div>;
}
Object.assign(window,{useAuth,SignInGate,loadAuthCfg,saveAuthCfg,authConfigured,roleFor,initialsOf,PMO_ADMINS,AKEY});
