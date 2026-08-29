/* Sample portfolio — CMG central IT. Data only; no UI. */
const PHASES = ["Kick Off","Design","Build","SIT","UAT","Go-Live"];
const DEMAND_STAGES = ["Submitted","Screening","Business Case","Committee","Approved"];
const HEALTHS = ["On Track","At Risk","Blocked","On Hold","Delivered","Under Review"];
const PRIOS = ["Critical","High","Medium","Low"];
const BUS = ["ONLINE","RETAIL OPS","MERCHANDISING","SUPPLY CHAIN","MARKETING","CRM","FINANCE","HR","IT INFRA"];
const OWNERS = ["K. Thapat S.","K. Nattapong R.","K. Sirinya P.","K. Warit K.","K. Pimchanok T.","K. Anuchit L.","K. Kanyarat M.","K. Peerapat W.","K. Duangjai N.","K. Sarawut B."];
const HEALTH_CLASS = {"On Track":"h-ontrack","At Risk":"h-atrisk","Blocked":"h-blocked","On Hold":"h-hold","Delivered":"h-done","Under Review":"h-review"};

// name | bu | owner idx | vendor | phase | health | prio | start | go-live | budget(THB k) | target | description (TH)
const RAW = [
["Anchanto OMS Replacement","ONLINE",0,"Anchanto","Build","At Risk","Critical","2026-03-02","2026-09-30",8600,"Single order pool across all marketplaces; cut fulfilment SLA to 24h","เปลี่ยนระบบ OMS เดิมเป็น Anchanto รวมออเดอร์ทุกช่องทางไว้ที่เดียว"],
["Shopee/Lazada API Re-integration","ONLINE",1,"In-house","SIT","On Track","High","2026-04-01","2026-10-15",1900,"Zero manual order download by Q4","เชื่อม API มาร์เก็ตเพลสใหม่ ลดการดึงออเดอร์ด้วยมือ"],
["TikTok Shop Onboarding","ONLINE",1,"In-house","UAT","On Track","High","2026-02-16","2026-09-05",1200,"Live catalogue sync for 6 brands","เปิดร้าน TikTok Shop พร้อมซิงก์สินค้าอัตโนมัติ 6 แบรนด์"],
["D2C Web Store Replatform","ONLINE",2,"Shopify Plus","Design","On Track","Critical","2026-05-04","2027-01-30",12400,"+35% conversion on brand.com","ย้ายเว็บ D2C ขึ้น Shopify Plus ทุกแบรนด์"],
["Marketplace Price Guard","ONLINE",3,"Intelligence Node","Demand","On Track","Medium","2026-09-01","2027-02-27",2100,"Detect MAP breaches within 2h","ระบบเฝ้าระวังราคาขายต่ำกว่าที่กำหนดบนมาร์เก็ตเพลส"],
["Returns Automation Portal","ONLINE",4,"In-house","Kick Off","On Track","Medium","2026-08-03","2026-12-19",1650,"Cut return handling cost 40%","พอร์ทัลรับคืนสินค้าออนไลน์ ลดงานเอกสารหน้าร้าน"],
["POS Upgrade — 214 Counters","RETAIL OPS",5,"Cegid","Build","On Track","Critical","2026-01-12","2026-11-28",15800,"All counters on one POS version","อัปเกรด POS ทุกเคาน์เตอร์ให้เป็นเวอร์ชันเดียวกัน"],
["Mobile Stock Check App","RETAIL OPS",6,"In-house","Go-Live","Delivered","High","2025-11-03","2026-06-30",980,"Store staff see live stock in 3 taps","แอปเช็กสต็อกสำหรับพนักงานหน้าร้าน"],
["Queue & Appointment Booking","RETAIL OPS",6,"Qmatic","UAT","At Risk","Medium","2026-03-16","2026-09-19",1450,"Reduce walk-in wait to under 8 min","ระบบจองคิวและนัดหมายสำหรับช็อปหลัก"],
["Store Wi-Fi Refresh (Phase 2)","IT INFRA",8,"Aruba","SIT","On Track","Medium","2026-04-06","2026-10-31",5400,"98% coverage, guest portal on all sites","เปลี่ยนอุปกรณ์ Wi-Fi ร้านค้าเฟส 2"],
["Digital Signage Network","RETAIL OPS",5,"Samsung / Navori","Design","On Hold","Low","2026-06-01","2027-03-31",6900,"Central content push to 120 screens","จอดิจิทัลในร้าน สั่งเปลี่ยนคอนเทนต์จากส่วนกลาง"],
["Clienteling for Beauty Counters","CRM",2,"Salesforce","Build","On Track","High","2026-02-02","2026-10-09",7300,"BA sees full customer history at counter","เครื่องมือ Clienteling ให้ BA เห็นประวัติลูกค้า"],
["Loyalty Tier Redesign","CRM",4,"Salesforce","UAT","At Risk","Critical","2026-01-19","2026-09-12",4800,"New 4-tier program live before Q4 campaign","ปรับโครงสร้างสมาชิกใหม่ 4 ระดับ ก่อนแคมเปญ Q4"],
["Consent & PDPA Preference Centre","CRM",9,"OneTrust","Go-Live","Delivered","Critical","2025-09-01","2026-05-30",3600,"100% consent traceability","ศูนย์จัดการความยินยอมตาม PDPA"],
["Customer Data Platform","CRM",2,"Treasure Data","Design","On Track","Critical","2026-05-18","2027-04-30",18500,"Single customer ID across 11 brands","รวมข้อมูลลูกค้า 11 แบรนด์ให้เป็น ID เดียว"],
["LINE OA Consolidation","MARKETING",4,"In-house","Build","On Track","Medium","2026-04-20","2026-11-14",1350,"11 OAs to 4, shared broadcast quota","รวม LINE OA จาก 11 บัญชีเหลือ 4 บัญชี"],
["Campaign Calendar & Approval","MARKETING",7,"In-house","Kick Off","On Track","Medium","2026-07-06","2026-12-12",890,"One calendar for all brand campaigns","ปฏิทินแคมเปญและระบบอนุมัติงานการตลาด"],
["Digital Asset Management","MARKETING",7,"Bynder","Demand","On Track","Medium","2026-09-14","2027-03-20",5200,"Retire shared drives for brand assets","ระบบคลังไฟล์ภาพและวิดีโอของแบรนด์"],
["Influencer Spend Tracker","MARKETING",4,"In-house","Not Started","On Hold","Low","2026-10-05","2027-02-13",620,"Track ROI per KOL per brand","ติดตามงบและผลตอบแทนต่อ KOL"],
["Marketing Mix Modelling","MARKETING",3,"Nielsen","Design","At Risk","High","2026-03-09","2026-12-05",6400,"Reallocate 15% of media budget on evidence","วิเคราะห์ประสิทธิภาพสื่อเพื่อจัดสรรงบใหม่"],
["Merchandise Planning System","MERCHANDISING",3,"RELEX","Build","At Risk","Critical","2025-12-01","2026-10-24",22400,"Cut markdown 3pt, OTB in system","ระบบวางแผนสินค้าและงบจัดซื้อ (OTB)"],
["Assortment Localisation","MERCHANDISING",6,"RELEX","Demand","On Track","High","2026-09-21","2027-05-15",4100,"Store-cluster assortments by Q2","จัดชุดสินค้าตามกลุ่มสาขา"],
["Product Master Data Cleanup","MERCHANDISING",8,"In-house","SIT","On Track","High","2026-02-23","2026-09-26",1750,"Under 1% duplicate SKUs","ล้างข้อมูลสินค้าและลดรายการซ้ำ"],
["Vendor Portal (PO & ASN)","SUPPLY CHAIN",9,"SAP Ariba","Design","On Track","High","2026-04-13","2027-01-16",9700,"80% of POs confirmed in portal","พอร์ทัลคู่ค้า ยืนยัน PO และแจ้ง ASN"],
["WMS Wave Picking Optimisation","SUPPLY CHAIN",5,"Manhattan","Build","On Track","Medium","2026-03-23","2026-11-07",5600,"+22% picks per hour","ปรับปรุงการจัดพิกกิ้งในคลังสินค้า"],
["Inbound Dock Scheduling","SUPPLY CHAIN",5,"In-house","UAT","Blocked","Medium","2026-01-26","2026-08-29",1280,"No truck waiting over 45 min","ระบบจัดคิวรถเข้ารับ-ส่งสินค้าที่ท่า"],
["Store Replenishment Engine","SUPPLY CHAIN",3,"RELEX","Design","On Track","Critical","2026-06-08","2027-02-26",8900,"Reduce store OOS to under 4%","ระบบเติมสินค้าอัตโนมัติเข้าสาขา"],
["Last-mile Carrier Aggregator","SUPPLY CHAIN",1,"Shippop","SIT","On Track","High","2026-05-11","2026-11-21",2350,"Auto-pick cheapest carrier per parcel","เลือกขนส่งอัตโนมัติตามต้นทุนต่อพัสดุ"],
["SAP S/4HANA Finance Migration","FINANCE",0,"Accenture","Build","At Risk","Critical","2025-10-06","2027-03-31",46000,"Close books in 5 days post go-live","ย้ายระบบบัญชีขึ้น SAP S/4HANA"],
["E-Tax Invoice & Receipt","FINANCE",9,"Inet","Go-Live","Delivered","Critical","2025-08-04","2026-04-30",2900,"Full RD compliance, paperless","ใบกำกับภาษีอิเล็กทรอนิกส์ตามกรมสรรพากร"],
["Store Cash Reconciliation","FINANCE",9,"In-house","SIT","On Track","High","2026-03-30","2026-10-17",1180,"Daily recon by 10:00 next day","กระทบยอดเงินสดสาขารายวัน"],
["Landed Cost Automation","FINANCE",8,"In-house","Demand","On Track","Medium","2026-08-17","2027-01-23",1540,"Accurate margin per imported SKU","คำนวณต้นทุนนำเข้าอัตโนมัติต่อ SKU"],
["Budget & Forecast Workspace","FINANCE",7,"Anaplan","Kick Off","On Track","High","2026-07-20","2027-04-17",11200,"Replace 40+ budget spreadsheets","ระบบงบประมาณและพยากรณ์แทนไฟล์ Excel"],
["Expense Claim Mobile","FINANCE",7,"SAP Concur","UAT","On Track","Low","2026-02-09","2026-09-04",1420,"Claims approved within 3 days","แอปเบิกค่าใช้จ่ายพนักงาน"],
["HRIS Core Replacement","HR",4,"Workday","Design","On Track","Critical","2026-04-27","2027-06-30",26800,"One employee record for 6,400 staff","เปลี่ยนระบบ HR หลักสำหรับพนักงาน 6,400 คน"],
["Retail Workforce Scheduling","HR",6,"Quinyx","Build","At Risk","High","2026-01-05","2026-10-02",6300,"Cut overtime cost 12%","ระบบจัดตารางกะพนักงานหน้าร้าน"],
["Recruitment ATS","HR",6,"Workday","Demand","On Track","Medium","2026-09-07","2027-02-20",2600,"Time-to-hire under 30 days","ระบบสรรหาและติดตามผู้สมัคร"],
["E-Learning for BA Certification","HR",4,"Docebo","Kick Off","On Track","Low","2026-08-10","2027-01-09",1780,"90% BA certified each season","ระบบอบรมออนไลน์และรับรอง BA"],
["Attendance Face Scan Rollout","HR",8,"Hikvision","Go-Live","Delivered","Medium","2025-12-15","2026-06-12",2240,"All DCs and offices on face scan","ติดตั้งเครื่องสแกนใบหน้าบันทึกเวลา"],
["Data Warehouse Modernisation","IT INFRA",3,"Databricks","Build","On Track","Critical","2026-02-02","2027-01-15",19600,"Retire nightly batch, T+1 to T+0","ปรับปรุงคลังข้อมูลให้รายงานได้เร็วขึ้น"],
["Power BI Governance","IT INFRA",3,"Microsoft","SIT","On Track","Medium","2026-05-25","2026-11-27",1460,"Certified datasets only in exec reports","จัดระเบียบรายงาน Power BI และชุดข้อมูลรับรอง"],
["Identity & SSO Consolidation","IT INFRA",8,"Microsoft Entra","Build","On Track","High","2026-03-16","2026-12-11",4700,"SSO on 30 core apps, MFA everywhere","รวมระบบล็อกอินและบังคับใช้ MFA"],
["Endpoint EDR Deployment","IT INFRA",8,"CrowdStrike","UAT","On Track","Critical","2026-04-06","2026-10-08",5900,"Full coverage on 3,100 devices","ติดตั้งระบบป้องกันภัยบนอุปกรณ์ปลายทาง"],
["Legacy AS/400 Decommission","IT INFRA",0,"In-house","Design","Blocked","High","2026-06-15","2027-05-28",7400,"Turn off AS/400 and its 9 interfaces","ปลดระวางระบบ AS/400 และอินเทอร์เฟซ 9 จุด"],
["DR Site Failover Test Automation","IT INFRA",5,"VMware","Kick Off","On Track","Medium","2026-07-27","2027-01-30",3300,"Quarterly failover under 4h RTO","ทดสอบระบบสำรองอัตโนมัติทุกไตรมาส"],
["Network SD-WAN Migration","IT INFRA",5,"Cisco","Demand","On Track","High","2026-10-12","2027-06-18",13500,"All 214 sites on SD-WAN","เปลี่ยนโครงข่ายสาขาเป็น SD-WAN"],
["IT Service Desk Revamp","IT INFRA",9,"ServiceNow","Build","On Track","Medium","2026-03-02","2026-11-20",4200,"First-response under 30 min","ปรับปรุงระบบแจ้งปัญหาไอที"],
["Project Portfolio Dashboard","IT INFRA",0,"In-house","UAT","On Track","High","2026-06-22","2026-09-18",480,"One live view of all IT projects","แดชบอร์ดติดตามโครงการไอทีทั้งหมด"],
["Store Opening IT Kit Standard","RETAIL OPS",5,"In-house","Go-Live","Delivered","Medium","2025-10-20","2026-05-08",1620,"New store IT ready in 10 days","ชุดมาตรฐานงานไอทีสำหรับเปิดสาขาใหม่"],
["Omni Gift Card Platform","RETAIL OPS",2,"Givex","Design","On Track","High","2026-05-04","2026-12-26",3850,"One balance across store and online","บัตรของขวัญใช้ได้ทั้งหน้าร้านและออนไลน์"],
["Buy Online Pick-up In Store","ONLINE",2,"In-house","Build","At Risk","Critical","2026-02-16","2026-10-30",5100,"BOPIS in 60 flagship stores","ซื้อออนไลน์รับที่ร้าน 60 สาขาหลัก"],
["Warranty & Service Tracking","RETAIL OPS",6,"In-house","Not Started","On Hold","Low","2026-11-02","2027-04-16",1120,"Customer sees repair status online","ติดตามสถานะงานซ่อมและการรับประกัน"],
["Contract Lifecycle Management","FINANCE",9,"Icertis","Demand","On Track","Medium","2026-09-28","2027-05-21",6100,"All vendor contracts searchable","ระบบจัดการสัญญาคู่ค้าแบบค้นหาได้"],
["RPA — Invoice Matching","FINANCE",7,"UiPath","SIT","On Track","Medium","2026-04-13","2026-10-23",1980,"Automate 70% of 3-way matches","หุ่นยนต์จับคู่ใบแจ้งหนี้อัตโนมัติ"],
["Sustainability Reporting Data","FINANCE",3,"In-house","Not Started","On Track","Medium","2026-11-16","2027-06-25",2450,"Scope 1-2 data ready for assurance","รวบรวมข้อมูลความยั่งยืนเพื่อรายงาน"],
["Brand Site SEO Rebuild","MARKETING",1,"Wunderman","Kick Off","On Track","Low","2026-08-24","2027-01-22",1340,"Organic traffic +45%","ปรับโครงสร้างเว็บแบรนด์เพื่อ SEO"],
["Social Listening Console","MARKETING",4,"Wisesight","Go-Live","Delivered","Low","2025-11-17","2026-05-22",980,"Daily sentiment per brand","ระบบฟังเสียงผู้บริโภคบนโซเชียล"],
["Marketplace Content Factory","ONLINE",7,"In-house","Build","On Track","Medium","2026-05-18","2026-12-04",1560,"Publish 400 SKU pages a month","สายงานผลิตคอนเทนต์สินค้าสำหรับมาร์เก็ตเพลส"],
["Store Traffic Counter Analytics","RETAIL OPS",3,"Xovis","SIT","At Risk","Medium","2026-03-09","2026-09-25",2870,"Conversion rate per store per hour","วิเคราะห์จำนวนผู้เข้าร้านต่อชั่วโมง"],
["Employee Service Portal","HR",7,"ServiceNow","Design","On Track","Medium","2026-06-01","2027-02-06",3450,"HR requests self-service 70%","พอร์ทัลบริการพนักงานแบบบริการตนเอง"],
["Supplier Quality Audit App","SUPPLY CHAIN",6,"In-house","Not Started","On Track","Low","2026-10-19","2027-03-27",760,"Paperless DC inbound audits","แอปตรวจคุณภาพสินค้ารับเข้า"],
["Franchise Reporting Pack","MERCHANDISING",8,"In-house","UAT","On Track","Medium","2026-04-20","2026-09-11",690,"Monthly pack auto-sent to 18 partners","รายงานรายเดือนส่งอัตโนมัติให้พาร์ตเนอร์ 18 ราย"],
["Duty-Free Channel Integration","MERCHANDISING",1,"In-house","Demand","On Track","Low","2026-09-14","2027-04-10",1870,"Separate pricing book for travel retail","แยกโครงสร้างราคาสำหรับช่องทางดิวตี้ฟรี"],
["Cross-border Marketplace Pilot","ONLINE",1,"Anchanto","Kick Off","On Track","Medium","2026-08-03","2027-02-19",2980,"Pilot 2 SEA markets","ทดลองขายข้ามประเทศ 2 ตลาดในอาเซียน"],
];
const PHASE_PCT = {"Not Started":0,"Demand":6,"Kick Off":14,"Design":32,"Build":58,"SIT":74,"UAT":88,"Go-Live":100};
function seeded(i,mod){return (i*2654435761)%mod}
const PROJECTS = RAW.map((r,i)=>{
  const [name,bu,oi,vendor,phase,health,prio,start,golive,budget,target,desc]=r;
  const base=PHASE_PCT[phase];
  const pct=phase==="Go-Live"?100:Math.max(0,Math.min(97,base+(seeded(i+3,13)-6)));
  const burn=phase==="Go-Live"?0.94+seeded(i,7)/100:(pct/100)*(health==="At Risk"||health==="Blocked"?1.14:0.92)+0.02;
  return {id:"P"+String(1001+i),code:"CMG-"+(2026)+"-"+String(101+i),name,bu,owner:OWNERS[oi],vendor,phase,health,priority:prio,start,golive,pct,
    budget:budget*1000,spent:Math.round(budget*1000*Math.min(burn,1.22)/1000)*1000,target,desc,
    updated:["2026-08-24","2026-08-25","2026-08-21","2026-08-19","2026-08-26","2026-08-14"][i%6],
    log:[{d:"2026-08-"+String(10+seeded(i,15)).padStart(2,"0"),t:"Phase moved to "+phase,by:OWNERS[oi]},{d:"2026-07-"+String(5+seeded(i+1,20)).padStart(2,"0"),t:"Health set to "+health,by:OWNERS[(oi+3)%10]}]};
});
/* Everything enters as demand; approval promotes it to a project. */
PROJECTS.forEach((p,i)=>{
  if(p.phase==="Demand"||p.phase==="Not Started"){
    p.stage="demand";p.demandStage=DEMAND_STAGES[i%DEMAND_STAGES.length];p.pct=0;p.spent=0;p.phase="Kick Off";
    p.health=p.health==="On Hold"?"On Hold":"Under Review";
    p.submitted=["2026-06-12","2026-07-03","2026-07-21","2026-08-05","2026-05-28","2026-08-18"][i%6];
    p.estBudget=p.budget;p.code="DEM-2026-"+String(101+i);
    p.log=[{d:p.submitted,t:"Demand submitted by "+p.bu,by:p.owner},{d:p.submitted,t:"Stage: "+p.demandStage,by:"K. Thapat S."}];
  } else {p.stage="project";p.demandStage="Approved";p.submitted=p.start;p.approved=p.start;p.estBudget=p.budget}
});
const fmtTHB=n=>n>=1000000?"฿"+(n/1000000).toFixed(n>=10000000?1:2)+"M":"฿"+Math.round(n/1000)+"K";
const fmtDate=s=>{const d=new Date(s+"T00:00:00");return d.toLocaleDateString("en-GB",{day:"2-digit",month:"short",year:"2-digit"})};
const quarterOf=s=>{const d=new Date(s+"T00:00:00");return "Q"+(Math.floor(d.getMonth()/3)+1)+" "+String(d.getFullYear()).slice(2)};
const daysSince=s=>Math.round((new Date("2026-08-26")-new Date(s+"T00:00:00"))/864e5);
Object.assign(window,{PHASES,DEMAND_STAGES,HEALTHS,PRIOS,BUS,OWNERS,HEALTH_CLASS,PROJECTS,PHASE_PCT,fmtTHB,fmtDate,quarterOf,daysSince});
