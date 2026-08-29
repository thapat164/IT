const TWEAK_DEFAULTS=/*EDITMODE-BEGIN*/{
  "frame": "ruled",
  "density": "standard",
  "palette": "cmg"
}/*EDITMODE-END*/;
const FRAME_NOTE={ruled:"Modernist: 2px black rules, edge-to-edge grid, nothing floats.",card:"Panels lift off a grey desk — hairline borders, radii, soft shadow.",bare:"Rules removed; whitespace and type weight carry the structure."};
const DENSITY_NOTE={compact:"Ops console — more rows on screen, smaller numerals.",standard:"As built.",airy:"Editorial scale — big numerals, generous margins."};
function DashTweaks(){
  const [t,setTweak]=useTweaks(TWEAK_DEFAULTS);
  useEffect(()=>{const r=document.documentElement;r.dataset.frame=t.frame;r.dataset.density=t.density;r.dataset.palette=t.palette},[t.frame,t.density,t.palette]);
  return <TweaksPanel>
    <TweakSection label="Structure"/>
    <TweakRadio label="Framing" value={t.frame} options={["ruled","card","bare"]} onChange={v=>setTweak("frame",v)}/>
    <div style={{fontSize:11,lineHeight:1.4,opacity:.65,margin:"-2px 0 10px"}}>{FRAME_NOTE[t.frame]}</div>
    <TweakSection label="Rhythm"/>
    <TweakRadio label="Density" value={t.density} options={["compact","standard","airy"]} onChange={v=>setTweak("density",v)}/>
    <div style={{fontSize:11,lineHeight:1.4,opacity:.65,margin:"-2px 0 10px"}}>{DENSITY_NOTE[t.density]}</div>
    <TweakSection label="Palette"/>
    <TweakColor label="Accent" value={t.palette==="cmg"?["#ec3013","#201e1d","#f3f2f2"]:t.palette==="ink"?["#201e1d","#6b6766","#f3f2f2"]:["#0b5cd5","#201e1d","#f3f2f2"]}
      options={[["#ec3013","#201e1d","#f3f2f2"],["#201e1d","#6b6766","#f3f2f2"],["#0b5cd5","#201e1d","#f3f2f2"]]}
      onChange={v=>setTweak("palette",v[0]==="#ec3013"?"cmg":v[0]==="#201e1d"?"ink":"signal")}/>
  </TweaksPanel>;
}
const __tw=document.createElement("div");document.body.appendChild(__tw);
ReactDOM.createRoot(__tw).render(<DashTweaks/>);
