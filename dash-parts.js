const {useState,useMemo,useRef,useEffect,useContext}=React;
const C=()=>[React.createElement("i",{className:"corner tl",key:1}),React.createElement("i",{className:"corner tr",key:2}),React.createElement("i",{className:"corner bl",key:3}),React.createElement("i",{className:"corner br",key:4})];
function Bp({as="div",className="",children,...p}){return React.createElement(as,{className:"blueprint "+className,...p},children,C())}
const Health=({v})=><span className="health"><i className={"dot "+HEALTH_CLASS[v]}></i>{v}</span>;
const Prio=({v})=><span className={"prio prio-"+((window.PRIO_CLASS&&PRIO_CLASS[v])||String(v).toLowerCase())}>{v}</span>;
const Meter=({v})=><span className="meter" title={v+"%"}><i style={{width:v+"%"}}></i></span>;
function Kpi({n,l,d}){return <Bp className="kpi"><div className="n">{n}</div><div className="l">{l}</div>{d&&<div className="d">{d}</div>}</Bp>}
function Panel({title,right,children,className=""}){return <Bp className={"panel "+className}><div style={{display:"flex",alignItems:"baseline",gap:12,marginBottom:"var(--space-3)"}}><h4 style={{margin:0}}>{title}</h4><span className="spacer"></span>{right}</div>{children}</Bp>}
const Ico={
 grid:"M3 3h7v7H3zM14 3h7v7h-7zM14 14h7v7h-7zM3 14h7v7H3z",
 list:"M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01",
 board:"M4 4h4v16H4zM10 4h4v10h-4zM16 4h4v13h-4z",
 clock:"M12 3a9 9 0 100 18 9 9 0 000-18zM12 7v5l3 2",
 chart:"M4 20V10M10 20V4M16 20v-7M22 20H2",
 plus:"M12 5v14M5 12h14",
 down:"M12 3v13m0 0l-4-4m4 4l4-4M4 21h16",
 up:"M12 21V8m0 0L8 12m4-4l4 4M4 3h16",
 x:"M18 6L6 18M6 6l12 12",
 search:"M11 4a7 7 0 100 14 7 7 0 000-14zM20 20l-4-4",
 filter:"M3 4h18l-7 8v7l-4-2v-5z",
 pencil:"M4 20h4l10-10-4-4L4 16v4zM14 6l4 4",
 route:"M6 3v12a3 3 0 003 3h6m0 0l-3-3m3 3l-3 3M6 3a2 2 0 100 4 2 2 0 000-4z",
 user:"M12 4a4 4 0 100 8 4 4 0 000-8zM4 21v-1a6 6 0 016-6h4a6 6 0 016 6v1",
 lock:"M6 11h12v9H6zM9 11V8a3 3 0 016 0v3",
 cog:"M12 9a3 3 0 100 6 3 3 0 000-6zM4 12H2m20 0h-2M12 4V2m0 20v-2M6.3 6.3L4.9 4.9m14.2 14.2l-1.4-1.4M17.7 6.3l1.4-1.4M4.9 19.1l1.4-1.4",
 chat:"M4 4h16v12H9l-5 4z",
 mail:"M3 6h18v12H3zM3 6l9 7 9-7",
 coin:"M4 7h16v10H4zM8 12h8M12 4v3m0 10v3",
};
function I({n,s=16}){return <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d={Ico[n]}/></svg>}
Object.assign(window,{Bp,Health,Prio,Meter,Kpi,Panel,I,useState,useMemo,useRef,useEffect,useContext});
