/* Portfolio reconciliation model for the 2026 dashboard.
   Five dimensions are kept separate: demand ORIGIN (Plan/Unplanned), portfolio STATE,
   delivery STATUS, project HEALTH and PRIORITY. Nothing is double-counted:
   Committed + Still in Demand + Cancelled + Postponed = Total portfolio. */
const AS_OF="2026-08-26";
const originOf=p=>p.type==="UNPLAN 2026"?"Unplanned":"Plan";
/* Status is the single lifecycle field — Cancelled and Postponed live only there, for
   demand and projects alike. Health is derived, never stored, so the two never disagree. */
const isCancelled=p=>p.phase==="Cancelled";
const isPostponed=p=>!isCancelled(p)&&p.phase==="Postponed";
const isCommitted=p=>p.stage==="project"&&!isCancelled(p)&&!isPostponed(p);
const isStillDemand=p=>p.stage!=="project"&&!isCancelled(p)&&!isPostponed(p);
const stateOf=p=>isCancelled(p)?"Cancelled":isPostponed(p)?"Postponed":isCommitted(p)?"Committed":"Still in Demand";
const DELIVERY=["Delivered / Go-Live","In Progress","Not Started"];
const deliveryOf=p=>p.phase==="Go-Live"?"Delivered / Go-Live":p.phase==="In-Progress"?"In Progress":"Not Started";
const HEALTH3=["On Track","At Risk","Overdue"];
/* Finished work has no health left to judge — it reports as Delivered, which is why
   the overdue test must never see it. */
/* Target year drives carry-over: anything not finishing in 2026 carries into the next
   year by definition, so nobody has to maintain a flag. */
/* The portfolio year is the year the work was PLANNED in — it comes from the TYPE
   column (PLAN 2026, UNPLAN 2027, …), which is how the master workbook separates one
   year's book of work from the next. The active year is chosen in the topbar; every
   label and every "carries over" test reads from it, so adding 2027 needs no new code. */
const PORTFOLIO_YEARS=[2026,2027];
let ACTIVE_YEAR=2026,ALL_YEARS=false;
const activeYear=()=>ACTIVE_YEAR;
/* Labels must not claim a single year when every year is on screen. */
const yearLabel=()=>ALL_YEARS?"all years":String(ACTIVE_YEAR);
const setActiveYear=(y,all)=>{ACTIVE_YEAR=Number(y)||2026;ALL_YEARS=!!all};
const portfolioYearOf=p=>Number((String(p.type||"").match(/(20\d\d)/)||[])[1])||Number(String(p.golive||"").slice(0,4))||ACTIVE_YEAR;
const targetYearOf=p=>Number(String(p.golive||"").slice(0,4))||ACTIVE_YEAR;
const carriesOut=p=>targetYearOf(p)>ACTIVE_YEAR&&!isCancelled(p);
/* Two different questions, deliberately not the same test:
   — carryMoney: was this planned on an earlier year's budget? (drives the budget split)
   — isCarryYear: is it still live and therefore part of the active year's book of work?
   A 2025 project delivered in 2026 spent carry money but does not follow us into 2027. */
const carryMoney=p=>portfolioYearOf(p)<ACTIVE_YEAR;
/* Delivered counts too: a 2025-planned project that went live in 2026 was delivered in
   2026's book — dropping it hid the record entirely and made it impossible to open. */
const isCarryYear=p=>carryMoney(p)&&targetYearOf(p)>=ACTIVE_YEAR;
/* The year a postponed record actually lands in, taken from its own target date. */
const postponedToOf=p=>Math.max(targetYearOf(p),portfolioYearOf(p)+1);
/* Health is derived for active (undelivered committed) work only: past its target date is
   Overdue; unresolved review or a near target with little progress is At Risk. */
function healthOf(p){
  if(deliveryOf(p)==="Delivered / Go-Live")return "Delivered";
  if(p.golive<AS_OF)return "Overdue";
  if(p.blocker)return "At Risk";
  if(p.stage!=="project")return "At Risk";
  const days=(new Date(p.golive+"T00:00:00")-new Date(AS_OF+"T00:00:00"))/864e5;
  if(days<=60&&(p.pct||0)<50)return "At Risk";
  return "On Track";
}
/* Approved and planned are separate columns in the master workbook — never fall back
   from one to the other, or an unapproved project's planned budget reads as approved. */
const amounts=p=>({approved:p.approvedBudget||0,requested:p.estBudget||0,sales:p.salesBenefit||0,opex:p.costBenefit||0});
/* Budget year: rows typed PLAN 2025 are work carried into 2026 with 2025 money — their
   planned budget is carry, not new 2026 planning. The two never overlap. */
const isCarry=p=>carryMoney(p);
function buildPortfolio(rows){
  const total=rows.length;
  const committed=rows.filter(isCommitted),stillDemand=rows.filter(isStillDemand);
  const cancelled=rows.filter(isCancelled),postponed=rows.filter(isPostponed);
  const delivered=committed.filter(p=>deliveryOf(p)==="Delivered / Go-Live");
  const inProgress=committed.filter(p=>deliveryOf(p)==="In Progress");
  const notStarted=committed.filter(p=>deliveryOf(p)==="Not Started");
  const active=[...inProgress,...notStarted];
  const health=HEALTH3.map(k=>({k,n:active.filter(p=>healthOf(p)===k).length}));
  const sum=(g,f)=>g.reduce((s,p)=>s+f(amounts(p)),0);
  return {total,rows,
    plan:rows.filter(p=>originOf(p)==="Plan").length,unplan:rows.filter(p=>originOf(p)==="Unplanned").length,
    committed,stillDemand,cancelled,postponed,delivered,inProgress,notStarted,active,health,
    carryOut:rows.filter(carriesOut),
    postponedTo:[...new Set(rows.filter(isPostponed).map(postponedToOf))].sort(),
    byYear:[...new Set(rows.map(targetYearOf))].sort().map(y=>({y,n:rows.filter(r=>targetYearOf(r)===y).length})),
    pct:committed.length?Math.round(delivered.length/committed.length*100):0,
    avgPct:committed.length?Math.round(committed.reduce((s,p)=>s+(p.pct||0),0)/committed.length):0,
    demandPlan:stillDemand.filter(p=>originOf(p)==="Plan").length,
    demandUnplan:stillDemand.filter(p=>originOf(p)==="Unplanned").length,
    fin:{approved:sum(committed,m=>m.approved),requested:sum(committed,m=>m.requested),
      sales:sum(committed,m=>m.sales),opex:sum(committed,m=>m.opex)},
    /* Three separate budget figures across the whole filtered portfolio, deliberately
       not mixed: planned 2026, carry from 2025, and what is actually approved. */
    bud:{year:ACTIVE_YEAR,
      planned2026:sum(rows.filter(r=>!isCarry(r)),m=>m.requested),
      carry2025:sum(rows.filter(isCarry),m=>m.requested),
      carryFromYears:[...new Set(rows.filter(isCarry).map(portfolioYearOf))].sort(),
      plannedAll:sum(rows,m=>m.requested),
      approved:sum(rows,m=>m.approved),
      actual:rows.reduce((s,r)=>s+(r.spent||0),0),
      carryN:rows.filter(isCarry).length,
      approvedN:rows.filter(r=>(r.approvedBudget||0)>0).length,
      committedNoApproval:committed.filter(r=>!(r.approvedBudget>0)).length},
    reconciles:committed.length+stillDemand.length+cancelled.length+postponed.length===total};
}
Object.assign(window,{AS_OF,yearLabel,isCarry,carryMoney,isCarryYear,postponedToOf,PORTFOLIO_YEARS,activeYear,setActiveYear,portfolioYearOf,targetYearOf,carriesOut,originOf,stateOf,deliveryOf,healthOf,DELIVERY,HEALTH3,buildPortfolio,isCommitted,isStillDemand,isCancelled,isPostponed});
