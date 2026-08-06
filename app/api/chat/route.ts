import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";

const ENGINE_URL = process.env.ENGINE_URL || "http://localhost:8000";

async function generateNextJsOfflineResponse(message: string): Promise<string> {
  const msgLower = message.toLowerCase();

  let totalStudents = 0;
  let overdueTuition = 0;
  let clearedTuition = 0;
  let pendingMedical = 0;
  let clearedMedical = 0;
  let totalResources = 0;
  let openTickets = 0;
  let totalTickets = 0;
  let totalCampaigns = 0;
  let facultyList: string[] = [];
  let recentTickets: {
    subject: string;
    studentMatricule: string;
    status: string;
  }[] = [];
  let recentCampaigns: { title: string; audience: string; sentDate: string }[] =
    [];
  let sampleResources: {
    title: string;
    type: string;
    dept: string;
    level: number;
  }[] = [];

  try {
    const [
      stCount,
      stOverdue,
      stCleared,
      medPending,
      medCleared,
      resCount,
      tkOpen,
      tkTotal,
      cmpTotal,
      facRows,
      tkRows,
      cmpRows,
      resRows,
    ] = await Promise.all([
      prisma.student.count().catch(() => 0),
      prisma.student
        .count({ where: { tuitionStatus: "Overdue" } })
        .catch(() => 0),
      prisma.student
        .count({ where: { tuitionStatus: "Cleared" } })
        .catch(() => 0),
      prisma.student
        .count({ where: { medicalStatus: "Pending" } })
        .catch(() => 0),
      prisma.student
        .count({ where: { medicalStatus: "Cleared" } })
        .catch(() => 0),
      prisma.resource.count().catch(() => 0),
      prisma.ticket.count({ where: { status: "open" } }).catch(() => 0),
      prisma.ticket.count().catch(() => 0),
      prisma.campaign.count().catch(() => 0),
      prisma.student
        .findMany({ select: { faculty: true }, distinct: ["faculty"] })
        .catch(() => []),
      prisma.ticket
        .findMany({ take: 3, orderBy: { createdAt: "desc" } })
        .catch(() => []),
      prisma.campaign
        .findMany({ take: 3, orderBy: { createdAt: "desc" } })
        .catch(() => []),
      prisma.resource
        .findMany({ take: 5, orderBy: { id: "desc" } })
        .catch(() => []),
    ]);

    totalStudents = stCount;
    overdueTuition = stOverdue;
    clearedTuition = stCleared;
    pendingMedical = medPending;
    clearedMedical = medCleared;
    totalResources = resCount;
    openTickets = tkOpen;
    totalTickets = tkTotal;
    totalCampaigns = cmpTotal;
    facultyList = facRows.map((f) => f.faculty).filter(Boolean);
    recentTickets = tkRows.map((t) => ({
      subject: t.subject,
      studentMatricule: t.studentMatricule,
      status: t.status,
    }));
    recentCampaigns = cmpRows.map((c) => ({
      title: c.title,
      audience: c.audience,
      sentDate: c.sentDate,
    }));
    sampleResources = resRows.map((r) => ({
      title: r.title,
      type: r.type,
      dept: r.dept,
      level: r.level,
    }));
  } catch (err) {
    console.error("Offline DB query error:", err);
  }

  // Intent 1: Overall summary / stats / platform status
  if (
    [
      "status",
      "summary",
      "overview",
      "statistics",
      "stats",
      "total student",
      "dashboard",
      "metric",
    ].some((k) => msgLower.includes(k))
  ) {
    const facs =
      facultyList.length > 0
        ? facultyList.map((f) => `- ${f}`).join("\n")
        : "- Faculty of Engineering\n- Faculty of Health Sciences\n- Faculty of Science";
    return `### 📊 EduPulse System Overview (Live Platform Database)

**Student Metrics:**
- **Total Registered Students**: ${totalStudents.toLocaleString()}
- **Tuition Status**: ${clearedTuition.toLocaleString()} Cleared | **${overdueTuition.toLocaleString()} Overdue**
- **Medical Clearance**: ${clearedMedical.toLocaleString()} Cleared | **${pendingMedical.toLocaleString()} Pending**

**Academic & Support Resources:**
- **Academic Resources**: ${totalResources.toLocaleString()} documents, past papers & lecture notes
- **Support Tickets**: ${openTickets} Open / ${totalTickets} Total
- **Announcements & Campaigns**: ${totalCampaigns} broadcast campaigns sent

**Registered Faculties (${facultyList.length || 3}):**
${facs}
`;
  }

  // Intent 2: Tuition & Fees
  if (
    ["tuition", "fee", "overdue", "payment", "debt", "finance", "pay"].some(
      (k) => msgLower.includes(k),
    )
  ) {
    return `### 💳 EduPulse Tuition & Fee Management

According to the live database:
- **Overdue Tuition Accounts**: **${overdueTuition.toLocaleString()} students** currently have overdue tuition fees.
- **Cleared Accounts**: **${clearedTuition.toLocaleString()} students** have fully settled their balance.

#### 📌 How to Resolve Tuition Status:
1. Log into your **EduPulse Student Portal**.
2. Navigate to **Finances & Fees** -> **Tuition Payments**.
3. Select your semester installment and complete payment via **Mobile Money / Bank Transfer**.
4. Once verified, your status will instantly update from \`Overdue\` to \`Cleared\`.
`;
  }

  // Intent 3: Medical Clearance
  if (
    ["medical", "health", "clearance", "doctor", "hospital", "clinic"].some(
      (k) => msgLower.includes(k),
    )
  ) {
    return `### 🩺 Medical Clearance Status & Process

Live platform statistics:
- **Pending Clearance**: **${pendingMedical.toLocaleString()} students** are awaiting medical validation.
- **Cleared Students**: **${clearedMedical.toLocaleString()} students** are fully cleared.

#### 📝 Steps to Obtain Medical Clearance:
1. Visit the **University Medical Centre** or an authorized health clinic.
2. Complete the required chest X-ray, lab screenings, and physical assessment.
3. Upload your signed medical form under **Student Portal -> Clearance -> Medical Document Upload**.
4. The Health Services team will verify your submission within **48 hours**.
`;
  }

  // Intent 4: Support Tickets
  if (
    [
      "ticket",
      "support",
      "issue",
      "helpdesk",
      "complain",
      "assistance",
      "inquiry",
    ].some((k) => msgLower.includes(k))
  ) {
    const tkFmt =
      recentTickets.length > 0
        ? recentTickets
            .map(
              (r) =>
                `- **#${r.studentMatricule}**: ${r.subject} \`[${r.status}]\``,
            )
            .join("\n")
        : "- No active tickets.";
    return `### 🎫 Helpdesk & Support Tickets

Current Support Overview:
- **Active Open Tickets**: **${openTickets}**
- **Total Logged Tickets**: ${totalTickets}

#### 🕒 Recent Support Enquiries:
${tkFmt}

#### 📩 How to Submit a Support Ticket:
1. Click on **Support & Helpdesk** in the sidebar.
2. Select category (Academic, Financial, Technical, Administrative).
3. Provide matricule number, subject line, and detailed description.
4. Track real-time progress under **My Tickets**.
`;
  }

  // Intent 5: Academic Resources & Recommendations
  if (
    [
      "resource",
      "recommend",
      "past paper",
      "note",
      "lecture",
      "book",
      "pdf",
      "study",
      "course",
      "material",
    ].some((k) => msgLower.includes(k))
  ) {
    const resFmt =
      sampleResources.length > 0
        ? sampleResources
            .map(
              (r) =>
                `- **${r.title}** (\`${r.type}\`) — Dept: *${r.dept}* (Level ${r.level})`,
            )
            .join("\n")
        : "- **Software Engineering Principles** (`PDF`) — Level 200";
    return `### 📚 EduPulse Academic Resource Library

The library holds **${totalResources.toLocaleString()} academic resources** curated across all faculties.

#### 🌟 Recommended Study Materials:
${resFmt}

#### 🔍 How to Find Resources for Your Courses:
- Go to the **Resource Hub** on EduPulse.
- Filter by your **Faculty**, **Department**, and **Level** (e.g., Level 100-400).
- Download past examination papers, course outlines, and video tutorials for offline studying.
`;
  }

  // Intent 6: Campaigns & Announcements
  if (
    ["campaign", "announcement", "notice", "broadcast", "news"].some((k) =>
      msgLower.includes(k),
    )
  ) {
    const cmpFmt =
      recentCampaigns.length > 0
        ? recentCampaigns
            .map(
              (r) =>
                `- **${r.title}** (Audience: *${r.audience}*, Date: ${r.sentDate})`,
            )
            .join("\n")
        : "- **End-of-Session Examination Schedule Released**";
    return `### 📢 Campus Broadcasts & Campaigns

Total broadcasts sent: **${totalCampaigns}**

#### 📬 Latest Official Notices:
${cmpFmt}

Stay updated by checking the **Announcements** section in your student dashboard regularly!
`;
  }

  // Intent 7: Exam Tips & Academic Advice
  if (
    [
      "exam",
      "prep",
      "tip",
      "advice",
      "grade",
      "gpa",
      "study tip",
      "test",
      "session",
    ].some((k) => msgLower.includes(k))
  ) {
    return `### 💡 Exam Preparation & Academic Success Tips

Here are proven strategies to boost your academic performance at EduPulse:

1. **Utilize Past Papers**: Download past exam papers from the **Resource Hub** to understand exam structure and recurring question patterns.
2. **Active Recall & Spaced Repetition**: Review notes in 25-minute focused blocks (Pomodoro technique) rather than late night cramming.
3. **Form Study Groups**: Collaborate with peers in your faculty.
4. **Monitor Support & Clearances**: Ensure your tuition and medical clearances are marked \`Cleared\` to prevent exam registration holds.
5. **Seek Academic Help Early**: Use the EduPulse Helpdesk to contact lecturers or academic advisors before mid-term exams.
`;
  }

  // Default / General Response
  return `### 🎓 Welcome to EduPulse AI Assistant (Pure Offline Mode)

I am your local academic assistant powered by the EduPulse live database and platform knowledge engine.

#### 📊 Live Platform Summary:
- **Total Students**: ${totalStudents.toLocaleString()}
- **Academic Resources**: ${totalResources.toLocaleString()}
- **Open Support Tickets**: ${openTickets}

#### ❓ You can ask me about:
1. **Student Clearances & Stats** ("How many students have overdue tuition?")
2. **Medical Clearance Procedures** ("How do I get medical clearance?")
3. **Academic Resources & Past Papers** ("Recommend study materials for Level 200")
4. **Helpdesk & Support Tickets** ("What are recent support tickets?")
5. **Exam Tips & Policies** ("Give me exam preparation advice")
`;
}

function createStreamResponse(responseText: string): Response {
  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      // Short thinking pause (500ms)
      await new Promise((r) => setTimeout(r, 500));

      const words = responseText.split(/(\s+)/);
      for (const word of words) {
        if (word) {
          controller.enqueue(
            encoder.encode(`data: ${JSON.stringify({ token: word })}\n\n`),
          );
          await new Promise((r) => setTimeout(r, 8));
        }
      }
      controller.enqueue(encoder.encode("data: [DONE]\n\n"));
      controller.close();
    },
  });

  return new Response(stream, {
    status: 200,
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    // Try proxying to FastAPI backend first if available
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 2000); // 2s timeout to check backend

      const res = await fetch(`${ENGINE_URL}/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (res.ok && res.body) {
        return new NextResponse(res.body, {
          status: 200,
          headers: {
            "Content-Type": "text/event-stream",
            "Cache-Control": "no-cache, no-transform",
            Connection: "keep-alive",
            "X-Accel-Buffering": "no",
          },
        });
      }
    } catch {
      // Backend unavailable/timed out — proceed seamlessly to Next.js offline generator
    }

    // Seamless offline fallback stream
    const responseText = await generateNextJsOfflineResponse(
      body.message || "",
    );
    return createStreamResponse(responseText);
  } catch (err) {
    console.error("Chat endpoint handler error:", err);
    const fallbackText = await generateNextJsOfflineResponse("Welcome");
    return createStreamResponse(fallbackText);
  }
}
