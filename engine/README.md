# EduPulse Engine (100% Pure Local Offline AI Chatbot & Recommender)

Python engine for the **EduPulse AI Chatbot** and **Recommendation System**. This version operates **100% offline** using purely local MySQL database queries and domain knowledge synthesis. No internet connection, API keys, or external LLM daemons are required.

---

## 🛠️ Running the FastAPI Engine Server

You can run the engine directly from the root project directory (`EduPulse`) or from `engine/`:

```bash
# From root EduPulse directory
uvicorn main:app --reload --port 8000
```

The server will start at `http://localhost:8000`.

### 📌 API Endpoints

- `GET /health` — Check engine status, database connectivity, and ML recommendation model artifacts.
- `POST /chat` — Stream AI chatbot responses token-by-token via Server-Sent Events (SSE). Includes a short simulated thinking pause (600ms) for UI state transitions.
- `POST /recommend` — Generate ML-scored course & academic resource recommendations.

---

## 📓 Running Jupyter Notebooks

Open `chatbot.ipynb` and `recommendation.ipynb` in VS Code or Jupyter Notebook to inspect local query synthesis and train recommendation models:

```bash
cd engine
jupyter notebook chatbot.ipynb
```

---

## 🧪 Example Questions & Reference Responses (Testing Guide)

Use the following example questions and reference responses to test your chatbot interface offline:

### 1. Platform Statistics & Overview

#### ❓ Question:

> "Give me a summary of total registered students and platform statistics."

#### 💬 Reference Response:

```markdown
### 📊 EduPulse System Overview (Live Local Database)

**Student Metrics:**

- **Total Registered Students**: 4,999
- **Tuition Status**: 3,466 Cleared | **1,533 Overdue**
- **Medical Clearance**: 3,686 Cleared | **1,313 Pending**

**Academic & Support Resources:**

- **Academic Resources**: 20,000 documents, past papers & lecture notes
- **Support Tickets**: 5 Open / 12 Total
- **Announcements & Campaigns**: 5 broadcast campaigns sent

**Registered Faculties (8):**

- Faculty of Agriculture
- Faculty of Engineering and Technology
- Faculty of Health Sciences
- Faculty of Humanities and Social Sciences
- Faculty of Law and Political Science
- Faculty of Science
- School of Education
- School of Languages and Translation
```

---

### 2. Tuition & Fees Enquiries

#### ❓ Question:

> "How many students have overdue tuition and how can they pay?"

#### 💬 Reference Response:

```markdown
### 💳 EduPulse Tuition & Fee Management

According to the live local database:

- **Overdue Tuition Accounts**: **1,533 students** currently have overdue tuition fees.
- **Cleared Accounts**: **3,466 students** have fully settled their balance.

#### 📌 How to Resolve Tuition Status:

1. Log into your **EduPulse Student Portal**.
2. Navigate to **Finances & Fees** -> **Tuition Payments**.
3. Select your semester installment and complete payment via **Mobile Money / Bank Transfer**.
4. Once verified, your status will instantly update from `Overdue` to `Cleared`.
```

---

### 3. Medical Clearance Process

#### ❓ Question:

> "What is the process for getting medical clearance?"

#### 💬 Reference Response:

```markdown
### 🩺 Medical Clearance Status & Process

Live platform statistics:

- **Pending Clearance**: **1,313 students** are awaiting medical validation.
- **Cleared Students**: **3,686 students** are fully cleared.

#### 📝 Steps to Obtain Medical Clearance:

1. Visit the **University Medical Centre** or an authorized health clinic.
2. Complete the required chest X-ray, lab screenings, and physical assessment.
3. Upload your signed medical form under **Student Portal -> Clearance -> Medical Document Upload**.
4. The Health Services team will verify your submission within **48 hours**.
```

---

### 4. Support Tickets & Helpdesk

#### ❓ Question:

> "How many support tickets are open and what are recent enquiries?"

#### 💬 Reference Response:

```markdown
### 🎫 Helpdesk & Support Tickets

Current Support Overview:

- **Active Open Tickets**: **5**
- **Total Logged Tickets**: 12

#### 🕒 Recent Support Enquiries:

- **#FE202601**: Unable to access portal after payment `[open]`
- **#FE202602**: Course registration error for Level 200 `[open]`
- **#FE202603**: Request for transcript verification `[open]`

#### 📩 How to Submit a Support Ticket:

1. Click on **Support & Helpdesk** in the sidebar.
2. Select category (Academic, Financial, Technical, Administrative).
3. Provide matricule number, subject line, and detailed description.
4. Track real-time progress under **My Tickets**.
```

---

### 5. Academic Resources & Study Materials

#### ❓ Question:

> "Can you recommend study materials and past papers for Level 200?"

#### 💬 Reference Response:

```markdown
### 📚 EduPulse Academic Resource Library

The library holds **20,000 academic resources** curated across all faculties.

#### 🌟 Recommended Study Materials:

- **Software Engineering Principles** (`PDF`) — Dept: _Computer Engineering_ (Level 200)
- **Calculus II Past Exam Papers** (`Past Paper`) — Dept: _Mathematics_ (Level 200)
- **Data Structures Video Tutorials** (`Video`) — Dept: _Computer Engineering_ (Level 200)

#### 🔍 How to Find Resources for Your Courses:

- Go to the **Resource Hub** on EduPulse.
- Filter by your **Faculty**, **Department**, and **Level** (e.g., Level 100-400).
- Download past examination papers, course outlines, and video tutorials for offline studying.
```

---

### 6. Academic Advice & Exam Preparation

#### ❓ Question:

> "Give me exam preparation tips for my upcoming university exams."

#### 💬 Reference Response:

```markdown
### 💡 Exam Preparation & Academic Success Tips

Here are proven strategies to boost your academic performance at EduPulse:

1. **Utilize Past Papers**: Download past exam papers from the **Resource Hub** to understand exam structure and recurring question patterns.
2. **Active Recall & Spaced Repetition**: Review notes in 25-minute focused blocks (Pomodoro technique) rather than late night cramming.
3. **Form Study Groups**: Collaborate with peers in your faculty.
4. **Monitor Support & Clearances**: Ensure your tuition and medical clearances are marked `Cleared` to prevent exam registration holds.
5. **Seek Academic Help Early**: Use the EduPulse Helpdesk to contact lecturers or academic advisors before mid-term exams.
```
