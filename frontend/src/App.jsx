import React, { useEffect, useMemo, useState } from "react";
import {
  Activity, ArrowDownRight, ArrowUpRight, Bell, BrainCircuit, BriefcaseBusiness,
  Building2, CalendarDays, Check, ChevronDown, ChevronRight, CircleHelp, Clock3,
  Command, CreditCard, Download, FileText, Filter, Gauge, LayoutDashboard,
  LifeBuoy, Menu, MoreHorizontal, Plus, Search, Settings, ShieldCheck, Sparkles,
  Target, TrendingUp, Users, Wallet, Zap, Bot, Play, RefreshCw, X, Send,
  ChartNoAxesCombined, ClipboardList, Network, CircleDot, CheckCircle2
} from "lucide-react";
import {
  Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis,
  BarChart, Bar
} from "recharts";

const API = import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000";

const seedAgents = [
  { id:"supervisor", name:"Supervisor Agent", role:"Orchestrates workflows & delegates tasks", icon:BrainCircuit, color:"violet", status:"Active", runs:128, accuracy:"98.4%", detail:"Coordinating 4 active workflows" },
  { id:"sales", name:"Sales Intelligence", role:"Pipeline insights, lead scoring & growth", icon:Target, color:"blue", status:"Active", runs:86, accuracy:"96.8%", detail:"Analyzing 24 sales opportunities" },
  { id:"finance", name:"Finance Analyst", role:"Cash flow, expenses & financial health", icon:Wallet, color:"emerald", status:"Active", runs:54, accuracy:"97.2%", detail:"Monthly forecast completed" },
  { id:"hr", name:"People & HR Agent", role:"Workforce insights and team operations", icon:Users, color:"amber", status:"Idle", runs:31, accuracy:"95.6%", detail:"Waiting for new requests" },
  { id:"operations", name:"Operations Agent", role:"Process efficiency & task coordination", icon:Gauge, color:"cyan", status:"Active", runs:73, accuracy:"98.1%", detail:"Optimizing delivery workflow" },
  { id:"risk", name:"Risk Detection Agent", role:"Detect anomalies and flag business risks", icon:ShieldCheck, color:"rose", status:"Review", runs:19, accuracy:"94.9%", detail:"1 item requires human review" },
];

const trendData = [
  {day:"Mon", revenue:32, expenses:21}, {day:"Tue", revenue:38, expenses:23},
  {day:"Wed", revenue:35, expenses:20}, {day:"Thu", revenue:48, expenses:26},
  {day:"Fri", revenue:44, expenses:24}, {day:"Sat", revenue:58, expenses:29},
  {day:"Sun", revenue:64, expenses:31}
];
const activity = [
  {icon:CheckCircle2, color:"green", title:"Monthly finance forecast generated", desc:"Finance Analyst · Cash flow projection", time:"2 min ago"},
  {icon:Target, color:"blue", title:"12 new leads scored successfully", desc:"Sales Intelligence · Lead qualification", time:"18 min ago"},
  {icon:ShieldCheck, color:"orange", title:"Unusual expense flagged for review", desc:"Risk Detection · Requires approval", time:"42 min ago"},
  {icon:Users, color:"purple", title:"Workforce summary is ready", desc:"People & HR · Team insights", time:"1 hr ago"}
];
const initialTasks = [
  {id:1,title:"Review Q4 sales pipeline",team:"Sales Intelligence",priority:"High",status:"In progress",due:"Today"},
  {id:2,title:"Prepare monthly cash-flow forecast",team:"Finance Analyst",priority:"Medium",status:"Completed",due:"Today"},
  {id:3,title:"Investigate unusual vendor expense",team:"Risk Detection",priority:"High",status:"Needs review",due:"Today"},
  {id:4,title:"Generate weekly operations summary",team:"Operations",priority:"Low",status:"Queued",due:"Tomorrow"}
];

function App(){
  const [page,setPage] = useState("Overview");
  const [agents,setAgents] = useState(seedAgents);
  const [tasks,setTasks] = useState(initialTasks);
  const [mobileOpen,setMobileOpen] = useState(false);
  const [query,setQuery] = useState("");
  const [showCommand,setShowCommand] = useState(false);
  const [ask,setAsk] = useState("");
  const [answer,setAnswer] = useState("");
  const [loading,setLoading] = useState(false);
  const [toast,setToast] = useState("");
  const [lastSync,setLastSync] = useState("Just now");

  useEffect(()=>{
    let alive=true;
    Promise.all([
      fetch(`${API}/api/agents`).then(r=>r.ok?r.json():null).catch(()=>null),
      fetch(`${API}/api/tasks`).then(r=>r.ok?r.json():null).catch(()=>null)
    ]).then(([a,t])=>{
      if(!alive)return;
      if(Array.isArray(a)) setAgents(a.map((x,i)=>({...seedAgents[i%seedAgents.length],...x})));
      if(Array.isArray(t)) setTasks(t);
    });
    return ()=>{alive=false};
  },[]);
  useEffect(()=>{ if(!toast)return; const t=setTimeout(()=>setToast(""),2800); return ()=>clearTimeout(t)},[toast]);

  const nav = [
    {label:"WORKSPACE",items:[["Overview",LayoutDashboard],["AI Agents",BrainCircuit],["Tasks & Workflows",ClipboardList],["Analytics",ChartNoAxesCombined],["Reports",FileText]]},
    {label:"MANAGEMENT",items:[["Team",Users],["Integrations",Network],["Settings",Settings]]}
  ];
  const activeCount = agents.filter(a=>a.status==="Active").length;
  const filteredTasks = tasks.filter(t=>(t.title||"").toLowerCase().includes(query.toLowerCase()));
  const notify = (m)=>setToast(m);
  const runAgent = async (agent)=>{
    setAgents(old=>old.map(a=>a.id===agent.id?{...a,status:"Active",detail:"Running a new task…"}:a));
    try{
      const res=await fetch(`${API}/api/agents/${agent.id}/run`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({task:"Analyze current business performance and provide actionable recommendations"})});
      if(res.ok){const data=await res.json();notify(data.message||`${agent.name} run started`);}
      else notify(`${agent.name} demo run started`);
    }catch{notify(`${agent.name} demo run started — connect your backend to execute live tasks`);}
  };
  const askAI = async (e)=>{
    e.preventDefault(); if(!ask.trim())return;
    setLoading(true);setAnswer("");
    try{
      const res=await fetch(`${API}/api/chat`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({message:ask})});
      if(res.ok){const d=await res.json();setAnswer(d.response||d.answer||"Your request has been processed.");}
      else throw new Error();
    }catch{
      setAnswer("I’ve reviewed your request in demo mode. Connect an LLM provider in the backend to enable live business reasoning. Suggested next step: review your latest sales, finance and operations data, then assign a follow-up task to the relevant agent.");
    }finally{setLoading(false);}
  };
  const refresh = ()=>{setLastSync("A moment ago");notify("Dashboard refreshed");};

  return <div className="app-shell">
    {mobileOpen&&<div className="mobile-scrim" onClick={()=>setMobileOpen(false)} />}
    <aside className={`sidebar ${mobileOpen?"sidebar-open":""}`}>
      <div className="brand">
        <div className="brand-mark"><span>K</span><i /></div>
        <div><div className="brand-name">KYVEX<span>AI</span></div><div className="brand-sub">BUSINESS OPERATING SYSTEM</div></div>
        <button className="icon-btn close-sidebar" onClick={()=>setMobileOpen(false)}><X size={18}/></button>
      </div>
      <div className="workspace-switch">
        <div className="workspace-logo"><Building2 size={17}/></div>
        <div className="workspace-copy"><b>Acme Corporation</b><span>Enterprise workspace</span></div>
        <ChevronDown size={15} className="muted"/>
      </div>
      <nav className="side-nav">
        {nav.map(group=><div className="nav-group" key={group.label}>
          <div className="nav-label">{group.label}</div>
          {group.items.map(([label,Icon])=><button key={label} className={`nav-item ${page===label?"selected":""}`} onClick={()=>{setPage(label);setMobileOpen(false)}}>
            <Icon size={17}/><span>{label}</span>{label==="Tasks & Workflows"&&<span className="nav-count">{tasks.length}</span>}
          </button>)}
        </div>)}
      </nav>
      <div className="sidebar-bottom">
        <div className="usage-card">
          <div className="usage-top"><span>AI credits</span><span>68%</span></div>
          <div className="usage-bar"><span/></div>
          <p>6,820 of 10,000 credits used</p>
          <button onClick={()=>notify("Plan management is coming soon")}>Manage plan <ChevronRight size={14}/></button>
        </div>
        <button className="help-link" onClick={()=>notify("Help center coming soon")}><CircleHelp size={17}/> Help & support</button>
        <div className="profile">
          <div className="avatar">MB</div><div className="profile-info"><b>Mohit Bharti</b><span>Workspace admin</span></div><MoreHorizontal size={18} className="muted"/>
        </div>
      </div>
    </aside>

    <main className="main-area">
      <header className="topbar">
        <div className="top-left">
          <button className="icon-btn mobile-menu" onClick={()=>setMobileOpen(true)}><Menu size={20}/></button>
          <div className="breadcrumb">Workspace <ChevronRight size={14}/> <b>{page}</b></div>
        </div>
        <div className="top-actions">
          <button className="command-search" onClick={()=>setShowCommand(true)}><Search size={15}/><span>Search anything...</span><kbd>⌘ K</kbd></button>
          <button className="icon-btn notification-btn" onClick={()=>notify("You're all caught up")}><Bell size={18}/><i/></button>
          <div className="top-divider"/>
          <div className="top-user"><div className="avatar small">MB</div><ChevronDown size={14}/></div>
        </div>
      </header>

      <div className="page-content">
        <div className="page-heading">
          <div><div className="eyebrow"><span className="live-dot"/> YOUR BUSINESS, IN SYNC</div><h1>{page==="Overview"?"Good afternoon, Mohit":page}</h1><p>{page==="Overview"?"Here’s what’s happening across your business today.":`Manage and monitor your ${page.toLowerCase()} from one intelligent workspace.`}</p></div>
          <div className="heading-actions"><span className="sync-label"><span className="sync-dot"/> Synced {lastSync}</span><button className="btn-secondary" onClick={refresh}><RefreshCw size={15}/> Refresh</button><button className="btn-primary" onClick={()=>setShowCommand(true)}><Plus size={16}/> New task</button></div>
        </div>

        {page==="Overview"&&<Overview agents={agents} tasks={tasks} activeCount={activeCount} runAgent={runAgent} setPage={setPage} ask={ask} setAsk={setAsk} askAI={askAI} answer={answer} loading={loading} notify={notify}/>}
        {page==="AI Agents"&&<AgentsPage agents={agents} runAgent={runAgent}/>}
        {page==="Tasks & Workflows"&&<TasksPage tasks={filteredTasks} query={query} setQuery={setQuery} notify={notify}/>}
        {page==="Analytics"&&<AnalyticsPage/>}
        {page==="Reports"&&<ReportsPage notify={notify}/>}
        {page==="Team"&&<SimplePage title="Your team, amplified by AI" desc="Bring people and AI agents together in one coordinated workspace." icon={Users}/>}
        {page==="Integrations"&&<SimplePage title="Connect your business stack" desc="Bring your tools, data and workflows into KYVEX AI." icon={Network}/>}
        {page==="Settings"&&<SimplePage title="Workspace settings" desc="Configure your organization, AI preferences and access controls." icon={Settings}/>}
        <footer className="footer"><span>© 2025 KYVEX AI. Built for better decisions.</span><span><span className="footer-status"/> All systems operational <span className="footer-sep">·</span> v1.0.0</span></footer>
      </div>
    </main>
    {showCommand&&<div className="modal-backdrop" onClick={()=>setShowCommand(false)}><div className="command-modal" onClick={e=>e.stopPropagation()}>
      <div className="modal-search"><Search size={18}/><input autoFocus placeholder="What would you like to do?" onChange={e=>setQuery(e.target.value)}/><button className="icon-btn" onClick={()=>setShowCommand(false)}><X size={17}/></button></div>
      <div className="modal-section-label">QUICK ACTIONS</div>
      {[["Create a business task",Plus],["Run all active agents",Play],["View AI analytics",ChartNoAxesCombined],["Open reports",FileText]].map(([label,Icon])=><button className="quick-action" key={label} onClick={()=>{setShowCommand(false);if(label.includes("analytics"))setPage("Analytics");else if(label.includes("reports"))setPage("Reports");else notify(label+" — demo action")}}><Icon size={17}/>{label}<ChevronRight size={15}/></button>)}
      <div className="modal-hint">Press <kbd>ESC</kbd> to close</div>
    </div></div>}
    {toast&&<div className="toast"><Check size={16}/>{toast}</div>}
  </div>;
}

function Overview({agents,tasks,activeCount,runAgent,setPage,ask,setAsk,askAI,answer,loading,notify}){
  const stats=[
    {label:"Business revenue",value:"$284,590",change:"+12.8%",up:true,icon:Wallet,tone:"blue",sub:"vs. last month"},
    {label:"Active opportunities",value:"1,284",change:"+8.2%",up:true,icon:Target,tone:"violet",sub:"vs. last month"},
    {label:"AI tasks completed",value:"2,849",change:"+18.6%",up:true,icon:Zap,tone:"green",sub:"this month"},
    {label:"Operational efficiency",value:"94.2%",change:"+4.3%",up:true,icon:Gauge,tone:"orange",sub:"vs. last month"}
  ];
  return <>
    <section className="stats-grid">{stats.map(s=><div className="stat-card" key={s.label}><div className="stat-top"><span>{s.label}</span><div className={`stat-icon ${s.tone}`}><s.icon size={18}/></div></div><div className="stat-value">{s.value}</div><div className="stat-foot"><span className="change"><ArrowUpRight size={14}/>{s.change}</span><span>{s.sub}</span></div></div>)}</section>
    <section className="dashboard-grid">
      <div className="panel revenue-panel">
        <div className="panel-heading"><div><h3>Business performance</h3><p>Revenue vs. expenses overview</p></div><button className="select-button" onClick={()=>notify("Showing last 7 days")}>Last 7 days <ChevronDown size={14}/></button></div>
        <div className="chart-legend"><span><i className="legend-blue"/> Revenue</span><span><i className="legend-purple"/> Expenses</span></div>
        <div className="chart-wrap"><ResponsiveContainer width="100%" height="100%"><AreaChart data={trendData} margin={{top:10,right:8,left:-18,bottom:0}}><defs><linearGradient id="revFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#6b8cff" stopOpacity={.22}/><stop offset="100%" stopColor="#6b8cff" stopOpacity={0}/></linearGradient><linearGradient id="expFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#a78bfa" stopOpacity={.13}/><stop offset="100%" stopColor="#a78bfa" stopOpacity={0}/></linearGradient></defs><CartesianGrid stroke="#222a3a" vertical={false} strokeDasharray="3 5"/><XAxis dataKey="day" axisLine={false} tickLine={false} tick={{fill:"#78839a",fontSize:11}} dy={10}/><YAxis axisLine={false} tickLine={false} tick={{fill:"#78839a",fontSize:11}}/><Tooltip contentStyle={{background:"#151b2a",border:"1px solid #29334a",borderRadius:10,color:"#fff"}}/><Area type="monotone" dataKey="revenue" stroke="#7896ff" strokeWidth={2.5} fill="url(#revFill)"/><Area type="monotone" dataKey="expenses" stroke="#a78bfa" strokeWidth={2} fill="url(#expFill)"/></AreaChart></ResponsiveContainer></div>
        <div className="chart-bottom"><span><b>$64.2k</b><small>Highest revenue day</small></span><span><b>2.06×</b><small>Revenue / expense ratio</small></span><span><b>+12.8%</b><small>Weekly growth</small></span></div>
      </div>
      <div className="panel activity-panel">
        <div className="panel-heading"><div><h3>Recent activity</h3><p>Latest updates from your AI team</p></div><button className="text-action" onClick={()=>setPage("Tasks & Workflows")}>View all <ChevronRight size={14}/></button></div>
        <div className="activity-list">{activity.map((a,i)=><div className="activity-item" key={i}><div className={`activity-icon ${a.color}`}><a.icon size={16}/></div><div className="activity-copy"><b>{a.title}</b><span>{a.desc}</span><small>{a.time}</small></div></div>)}</div>
      </div>
    </section>
    <section className="panel agents-panel">
      <div className="panel-heading"><div><div className="title-with-live"><h3>Your AI workforce</h3><span className="live-pill"><i/> LIVE</span></div><p>Specialized agents working together for your business</p></div><button className="text-action" onClick={()=>setPage("AI Agents")}>Manage agents <ChevronRight size={14}/></button></div>
      <div className="agents-grid">{agents.slice(0,6).map(a=><AgentCard key={a.id} agent={a} runAgent={runAgent}/>)}</div>
      <div className="agents-summary"><span><i className="summary-green"/> {activeCount} agents active</span><span><i className="summary-gray"/> {agents.length-activeCount} agents idle or reviewing</span><span className="summary-right">Last orchestration <b>just now</b></span></div>
    </section>
    <section className="bottom-grid">
      <div className="panel tasks-panel">
        <div className="panel-heading"><div><h3>Priority tasks</h3><p>Keep your business moving forward</p></div><button className="text-action" onClick={()=>setPage("Tasks & Workflows")}>All tasks <ChevronRight size={14}/></button></div>
        <div className="task-list">{tasks.slice(0,4).map(t=><div className="task-row" key={t.id}><div className={`task-check ${t.status==="Completed"?"done":""}`}>{t.status==="Completed"&&<Check size={12}/>}</div><div className="task-main"><b>{t.title}</b><span>{t.team}</span></div><span className={`priority ${String(t.priority).toLowerCase()}`}>{t.priority}</span><span className={`task-status ${String(t.status).toLowerCase().replaceAll(" ","-")}`}>{t.status}</span></div>)}</div>
      </div>
      <div className="ai-assistant-card">
        <div className="assistant-orb"><Sparkles size={22}/></div><div className="assistant-kicker">KYVEX INTELLIGENCE</div><h3>Ask your business anything.</h3><p>Your AI supervisor can analyze performance, surface insights and coordinate your agents.</p>
        <form className="ask-form" onSubmit={askAI}><input value={ask} onChange={e=>setAsk(e.target.value)} placeholder="e.g. How can I improve sales?"/><button disabled={loading}><Send size={16}/></button></form>
        {loading&&<div className="assistant-answer">Thinking across your business data…</div>}
        {answer&&!loading&&<div className="assistant-answer">{answer}</div>}
        <div className="suggestion-row"><button onClick={()=>setAsk("Summarize my business health")}>Business health</button><button onClick={()=>setAsk("Find growth opportunities")}>Growth ideas</button></div>
      </div>
    </section>
  </>;
}

function AgentCard({agent,runAgent}){
  const Icon=agent.icon||Bot;
  return <div className="agent-card"><div className="agent-card-top"><div className={`agent-avatar ${agent.color||"blue"}`}><Icon size={19}/></div><span className={`agent-status ${String(agent.status).toLowerCase()}`}><i/>{agent.status}</span><button className="more-btn"><MoreHorizontal size={17}/></button></div><h4>{agent.name}</h4><p>{agent.role}</p><div className="agent-detail"><span className="detail-dot"/>{agent.detail}</div><div className="agent-metrics"><span><b>{agent.runs}</b><small>Runs</small></span><span><b>{agent.accuracy}</b><small>Accuracy</small></span><button onClick={()=>runAgent(agent)}><Play size={13}/> Run</button></div></div>;
}

function AgentsPage({agents,runAgent}){
  return <div className="page-stack"><div className="section-banner"><div className="banner-icon"><BrainCircuit size={23}/></div><div><h2>Your AI workforce is ready.</h2><p>Each agent is purpose-built to handle a specific part of your business operations.</p></div><div className="banner-stat"><b>{agents.length}</b><span>Configured agents</span></div></div><div className="agents-grid full-agents">{agents.map(a=><AgentCard key={a.id} agent={a} runAgent={runAgent}/>)}</div></div>;
}
function TasksPage({tasks,query,setQuery,notify}){
  return <div className="panel table-panel"><div className="table-toolbar"><div><h3>All tasks</h3><p>Track work across your AI workforce</p></div><div className="table-actions"><div className="inline-search"><Search size={15}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search tasks"/></div><button className="btn-primary" onClick={()=>notify("New task creation form coming soon")}><Plus size={15}/> Create task</button></div></div><div className="table-scroll"><table><thead><tr><th>TASK</th><th>ASSIGNED TO</th><th>PRIORITY</th><th>STATUS</th><th>DUE DATE</th><th/></tr></thead><tbody>{tasks.map(t=><tr key={t.id}><td><b>{t.title}</b><small>Task #{String(t.id).padStart(4,"0")}</small></td><td>{t.team}</td><td><span className={`priority ${String(t.priority).toLowerCase()}`}>{t.priority}</span></td><td><span className={`task-status ${String(t.status).toLowerCase().replaceAll(" ","-")}`}>{t.status}</span></td><td>{t.due||"—"}</td><td><button className="more-btn"><MoreHorizontal size={17}/></button></td></tr>)}</tbody></table>{tasks.length===0&&<div className="empty-state">No matching tasks found.</div>}</div></div>;
}
function AnalyticsPage(){return <div className="page-stack"><div className="stats-grid"><div className="stat-card"><div className="stat-top"><span>Agent executions</span><div className="stat-icon blue"><Zap size={18}/></div></div><div className="stat-value">2,849</div><div className="stat-foot"><span className="change"><ArrowUpRight size={14}/>18.6%</span><span>vs. last month</span></div></div><div className="stat-card"><div className="stat-top"><span>Avg. response time</span><div className="stat-icon violet"><Clock3 size={18}/></div></div><div className="stat-value">1.8s</div><div className="stat-foot"><span className="change"><ArrowDownRight size={14}/>12.4%</span><span>faster this month</span></div></div><div className="stat-card"><div className="stat-top"><span>Workflow success</span><div className="stat-icon green"><CheckCircle2 size={18}/></div></div><div className="stat-value">98.2%</div><div className="stat-foot"><span className="change">+2.1%</span><span>vs. last month</span></div></div><div className="stat-card"><div className="stat-top"><span>Hours saved</span><div className="stat-icon orange"><Clock3 size={18}/></div></div><div className="stat-value">164.5</div><div className="stat-foot"><span className="change">+22.8%</span><span>this month</span></div></div></div><div className="panel revenue-panel analytics-chart"><div className="panel-heading"><div><h3>Agent activity trends</h3><p>Daily executions across your AI workforce</p></div></div><div className="chart-wrap"><ResponsiveContainer width="100%" height="100%"><BarChart data={trendData}><CartesianGrid stroke="#222a3a" vertical={false} strokeDasharray="3 5"/><XAxis dataKey="day" axisLine={false} tickLine={false} tick={{fill:"#78839a",fontSize:11}}/><YAxis axisLine={false} tickLine={false} tick={{fill:"#78839a",fontSize:11}}/><Tooltip contentStyle={{background:"#151b2a",border:"1px solid #29334a",borderRadius:10}}/><Bar dataKey="revenue" fill="#7896ff" radius={[5,5,0,0]}/></BarChart></ResponsiveContainer></div></div></div>}
function ReportsPage({notify}){return <div className="panel reports-panel"><div className="panel-heading"><div><h3>Business reports</h3><p>AI-generated insights for smarter decisions</p></div><button className="btn-primary" onClick={()=>notify("Report generation queued") }><Sparkles size={15}/> Generate report</button></div>{[["Executive business overview","A high-level snapshot of revenue, growth and operational health","Today · 9:42 AM","blue"],["Monthly financial analysis","Cash flow, expenses, margin trends and forecast","Yesterday · 4:18 PM","green"],["Sales pipeline intelligence","Lead quality, conversion trends and opportunities","Nov 28 · 11:06 AM","violet"]].map((r,i)=><div className="report-row" key={r[0]}><div className={`report-icon ${r[3]}`}><FileText size={20}/></div><div className="report-info"><b>{r[0]}</b><span>{r[1]}</span><small>{r[2]}</small></div><span className="report-ready"><CheckCircle2 size={14}/> Ready</span><button className="icon-btn" onClick={()=>notify("Report export will be enabled with backend storage")}><Download size={17}/></button></div>)}</div>}
function SimplePage({title,desc,icon:Icon}){return <div className="empty-panel"><div className="empty-icon"><Icon size={28}/></div><h2>{title}</h2><p>{desc}</p><span>Coming soon to your workspace</span></div>}
export default App;
