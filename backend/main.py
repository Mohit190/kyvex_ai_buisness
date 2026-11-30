from __future__ import annotations

from datetime import datetime, timezone
from typing import Optional
import json
import sqlite3
from pathlib import Path

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

APP_DIR = Path(__file__).parent
DB_PATH = APP_DIR / "kyvex_business_os.db"

app = FastAPI(
    title="KYVEX AI Business OS API",
    description="Backend API for the KYVEX AI multi-agent business operations dashboard.",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

AGENTS = [
    {"id": "supervisor", "name": "Supervisor Agent", "role": "Orchestrates workflows & delegates tasks", "color": "violet", "status": "Active", "runs": 128, "accuracy": "98.4%", "detail": "Coordinating business workflows"},
    {"id": "sales", "name": "Sales Intelligence", "role": "Pipeline insights, lead scoring & growth", "color": "blue", "status": "Active", "runs": 86, "accuracy": "96.8%", "detail": "Analyzing sales opportunities"},
    {"id": "finance", "name": "Finance Analyst", "role": "Cash flow, expenses & financial health", "color": "emerald", "status": "Active", "runs": 54, "accuracy": "97.2%", "detail": "Monitoring financial performance"},
    {"id": "hr", "name": "People & HR Agent", "role": "Workforce insights and team operations", "color": "amber", "status": "Idle", "runs": 31, "accuracy": "95.6%", "detail": "Waiting for new requests"},
    {"id": "operations", "name": "Operations Agent", "role": "Process efficiency & task coordination", "color": "cyan", "status": "Active", "runs": 73, "accuracy": "98.1%", "detail": "Monitoring delivery workflows"},
    {"id": "risk", "name": "Risk Detection Agent", "role": "Detect anomalies and flag business risks", "color": "rose", "status": "Review", "runs": 19, "accuracy": "94.9%", "detail": "1 item requires human review"},
    {"id": "report", "name": "Reporting Agent", "role": "Generate executive summaries and reports", "color": "violet", "status": "Idle", "runs": 42, "accuracy": "97.5%", "detail": "Ready to generate reports"},
]

SEED_TASKS = [
    {"id": 1, "title": "Review Q4 sales pipeline", "team": "Sales Intelligence", "priority": "High", "status": "In progress", "due": "Today"},
    {"id": 2, "title": "Prepare monthly cash-flow forecast", "team": "Finance Analyst", "priority": "Medium", "status": "Completed", "due": "Today"},
    {"id": 3, "title": "Investigate unusual vendor expense", "team": "Risk Detection", "priority": "High", "status": "Needs review", "due": "Today"},
    {"id": 4, "title": "Generate weekly operations summary", "team": "Operations", "priority": "Low", "status": "Queued", "due": "Tomorrow"},
]

def db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn

def init_db():
    with db() as conn:
        conn.execute("""
            CREATE TABLE IF NOT EXISTS tasks (
                id INTEGER PRIMARY KEY,
                title TEXT NOT NULL,
                team TEXT NOT NULL,
                priority TEXT NOT NULL,
                status TEXT NOT NULL,
                due TEXT NOT NULL,
                created_at TEXT NOT NULL
            )
        """)
        conn.execute("""
            CREATE TABLE IF NOT EXISTS activity (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                agent_id TEXT NOT NULL,
                agent_name TEXT NOT NULL,
                title TEXT NOT NULL,
                description TEXT NOT NULL,
                created_at TEXT NOT NULL
            )
        """)
        count = conn.execute("SELECT COUNT(*) FROM tasks").fetchone()[0]
        if count == 0:
            now = datetime.now(timezone.utc).isoformat()
            for task in SEED_TASKS:
                conn.execute(
                    "INSERT INTO tasks (id,title,team,priority,status,due,created_at) VALUES (?,?,?,?,?,?,?)",
                    (task["id"], task["title"], task["team"], task["priority"], task["status"], task["due"], now),
                )
        conn.commit()

@app.on_event("startup")
def startup():
    init_db()

class ChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=4000)

class RunRequest(BaseModel):
    task: str = Field(default="Analyze current business performance", max_length=2000)

class TaskCreate(BaseModel):
    title: str = Field(min_length=3, max_length=200)
    team: str = Field(default="Supervisor Agent", max_length=100)
    priority: str = Field(default="Medium")
    due: str = Field(default="Tomorrow", max_length=50)

class TaskUpdate(BaseModel):
    status: Optional[str] = None
    priority: Optional[str] = None

def add_activity(agent_id: str, agent_name: str, title: str, description: str):
    with db() as conn:
        conn.execute(
            "INSERT INTO activity (agent_id,agent_name,title,description,created_at) VALUES (?,?,?,?,?)",
            (agent_id, agent_name, title, description, datetime.now(timezone.utc).isoformat()),
        )
        conn.commit()

def get_agent(agent_id: str):
    for agent in AGENTS:
        if agent["id"] == agent_id:
            return agent
    raise HTTPException(status_code=404, detail="Agent not found")

def build_agent_response(agent_id: str, task: str):
    agent = get_agent(agent_id)
    outputs = {
        "supervisor": "Workflow reviewed. Recommended sequence: validate business data, assign domain agents, review their findings, then approve actions that affect customers or finances.",
        "sales": "Sales review completed in demo mode. Prioritize high-intent leads, follow up on opportunities with no recent activity, and compare conversion rates by source. Connect CRM data for account-specific findings.",
        "finance": "Finance review completed in demo mode. Compare actual spending against budget, inspect recurring vendor costs, and maintain a rolling  cash-flow forecast. No real financial records were accessed.",
        "hr": "People operations review completed in demo mode. Review workload distribution, pending leave requests, onboarding tasks, and team capacity. Connect HR data before using this for employee decisions.",
        "operations": "Operations review completed in demo mode. Identify delayed tasks, repeated handoffs, and process bottlenecks. Assign an owner and due date to each improvement.",
        "risk": "Risk scan completed in demo mode. Review unusual expenses, unexpected volume changes, and overdue approvals. This is a sample checklist, not a verified fraud or compliance finding.",
        "report": "Executive report outline prepared in demo mode: business overview, key performance indicators, sales pipeline, cost trends, operational blockers, risks, and recommended next actions.",
    }
    agent["runs"] += 1
    agent["status"] = "Active"
    agent["detail"] = "Last run: " + datetime.now().strftime("%H:%M")
    add_activity(agent_id, agent["name"], f"{agent['name']} completed a task", task[:180])
    return {
        "success": True,
        "agent_id": agent_id,
        "agent_name": agent["name"],
        "task": task,
        "message": f"{agent['name']} completed a demo analysis.",
        "result": outputs.get(agent_id, "Analysis completed."),
        "mode": "demo",
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }

@app.get("/")
def root():
    return {"name": "KYVEX AI Business OS API", "status": "running", "docs": "/docs"}

@app.get("/health")
def health():
    return {"status": "healthy", "service": "kyvex-business-os-api"}

@app.get("/api/agents")
def list_agents():
    return AGENTS

@app.get("/api/agents/{agent_id}")
def agent_detail(agent_id: str):
    return get_agent(agent_id)

@app.post("/api/agents/{agent_id}/run")
def run_agent(agent_id: str, payload: RunRequest):
    return build_agent_response(agent_id, payload.task)

@app.get("/api/tasks")
def list_tasks():
    with db() as conn:
        rows = conn.execute("SELECT id,title,team,priority,status,due FROM tasks ORDER BY id DESC").fetchall()
    return [dict(row) for row in rows]

@app.post("/api/tasks")
def create_task(payload: TaskCreate):
    allowed = {"Low", "Medium", "High"}
    if payload.priority not in allowed:
        raise HTTPException(status_code=400, detail="Priority must be Low, Medium or High")
    with db() as conn:
        cur = conn.execute(
            "INSERT INTO tasks (title,team,priority,status,due,created_at) VALUES (?,?,?,?,?,?)",
            (payload.title, payload.team, payload.priority, "Queued", payload.due, datetime.now(timezone.utc).isoformat()),
        )
        conn.commit()
        task_id = cur.lastrowid
    add_activity("supervisor", "Supervisor Agent", "New task created", payload.title)
    return {"id": task_id, "title": payload.title, "team": payload.team, "priority": payload.priority, "status": "Queued", "due": payload.due}

@app.patch("/api/tasks/{task_id}")
def update_task(task_id: int, payload: TaskUpdate):
    updates = {k: v for k, v in payload.model_dump(exclude_none=True).items()}
    if not updates:
        raise HTTPException(status_code=400, detail="No update fields supplied")
    if "priority" in updates and updates["priority"] not in {"Low", "Medium", "High"}:
        raise HTTPException(status_code=400, detail="Invalid priority")
    if "status" in updates and updates["status"] not in {"Queued", "In progress", "Completed", "Needs review"}:
        raise HTTPException(status_code=400, detail="Invalid status")
    with db() as conn:
        existing = conn.execute("SELECT id FROM tasks WHERE id=?", (task_id,)).fetchone()
        if not existing:
            raise HTTPException(status_code=404, detail="Task not found")
        assignments = ", ".join(f"{key}=?" for key in updates)
        conn.execute(f"UPDATE tasks SET {assignments} WHERE id=?", (*updates.values(), task_id))
        conn.commit()
        row = conn.execute("SELECT id,title,team,priority,status,due FROM tasks WHERE id=?", (task_id,)).fetchone()
    return dict(row)

@app.delete("/api/tasks/{task_id}")
def delete_task(task_id: int):
    with db() as conn:
        cur = conn.execute("DELETE FROM tasks WHERE id=?", (task_id,))
        conn.commit()
        if cur.rowcount == 0:
            raise HTTPException(status_code=404, detail="Task not found")
    return {"success": True, "message": "Task deleted"}

@app.get("/api/activity")
def recent_activity(limit: int = 20):
    limit = max(1, min(limit, 100))
    with db() as conn:
        rows = conn.execute(
            "SELECT id,agent_id,agent_name,title,description,created_at FROM activity ORDER BY id DESC LIMIT ?",
            (limit,),
        ).fetchall()
    return [dict(row) for row in rows]

@app.post("/api/chat")
def chat(payload: ChatRequest):
    message = payload.message.strip()
    lower = message.lower()
    if any(word in lower for word in ["sales", "lead", "revenue", "customer"]):
        answer = "Sales insight (demo): review lead sources, prioritize qualified opportunities, follow up on inactive deals, and track conversion by stage. Connect your CRM and revenue data for evidence-based recommendations."
        routed = ["sales", "supervisor"]
    elif any(word in lower for word in ["expense", "cash", "finance", "profit", "cost", "budget"]):
        answer = "Finance insight (demo): compare monthly actuals with budget, identify recurring cost increases, check receivables, and maintain a 13-week cash-flow forecast. Connect accounting data for real calculations."
        routed = ["finance", "risk"]
    elif any(word in lower for word in ["employee", "team", "hr", "staff", "workforce"]):
        answer = "People insight (demo): review team capacity, workload balance, open roles, onboarding progress, and pending approvals. Use connected and authorized HR records before making employee decisions."
        routed = ["hr", "operations"]
    elif any(word in lower for word in ["risk", "fraud", "anomaly", "security"]):
        answer = "Risk insight (demo): establish baselines, flag unusual transactions or activity, document evidence, and route alerts for human review. This demo does not verify fraud or security incidents."
        routed = ["risk", "supervisor"]
    else:
        answer = "Business overview (demo): start with revenue and pipeline trends, cash-flow health, delivery performance, and team capacity. Identify the largest measurable bottleneck, assign an owner, and review the outcome. Connect business data and an LLM provider for organization-specific analysis."
        routed = ["supervisor", "sales", "finance", "operations"]
    add_activity("supervisor", "Supervisor Agent", "Business question analyzed", message[:180])
    return {
        "response": answer,
        "answer": answer,
        "routed_to": routed,
        "mode": "demo",
        "disclaimer": "Demo responses use rule-based sample logic, not a connected LLM or live company data.",
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }

@app.get("/api/dashboard")
def dashboard():
    with db() as conn:
        total_tasks = conn.execute("SELECT COUNT(*) FROM tasks").fetchone()[0]
        completed = conn.execute("SELECT COUNT(*) FROM tasks WHERE status='Completed'").fetchone()[0]
        open_tasks = conn.execute("SELECT COUNT(*) FROM tasks WHERE status!='Completed'").fetchone()[0]
    return {
        "business": {"revenue": 284590, "active_opportunities": 1284, "ai_tasks_completed": 2849, "operational_efficiency": 94.2},
        "agents": {"total": len(AGENTS), "active": sum(a["status"] == "Active" for a in AGENTS)},
        "tasks": {"total": total_tasks, "completed": completed, "open": open_tasks},
        "mode": "demo",
    }
