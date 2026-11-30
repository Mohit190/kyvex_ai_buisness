# KYVEX AI Business OS — Backend

FastAPI backend for the KYVEX React dashboard.

## 1. Run locally

```bash
python -m venv venv
# Windows:
venv\Scripts\activate
# macOS/Linux:
source venv/bin/activate

pip install -r requirements.txt
uvicorn main:app --reload
```

API: http://127.0.0.1:8000  
Swagger docs: http://127.0.0.1:8000/docs  
Health: http://127.0.0.1:8000/health

## 2. React frontend connection

The React UI expects:

- `GET /api/agents`
- `GET /api/tasks`
- `POST /api/agents/{agent_id}/run`
- `POST /api/chat`

Set frontend `.env`:

```env
VITE_API_BASE_URL=http://127.0.0.1:8000
```

Restart Vite after changing `.env`.

## 3. Deploy on Render

- Create a new Web Service.
- Select this backend repository/folder.
- Build command: `pip install -r requirements.txt`
- Start command: `uvicorn main:app --host 0.0.0.0 --port $PORT`
- Health check path: `/health`

Add the deployed frontend origin to `allow_origins` in `main.py` if it is not already listed.

## 4. Important

This is a runnable MVP in demo mode. Agent outputs are rule-based examples; no paid API key is required. It does not connect to live CRM, HR, accounting or company data. Add authentication, authorization, secrets management, audit controls and a production database before using with real business information.
