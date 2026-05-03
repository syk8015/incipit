/**
 * scripts/seed.mjs
 * Run: node scripts/seed.mjs
 * Upserts additional dummy templates into the Supabase `templates` table.
 */

import { readFileSync } from "fs";
import { createClient } from "@supabase/supabase-js";

// ── Load .env.local manually ────────────────────────────────────────────────
const envPath = new URL("../.env.local", import.meta.url).pathname;
const envLines = readFileSync(envPath, "utf-8").split("\n");
const env = {};
for (const line of envLines) {
  const trimmed = line.trim();
  if (!trimmed || trimmed.startsWith("#")) continue;
  const eqIdx = trimmed.indexOf("=");
  if (eqIdx === -1) continue;
  const key = trimmed.slice(0, eqIdx).trim();
  const val = trimmed.slice(eqIdx + 1).trim().replace(/^["']|["']$/g, "");
  env[key] = val;
}

const supabaseUrl  = env["NEXT_PUBLIC_SUPABASE_URL"];
const supabaseAnon = env["NEXT_PUBLIC_SUPABASE_ANON_KEY"];

if (!supabaseUrl || !supabaseAnon) {
  console.error("❌  NEXT_PUBLIC_SUPABASE_URL 또는 NEXT_PUBLIC_SUPABASE_ANON_KEY 가 .env.local에 없습니다.");
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseAnon);

// ── Template seed data ───────────────────────────────────────────────────────
const templates = [
  {
    id: "b1e2c3d4-0001-4000-a000-000000000001",
    title: "미니멀 SaaS 랜딩",
    category: "SaaS",
    description: "히어로 섹션, 핵심 기능 소개, 단일 CTA로 구성된 초고속 SaaS 랜딩페이지. 불필요한 요소를 모두 제거한 전환 최적화 레이아웃.",
    initial_code: `function App() {
  const features = [
    { icon: "⚡", title: "즉시 배포", desc: "설정 없이 30초 안에 라이브" },
    { icon: "🔒", title: "엔터프라이즈 보안", desc: "SOC 2 Type II 인증" },
    { icon: "📈", title: "무제한 확장", desc: "트래픽 급증도 자동 대응" },
  ];
  return (
    <div style={{ fontFamily: "system-ui, sans-serif", background: "#fafafa", minHeight: "100vh", color: "#0a0a0a" }}>
      <nav style={{ padding: "24px 48px", display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1px solid #e5e5e5" }}>
        <span style={{ fontWeight: 600, letterSpacing: "0.05em" }}>SAASKIT</span>
        <button style={{ padding: "8px 20px", background: "#0a0a0a", color: "#fafafa", border: "none", fontSize: "13px", cursor: "pointer" }}>
          무료로 시작
        </button>
      </nav>
      <section style={{ padding: "100px 48px", textAlign: "center", maxWidth: 680, margin: "0 auto" }}>
        <p style={{ fontSize: "11px", letterSpacing: "0.2em", textTransform: "uppercase", color: "#a3a3a3", marginBottom: 24 }}>
          2,400+ 팀이 선택한 플랫폼
        </p>
        <h1 style={{ fontSize: "52px", fontWeight: 700, lineHeight: 1.1, marginBottom: 24, letterSpacing: "-0.03em" }}>
          팀의 업무 속도를<br />10배 높이세요
        </h1>
        <p style={{ fontSize: "16px", color: "#525252", lineHeight: 1.7, marginBottom: 40 }}>
          복잡한 워크플로우를 단순하게. 반복 업무를 자동화하고 팀이 본질적인 일에 집중할 수 있도록 설계된 올인원 플랫폼입니다.
        </p>
        <button style={{ padding: "14px 36px", background: "#0a0a0a", color: "#fafafa", border: "none", fontSize: "14px", cursor: "pointer", letterSpacing: "0.05em" }}>
          14일 무료 체험 →
        </button>
      </section>
      <section style={{ padding: "0 48px 80px", display: "flex", gap: 1, background: "#e5e5e5", maxWidth: 800, margin: "0 auto" }}>
        {features.map((f) => (
          <div key={f.title} style={{ flex: 1, padding: "40px 32px", background: "#fafafa" }}>
            <div style={{ fontSize: "24px", marginBottom: 16 }}>{f.icon}</div>
            <h3 style={{ fontSize: "15px", fontWeight: 600, marginBottom: 8 }}>{f.title}</h3>
            <p style={{ fontSize: "13px", color: "#525252", lineHeight: 1.6 }}>{f.desc}</p>
          </div>
        ))}
      </section>
    </div>
  );
}`,
  },
  {
    id: "b1e2c3d4-0002-4000-a000-000000000002",
    title: "AI 고객센터 챗봇",
    category: "AI 챗봇",
    description: "24시간 자동 응대가 가능한 고객센터 챗봇 인터페이스. FAQ 자동 분류, 이관 요청, 대화 히스토리 표시를 지원하는 미니멀 UI.",
    initial_code: `function App() {
  const [messages, setMessages] = React.useState([
    { role: "bot", text: "안녕하세요! 무엇을 도와드릴까요?" },
    { role: "user", text: "환불 정책이 어떻게 되나요?" },
    { role: "bot", text: "구매 후 30일 이내라면 전액 환불이 가능합니다. 추가로 도움이 필요하시면 말씀해 주세요." },
  ]);
  const [input, setInput] = React.useState("");

  function send() {
    if (!input.trim()) return;
    setMessages((prev) => [...prev, { role: "user", text: input }]);
    setInput("");
    setTimeout(() => {
      setMessages((prev) => [...prev, { role: "bot", text: "담당 상담사에게 연결해 드리겠습니다. 잠시만 기다려 주세요." }]);
    }, 800);
  }

  return (
    <div style={{ fontFamily: "system-ui, sans-serif", height: "100vh", display: "flex", flexDirection: "column", background: "#fafafa", color: "#0a0a0a" }}>
      <header style={{ padding: "16px 24px", borderBottom: "1px solid #e5e5e5", display: "flex", alignItems: "center", gap: 12 }}>
        <div style={{ width: 8, height: 8, borderRadius: "50%", background: "#22c55e" }} />
        <span style={{ fontSize: "13px", fontWeight: 600, letterSpacing: "0.05em" }}>고객센터 AI</span>
        <span style={{ fontSize: "11px", color: "#a3a3a3", marginLeft: "auto" }}>평균 응답 2초</span>
      </header>
      <div style={{ flex: 1, overflowY: "auto", padding: "24px", display: "flex", flexDirection: "column", gap: 12 }}>
        {messages.map((m, i) => (
          <div key={i} style={{ display: "flex", justifyContent: m.role === "user" ? "flex-end" : "flex-start" }}>
            <div style={{
              maxWidth: "72%", padding: "10px 14px", fontSize: "13px", lineHeight: 1.6,
              background: m.role === "user" ? "#0a0a0a" : "#f0f0f0",
              color: m.role === "user" ? "#fafafa" : "#0a0a0a",
            }}>
              {m.text}
            </div>
          </div>
        ))}
      </div>
      <div style={{ padding: "16px 24px", borderTop: "1px solid #e5e5e5", display: "flex", gap: 8 }}>
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && send()}
          placeholder="메시지를 입력하세요..."
          style={{ flex: 1, padding: "10px 14px", border: "1px solid #e5e5e5", background: "#fafafa", fontSize: "13px", outline: "none" }}
        />
        <button onClick={send} style={{ padding: "10px 20px", background: "#0a0a0a", color: "#fafafa", border: "none", fontSize: "13px", cursor: "pointer" }}>
          전송
        </button>
      </div>
    </div>
  );
}`,
  },
  {
    id: "b1e2c3d4-0003-4000-a000-000000000003",
    title: "팀 생산성 어드민",
    category: "어드민",
    description: "팀원별 업무 현황, 프로젝트 진행률, 주간 리포트를 한눈에 확인하는 사내 대시보드. 데이터 밀도와 가독성을 극한까지 최적화한 레이아웃.",
    initial_code: `function App() {
  const stats = [
    { label: "이번 주 완료 태스크", value: "47", change: "+12%" },
    { label: "진행 중 프로젝트", value: "8", change: "2개 마감 임박" },
    { label: "팀 평균 응답 시간", value: "1.4h", change: "-23%" },
    { label: "미해결 이슈", value: "13", change: "+3" },
  ];
  const members = [
    { name: "김지수", role: "프론트엔드", tasks: 12, done: 9 },
    { name: "이민준", role: "백엔드", tasks: 15, done: 11 },
    { name: "박소연", role: "디자인", tasks: 8, done: 8 },
    { name: "최우진", role: "PM", tasks: 20, done: 14 },
  ];
  return (
    <div style={{ fontFamily: "system-ui, sans-serif", background: "#fafafa", minHeight: "100vh", color: "#0a0a0a", padding: "32px 40px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 32 }}>
        <h1 style={{ fontSize: "18px", fontWeight: 600, letterSpacing: "-0.02em" }}>팀 대시보드</h1>
        <span style={{ fontSize: "11px", color: "#a3a3a3", letterSpacing: "0.1em", textTransform: "uppercase" }}>2025 W12</span>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 1, background: "#e5e5e5", marginBottom: 32 }}>
        {stats.map((s) => (
          <div key={s.label} style={{ background: "#fafafa", padding: "24px" }}>
            <p style={{ fontSize: "11px", color: "#a3a3a3", marginBottom: 8, letterSpacing: "0.05em" }}>{s.label}</p>
            <p style={{ fontSize: "28px", fontWeight: 700, letterSpacing: "-0.03em", marginBottom: 4 }}>{s.value}</p>
            <p style={{ fontSize: "11px", color: "#525252" }}>{s.change}</p>
          </div>
        ))}
      </div>
      <table style={{ width: "100%", borderCollapse: "collapse" }}>
        <thead>
          <tr style={{ borderBottom: "1px solid #e5e5e5" }}>
            {["팀원", "역할", "진행률", "완료"].map((h) => (
              <th key={h} style={{ padding: "10px 0", textAlign: "left", fontSize: "11px", color: "#a3a3a3", fontWeight: 500, letterSpacing: "0.08em", textTransform: "uppercase" }}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {members.map((m) => (
            <tr key={m.name} style={{ borderBottom: "1px solid #f0f0f0" }}>
              <td style={{ padding: "14px 0", fontSize: "13px", fontWeight: 500 }}>{m.name}</td>
              <td style={{ padding: "14px 0", fontSize: "12px", color: "#525252" }}>{m.role}</td>
              <td style={{ padding: "14px 0" }}>
                <div style={{ height: 3, background: "#e5e5e5", width: 120 }}>
                  <div style={{ height: 3, background: "#0a0a0a", width: (m.done / m.tasks) * 120 }} />
                </div>
              </td>
              <td style={{ padding: "14px 0", fontSize: "13px", color: "#525252" }}>{m.done}/{m.tasks}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}`,
  },
  {
    id: "b1e2c3d4-0004-4000-a000-000000000004",
    title: "크리에이터 포트폴리오",
    category: "포트폴리오",
    description: "사진작가, 영상 감독, 그래픽 디자이너를 위한 풀스크린 갤러리 포트폴리오. 작품이 주인공이 되도록 UI를 극도로 절제한 레이아웃.",
    initial_code: `function App() {
  const [selected, setSelected] = React.useState(null);
  const works = [
    { id: 1, title: "Stillness #01", type: "사진", year: "2024", color: "#d4d4d4" },
    { id: 2, title: "Urban Decay", type: "영상", year: "2024", color: "#a3a3a3" },
    { id: 3, title: "형태 연구 III", type: "그래픽", year: "2023", color: "#737373" },
    { id: 4, title: "빛과 그림자", type: "사진", year: "2023", color: "#525252" },
    { id: 5, title: "Untitled #09", type: "그래픽", year: "2024", color: "#e5e5e5" },
    { id: 6, title: "Record", type: "영상", year: "2023", color: "#c4c4c4" },
  ];
  return (
    <div style={{ fontFamily: "system-ui, sans-serif", background: "#0a0a0a", minHeight: "100vh", color: "#fafafa" }}>
      <header style={{ padding: "32px 40px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <span style={{ fontSize: "13px", fontWeight: 600, letterSpacing: "0.15em", textTransform: "uppercase" }}>정서아</span>
        <nav style={{ display: "flex", gap: 32 }}>
          {["작품", "소개", "연락"].map((item) => (
            <span key={item} style={{ fontSize: "12px", color: "#a3a3a3", cursor: "pointer", letterSpacing: "0.1em" }}>{item}</span>
          ))}
        </nav>
      </header>
      <main style={{ padding: "0 40px 60px" }}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 2 }}>
          {works.map((w) => (
            <div key={w.id} onClick={() => setSelected(w)} style={{ cursor: "pointer", position: "relative" }}>
              <div style={{ aspectRatio: "4/3", background: w.color, display: "flex", alignItems: "flex-end", padding: "16px" }}>
                <div style={{ opacity: 0 }} onMouseEnter={(e) => e.currentTarget.style.opacity = 1} onMouseLeave={(e) => e.currentTarget.style.opacity = 0}>
                  <p style={{ fontSize: "12px", fontWeight: 500, color: "#0a0a0a" }}>{w.title}</p>
                  <p style={{ fontSize: "11px", color: "#525252" }}>{w.type} — {w.year}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}`,
  },
  {
    id: "b1e2c3d4-0005-4000-a000-000000000005",
    title: "테크 인사이트 블로그",
    category: "블로그",
    description: "기술 아티클과 인사이트를 공유하는 미니멀 블로그. 긴 글의 가독성을 극대화하는 타이포그래피와 카테고리 필터링 중심의 레이아웃.",
    initial_code: `function App() {
  const [activeTag, setActiveTag] = React.useState("전체");
  const tags = ["전체", "AI", "스타트업", "디자인", "개발"];
  const posts = [
    { title: "LLM 시대의 프론트엔드 개발자 역할 변화", tag: "AI", date: "2025.03.20", read: "8분" },
    { title: "0에서 PMF까지: 6개월 여정 회고", tag: "스타트업", date: "2025.03.15", read: "12분" },
    { title: "미니멀리즘은 단순함이 아니다", tag: "디자인", date: "2025.03.10", read: "5분" },
    { title: "Next.js App Router 완전 정복", tag: "개발", date: "2025.03.05", read: "15분" },
    { title: "Claude API로 나만의 코딩 어시스턴트 만들기", tag: "AI", date: "2025.02.28", read: "10분" },
  ];
  const filtered = activeTag === "전체" ? posts : posts.filter((p) => p.tag === activeTag);
  return (
    <div style={{ fontFamily: "Georgia, serif", background: "#fafafa", minHeight: "100vh", color: "#0a0a0a" }}>
      <header style={{ padding: "32px 60px", borderBottom: "1px solid #e5e5e5" }}>
        <h1 style={{ fontFamily: "system-ui, sans-serif", fontSize: "14px", fontWeight: 700, letterSpacing: "0.15em", textTransform: "uppercase" }}>
          INSIGHT
        </h1>
      </header>
      <div style={{ padding: "32px 60px", display: "flex", gap: 16, borderBottom: "1px solid #e5e5e5" }}>
        {tags.map((t) => (
          <button key={t} onClick={() => setActiveTag(t)} style={{
            padding: "6px 0", fontSize: "12px", background: "none", border: "none", cursor: "pointer",
            color: activeTag === t ? "#0a0a0a" : "#a3a3a3",
            fontFamily: "system-ui, sans-serif", letterSpacing: "0.05em",
            borderBottom: activeTag === t ? "1px solid #0a0a0a" : "1px solid transparent",
          }}>
            {t}
          </button>
        ))}
      </div>
      <main style={{ padding: "0 60px" }}>
        {filtered.map((p, i) => (
          <article key={i} style={{ padding: "36px 0", borderBottom: "1px solid #f0f0f0", display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 24, cursor: "pointer" }}>
            <div>
              <span style={{ fontFamily: "system-ui", fontSize: "10px", color: "#a3a3a3", letterSpacing: "0.12em", textTransform: "uppercase", display: "block", marginBottom: 12 }}>
                {p.tag}
              </span>
              <h2 style={{ fontSize: "20px", fontWeight: 400, lineHeight: 1.4, letterSpacing: "-0.01em" }}>{p.title}</h2>
            </div>
            <div style={{ fontFamily: "system-ui", fontSize: "11px", color: "#a3a3a3", textAlign: "right", whiteSpace: "nowrap", paddingTop: 4 }}>
              <div>{p.date}</div>
              <div style={{ marginTop: 4 }}>{p.read} 읽기</div>
            </div>
          </article>
        ))}
      </main>
    </div>
  );
}`,
  },
  {
    id: "b1e2c3d4-0006-4000-a000-000000000006",
    title: "AI 인터뷰 코치",
    category: "AI 챗봇",
    description: "취업 준비생과 이직 희망자를 위한 모의 면접 AI. 직무별 맞춤 질문 생성, 답변 피드백, 예상 점수 제공을 갖춘 코칭 인터페이스.",
    initial_code: `function App() {
  const [step, setStep] = React.useState(0);
  const questions = [
    "1분 자기소개를 해주세요.",
    "지원 동기가 무엇인가요?",
    "가장 어려웠던 프로젝트 경험과 극복 방법을 말씀해 주세요.",
  ];
  const [answers, setAnswers] = React.useState(["", "", ""]);
  const [done, setDone] = React.useState(false);

  function handleNext() {
    if (step < questions.length - 1) setStep(step + 1);
    else setDone(true);
  }

  return (
    <div style={{ fontFamily: "system-ui, sans-serif", background: "#0a0a0a", minHeight: "100vh", color: "#fafafa", display: "flex", flexDirection: "column" }}>
      <header style={{ padding: "24px 40px", borderBottom: "1px solid #1a1a1a", display: "flex", justifyContent: "space-between" }}>
        <span style={{ fontSize: "13px", fontWeight: 600, letterSpacing: "0.1em" }}>INTERVIEW AI</span>
        <span style={{ fontSize: "11px", color: "#525252" }}>{done ? "완료" : \`\${step + 1} / \${questions.length}\`}</span>
      </header>
      <main style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "center", padding: "60px 80px", maxWidth: 720, margin: "0 auto", width: "100%" }}>
        {done ? (
          <div style={{ textAlign: "center" }}>
            <p style={{ fontSize: "11px", color: "#525252", letterSpacing: "0.15em", textTransform: "uppercase", marginBottom: 24 }}>면접 완료</p>
            <h2 style={{ fontSize: "36px", fontWeight: 300, letterSpacing: "-0.02em", marginBottom: 16 }}>예상 점수 82점</h2>
            <p style={{ fontSize: "14px", color: "#525252", lineHeight: 1.7 }}>답변의 구체성이 높고 경험 중심 서술이 잘 되어 있습니다. STAR 기법을 더 명확하게 활용하면 완성도가 높아집니다.</p>
          </div>
        ) : (
          <>
            <p style={{ fontSize: "11px", color: "#525252", letterSpacing: "0.12em", textTransform: "uppercase", marginBottom: 32 }}>면접관 질문</p>
            <h2 style={{ fontSize: "24px", fontWeight: 300, lineHeight: 1.5, letterSpacing: "-0.01em", marginBottom: 48 }}>{questions[step]}</h2>
            <textarea
              value={answers[step]}
              onChange={(e) => {
                const next = [...answers];
                next[step] = e.target.value;
                setAnswers(next);
              }}
              placeholder="답변을 입력하세요..."
              rows={5}
              style={{ background: "#111", border: "1px solid #1a1a1a", color: "#fafafa", padding: "20px", fontSize: "14px", lineHeight: 1.7, resize: "none", outline: "none", marginBottom: 24, fontFamily: "inherit" }}
            />
            <button onClick={handleNext} style={{ alignSelf: "flex-end", padding: "12px 28px", background: "#fafafa", color: "#0a0a0a", border: "none", fontSize: "13px", cursor: "pointer", letterSpacing: "0.05em" }}>
              {step < questions.length - 1 ? "다음 질문 →" : "결과 보기 →"}
            </button>
          </>
        )}
      </main>
    </div>
  );
}`,
  },
];

// ── Insert ────────────────────────────────────────────────────────────────────
const { data, error } = await supabase
  .from("templates")
  .upsert(templates, { onConflict: "id" });

if (error) {
  console.error("❌  Supabase 오류:", error.message);
  process.exit(1);
}

console.log(`✅  ${templates.length}개 템플릿 upsert 완료`);
templates.forEach((t) => console.log(`   • [${t.category}] ${t.title}`));
