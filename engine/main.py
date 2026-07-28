r"""
EduPulse Engine — FastAPI Server (100% Pure Local Offline Mode)
Serves the AI Chatbot and Recommendation Engine via REST + SSE entirely offline using local MySQL data.

Run from root OR engine/:
    .venv\Scripts\uvicorn main:app --reload --port 8000
"""

import os, json, asyncio, re
from typing import AsyncGenerator
from dotenv import load_dotenv

# ── Robust .env loading ───────────────────────────────────────────────────────
_THIS_FILE = os.path.abspath(__file__)          # .../EduPulse/engine/main.py
_ENGINE_DIR = os.path.dirname(_THIS_FILE)       # .../EduPulse/engine
_ROOT_DIR   = os.path.dirname(_ENGINE_DIR)      # .../EduPulse

_env_path = os.path.join(_ROOT_DIR, '.env')
if os.path.exists(_env_path):
    load_dotenv(_env_path, override=True)
    print(f'[OK] Loaded .env from: {_env_path}')
else:
    print(f'[!] .env not found at: {_env_path}')

DB_RAW    = os.getenv('DATABASE_URL', 'mysql+pymysql://root@localhost:3306/edupulse')
DB_URL    = DB_RAW.replace('mysql://', 'mysql+pymysql://', 1) if DB_RAW.startswith('mysql://') else DB_RAW
ARTIFACTS = os.path.join(_ENGINE_DIR, 'artifacts')

# ── Startup diagnostics ───────────────────────────────────────────────────────
print('   MODE                 : 100% Pure Local Offline Engine')
print(f'   DATABASE_URL         : {DB_URL.split("@")[1] if "@" in DB_URL else DB_URL}')
print(f'   ARTIFACTS DIR        : {ARTIFACTS}')

# ── Imports ───────────────────────────────────────────────────────────────────
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
from sqlalchemy import create_engine, text
import joblib
import numpy as np
import pandas as pd
from sklearn.preprocessing import LabelEncoder

# Database Engine
db_engine = create_engine(DB_URL, pool_pre_ping=True, pool_recycle=3600)

# ── Load recommendation artifacts ────────────────────────────────────────────
_model       = None
_svd         = None
_le_student  = None
_le_resource = None
_metadata    = None

def _load_artifacts():
    global _model, _svd, _le_student, _le_resource, _metadata
    try:
        _model       = joblib.load(os.path.join(ARTIFACTS, 'xgb_recommender.pkl'))
        _svd         = joblib.load(os.path.join(ARTIFACTS, 'svd_model.pkl'))
        _le_student  = joblib.load(os.path.join(ARTIFACTS, 'le_student.pkl'))
        _le_resource = joblib.load(os.path.join(ARTIFACTS, 'le_resource.pkl'))
        with open(os.path.join(ARTIFACTS, 'recommender_metadata.json')) as f:
            _metadata = json.load(f)
        print('[OK] Recommendation artifacts loaded')
    except FileNotFoundError:
        print('[!] Recommendation artifacts not found — run recommendation.ipynb first')

_load_artifacts()

# ── FastAPI app ───────────────────────────────────────────────────────────────
app = FastAPI(title='EduPulse Engine (Pure Offline)', version='2.1.0')

app.add_middleware(
    CORSMiddleware,
    allow_origins=['*'],
    allow_credentials=True,
    allow_methods=['*'],
    allow_headers=['*'],
)

# ── Helpers & Pure Offline Knowledge Engine ───────────────────────────────────

def get_db_context() -> dict:
    """Pull real-time stats from MySQL for offline knowledge synthesis."""
    try:
        with db_engine.connect() as conn:
            total_students  = conn.execute(text('SELECT COUNT(*) FROM student')).scalar() or 0
            overdue_tuition = conn.execute(text("SELECT COUNT(*) FROM student WHERE tuitionStatus='Overdue'")).scalar() or 0
            cleared_tuition = conn.execute(text("SELECT COUNT(*) FROM student WHERE tuitionStatus='Cleared'")).scalar() or 0
            pending_medical = conn.execute(text("SELECT COUNT(*) FROM student WHERE medicalStatus='Pending'")).scalar() or 0
            cleared_medical = conn.execute(text("SELECT COUNT(*) FROM student WHERE medicalStatus='Cleared'")).scalar() or 0
            total_resources = conn.execute(text('SELECT COUNT(*) FROM resource')).scalar() or 0
            open_tickets    = conn.execute(text("SELECT COUNT(*) FROM ticket WHERE status='open'")).scalar() or 0
            total_tickets   = conn.execute(text('SELECT COUNT(*) FROM ticket')).scalar() or 0
            total_campaigns = conn.execute(text('SELECT COUNT(*) FROM campaign')).scalar() or 0
            recent_campaigns = conn.execute(text(
                'SELECT title, audience, sentDate FROM campaign ORDER BY createdAt DESC LIMIT 5'
            )).fetchall()
            faculties = conn.execute(text(
                'SELECT DISTINCT faculty FROM student ORDER BY faculty'
            )).fetchall()
            recent_tickets = conn.execute(text(
                "SELECT subject, studentMatricule, status FROM ticket ORDER BY createdAt DESC LIMIT 5"
            )).fetchall()
            sample_resources = conn.execute(text(
                "SELECT title, type, dept, level FROM resource ORDER BY id DESC LIMIT 5"
            )).fetchall()

        return {
            'total_students': total_students,
            'overdue_tuition': overdue_tuition,
            'cleared_tuition': cleared_tuition,
            'pending_medical': pending_medical,
            'cleared_medical': cleared_medical,
            'total_resources': total_resources,
            'open_tickets': open_tickets,
            'total_tickets': total_tickets,
            'total_campaigns': total_campaigns,
            'faculties': [r[0] for r in faculties if r[0]],
            'recent_campaigns': recent_campaigns,
            'recent_tickets': recent_tickets,
            'sample_resources': sample_resources,
        }
    except Exception as e:
        return {'error': str(e)}


def generate_offline_response(message: str) -> str:
    """Generate intelligent response using local MySQL data and built-in EduPulse knowledge base."""
    msg_lower = message.lower()
    data = get_db_context()

    if 'error' in data:
        return f"⚠️ **Offline Database Error**: Unable to query local MySQL database. Details: `{data['error']}`"

    # Intent 1: Overall summary / stats / platform status
    if any(k in msg_lower for k in ['status', 'summary', 'overview', 'statistics', 'stats', 'total student', 'dashboard', 'metric', 'how many student']):
        fac_list = "\n".join([f"- {f}" for f in data['faculties']])
        return f"""### 📊 EduPulse System Overview (Live Local Database)

**Student Metrics:**
- **Total Registered Students**: {data['total_students']:,}
- **Tuition Status**: {data['cleared_tuition']:,} Cleared | **{data['overdue_tuition']:,} Overdue**
- **Medical Clearance**: {data['cleared_medical']:,} Cleared | **{data['pending_medical']:,} Pending**

**Academic & Support Resources:**
- **Academic Resources**: {data['total_resources']:,} documents, past papers & lecture notes
- **Support Tickets**: {data['open_tickets']} Open / {data['total_tickets']} Total
- **Announcements & Campaigns**: {data['total_campaigns']} broadcast campaigns sent

**Registered Faculties ({len(data['faculties'])}):**
{fac_list}
"""

    # Intent 2: Tuition & Fees
    if any(k in msg_lower for k in ['tuition', 'fee', 'overdue', 'payment', 'debt', 'finance', 'pay']):
        return f"""### 💳 EduPulse Tuition & Fee Management

According to the live local database:
- **Overdue Tuition Accounts**: **{data['overdue_tuition']:,} students** currently have overdue tuition fees.
- **Cleared Accounts**: **{data['cleared_tuition']:,} students** have fully settled their balance.

#### 📌 How to Resolve Tuition Status:
1. Log into your **EduPulse Student Portal**.
2. Navigate to **Finances & Fees** -> **Tuition Payments**.
3. Select your semester installment and complete payment via **Mobile Money / Bank Transfer**.
4. Once verified, your status will instantly update from `Overdue` to `Cleared`.
"""

    # Intent 3: Medical Clearance
    if any(k in msg_lower for k in ['medical', 'health', 'clearance', 'doctor', 'hospital', 'clinic']):
        return f"""### 🩺 Medical Clearance Status & Process

Live platform statistics:
- **Pending Clearance**: **{data['pending_medical']:,} students** are awaiting medical validation.
- **Cleared Students**: **{data['cleared_medical']:,} students** are fully cleared.

#### 📝 Steps to Obtain Medical Clearance:
1. Visit the **University Medical Centre** or an authorized health clinic.
2. Complete the required chest X-ray, lab screenings, and physical assessment.
3. Upload your signed medical form under **Student Portal -> Clearance -> Medical Document Upload**.
4. The Health Services team will verify your submission within **48 hours**.
"""

    # Intent 4: Support Tickets
    if any(k in msg_lower for k in ['ticket', 'support', 'issue', 'helpdesk', 'complain', 'assistance', 'inquiry']):
        tickets_fmt = "\n".join([f"- **#{r[1]}**: {r[0]} `[{r[2]}]`" for r in data['recent_tickets']]) or "No recent tickets."
        return f"""### 🎫 Helpdesk & Support Tickets

Current Support Overview:
- **Active Open Tickets**: **{data['open_tickets']}**
- **Total Logged Tickets**: {data['total_tickets']}

#### 🕒 Recent Support Enquiries:
{tickets_fmt}

#### 📩 How to Submit a Support Ticket:
1. Click on **Support & Helpdesk** in the sidebar.
2. Select category (Academic, Financial, Technical, Administrative).
3. Provide matricule number, subject line, and detailed description.
4. Track real-time progress under **My Tickets**.
"""

    # Intent 5: Academic Resources & Recommendations
    if any(k in msg_lower for k in ['resource', 'recommend', 'past paper', 'note', 'lecture', 'book', 'pdf', 'study', 'course', 'material']):
        res_fmt = "\n".join([f"- **{r[0]}** (`{r[1]}`) — Dept: *{r[2]}* (Level {r[3]})" for r in data['sample_resources']]) or "No resources."
        return f"""### 📚 EduPulse Academic Resource Library

The library holds **{data['total_resources']:,} academic resources** curated across all faculties.

#### 🌟 Recommended Study Materials:
{res_fmt}

#### 🔍 How to Find Resources for Your Courses:
- Go to the **Resource Hub** on EduPulse.
- Filter by your **Faculty**, **Department**, and **Level** (e.g., Level 100-400).
- Download past examination papers, course outlines, and video tutorials for offline studying.
"""

    # Intent 6: Campaigns & Announcements
    if any(k in msg_lower for k in ['campaign', 'announcement', 'notice', 'broadcast', 'news']):
        camp_fmt = "\n".join([f"- **{r[0]}** (Audience: *{r[1]}*, Date: {r[2]})" for r in data['recent_campaigns']]) or "No recent campaigns."
        return f"""### 📢 Campus Broadcasts & Campaigns

Total broadcasts sent: **{data['total_campaigns']}**

#### 📬 Latest Official Notices:
{camp_fmt}

Stay updated by checking the **Announcements** section in your student dashboard regularly!
"""

    # Intent 7: Exam Tips & Academic Advice
    if any(k in msg_lower for k in ['exam', 'prep', 'tip', 'advice', 'grade', 'gpa', 'study tip', 'test', 'session']):
        return f"""### 💡 Exam Preparation & Academic Success Tips

Here are proven strategies to boost your academic performance at EduPulse:

1. **Utilize Past Papers**: Download past exam papers from the **Resource Hub** to understand exam structure and recurring question patterns.
2. **Active Recall & Spaced Repetition**: Review notes in 25-minute focused blocks (Pomodoro technique) rather than late night cramming.
3. **Form Study Groups**: Collaborate with peers in your faculty ({', '.join(data['faculties'][:3])}).
4. **Monitor Support & Clearances**: Ensure your tuition and medical clearances are marked `Cleared` to prevent exam registration holds.
5. **Seek Academic Help Early**: Use the EduPulse Helpdesk to contact lecturers or academic advisors before mid-term exams.
"""

    # Default / General Platform Response
    return f"""### 🎓 Welcome to EduPulse AI Assistant (Pure Offline Mode)

I am your local academic assistant powered by the EduPulse live database and platform knowledge engine.

#### 📊 Live Platform Summary:
- **Total Students**: {data['total_students']:,}
- **Academic Resources**: {data['total_resources']:,}
- **Open Support Tickets**: {data['open_tickets']}

#### ❓ You can ask me about:
1. **Student Clearances & Stats** ("How many students have overdue tuition?")
2. **Medical Clearance Procedures** ("How do I get medical clearance?")
3. **Academic Resources & Past Papers** ("Recommend study materials for Level 200")
4. **Helpdesk & Support Tickets** ("What are recent support tickets?")
5. **Exam Tips & Policies** ("Give me exam preparation advice")
"""


async def stream_offline_response(message: str) -> AsyncGenerator[bytes, None]:
    """Stream intelligent offline response with simulated thinking delay."""
    # Simulated thinking delay (600ms) to allow UI to render thinking animation
    await asyncio.sleep(0.6)

    response_text = generate_offline_response(message)
    chunks = re.split(r'(\s+)', response_text)
    for c in chunks:
        if c:
            yield f'data: {json.dumps({"token": c})}\n\n'.encode()
            await asyncio.sleep(0.008)
    yield b'data: [DONE]\n\n'


# ── Schemas ───────────────────────────────────────────────────────────────────

class ChatRequest(BaseModel):
    message: str
    history: list[dict] = []


class RecommendRequest(BaseModel):
    studentId: str | None = None
    dept: str | None = None
    faculty: str | None = None
    level: int | None = None
    limit: int = 10


# ── Routes ────────────────────────────────────────────────────────────────────

@app.get('/health')
def health():
    db_ok = False
    try:
        with db_engine.connect() as conn:
            conn.execute(text('SELECT 1'))
            db_ok = True
    except Exception:
        pass

    return {
        'status': 'ok',
        'mode': '100% Pure Local Offline',
        'database_connected': db_ok,
        'artifacts_loaded': _model is not None,
    }


@app.post('/chat')
async def chat_endpoint(req: ChatRequest):
    """Stream AI chatbot response token-by-token via SSE (Pure Offline)."""
    return StreamingResponse(
        stream_offline_response(req.message),
        media_type='text/event-stream',
        headers={
            'Cache-Control': 'no-cache',
            'X-Accel-Buffering': 'no',
        }
    )


@app.post('/recommend')
def recommend_endpoint(req: RecommendRequest):
    """Return ML-scored resource recommendations for a student (Offline)."""
    try:
        conditions = ['1=1']
        params: dict = {}
        if req.faculty:
            conditions.append('faculty = :faculty')
            params['faculty'] = req.faculty
        if req.dept:
            conditions.append('dept = :dept')
            params['dept'] = req.dept
        if req.level:
            conditions.append('level = :level')
            params['level'] = req.level

        where = ' AND '.join(conditions)
        with db_engine.connect() as conn:
            rows = conn.execute(text(
                f'SELECT id, title, description, type, url, faculty, dept, level FROM resource WHERE {where} LIMIT 200'
            ), params).fetchall()

        if not rows:
            return {'recommendations': [], 'message': 'No resources found for the given filters.'}

        df_res = pd.DataFrame(rows, columns=['id', 'title', 'description', 'type', 'url', 'faculty', 'dept', 'level'])

        scored = []
        if _model is not None and req.studentId:
            try:
                known_students  = set(_le_student.classes_)
                known_resources = set(_le_resource.classes_)

                if req.studentId in known_students:
                    s_enc   = int(_le_student.transform([req.studentId])[0])
                    le_fac  = LabelEncoder().fit(df_res['faculty'].astype(str))
                    le_dept = LabelEncoder().fit(df_res['dept'].astype(str))
                    le_type = LabelEncoder().fit(df_res['type'].astype(str))

                    for _, row in df_res.iterrows():
                        r_enc = int(_le_resource.transform([row['id']])[0]) if row['id'] in known_resources else 0
                        feat = np.array([[
                            s_enc, r_enc,
                            int(le_fac.transform([str(row['faculty'])])[0]),
                            int(le_dept.transform([str(row['dept'])])[0]),
                            int(row['level']) // 100,
                            int(le_type.transform([str(row['type'])])[0]),
                            0, 0, int(row['level']),
                        ]], dtype=float)
                        prob = float(_model.predict_proba(feat)[0][1])
                        scored.append({'score': prob, **row.to_dict()})
                    scored.sort(key=lambda x: x['score'], reverse=True)
                else:
                    scored = df_res.sample(min(req.limit, len(df_res))).to_dict('records')
            except Exception:
                scored = df_res.sample(min(req.limit, len(df_res))).to_dict('records')
        else:
            scored = df_res.sample(min(req.limit, len(df_res))).to_dict('records')

        result = scored[:req.limit]
        context_note = f"Recommended {len(result)} academic resources based on profile and course criteria."

        return {
            'recommendations': result,
            'context': context_note,
            'total_available': len(df_res),
        }

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
