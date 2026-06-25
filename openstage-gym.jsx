import { useState, useEffect, useRef } from "react";

// ─── Persistent Storage ───────────────────────────────────────────────────────
const STORAGE_KEY = "openstage_data";
const defaultData = {
  user: { name: "Jordan Smith", initials: "JS", goal: "Build muscle", frequency: 4, experience: "Intermediate", location: "Commercial gym", eating: "High protein", height: "5'11\"", weight: 183, goalWeight: 175 },
  checkIns: [
    { id: 1, date: "2026-06-23", type: "Weight training", duration: "30–60 min", intensity: "Solid", verified: true, note: "Upper body push" },
    { id: 2, date: "2026-06-22", type: "Cardio", duration: "30–60 min", intensity: "Easy", verified: true, note: "Morning run" },
    { id: 3, date: "2026-06-21", type: "Weight training", duration: "60–90 min", intensity: "Hard", verified: false, note: "Leg day" },
    { id: 4, date: "2026-06-19", type: "Weight training", duration: "30–60 min", intensity: "Solid", verified: true, note: "Pull day" },
    { id: 5, date: "2026-06-18", type: "Cardio", duration: "Under 30 min", intensity: "Easy", verified: true, note: "Walk" },
    { id: 6, date: "2026-06-17", type: "Weight training", duration: "30–60 min", intensity: "Solid", verified: true, note: "Push day" },
    { id: 7, date: "2026-06-16", type: "Weight training", duration: "60–90 min", intensity: "Hard", verified: true, note: "Full body" },
    { id: 8, date: "2026-06-14", type: "Cardio", duration: "30–60 min", intensity: "Solid", verified: true, note: "Bike" },
  ],
  weeklyWeights: [
    { week: "Jun 2", weight: 186 },
    { week: "Jun 9", weight: 185 },
    { week: "Jun 16", weight: 184 },
    { week: "Jun 23", weight: 183 },
  ],
  crewPending: [
    { id: 1, name: "Marcus K.", initials: "MK", type: "Leg day", duration: "60 min", intensity: "Hard" },
    { id: 2, name: "Rena L.", initials: "RL", type: "Morning run", duration: "40 min", intensity: "Easy" },
    { id: 3, name: "Dev P.", initials: "DP", type: "Yoga + habits", duration: "45 min", intensity: "Solid" },
  ],
  rank: 28,
  streak: 14,
};

function load() {
  try { const d = localStorage.getItem(STORAGE_KEY); return d ? JSON.parse(d) : defaultData; }
  catch { return defaultData; }
}
function save(data) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); } catch {}
}

// ─── Helpers ─────────────────────────────────────────────────────────────────
const fmt = (d) => new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric" });
const today = () => new Date().toISOString().split("T")[0];
const isoWeek = (d) => { const dt = new Date(d); return `${dt.getFullYear()}-W${String(Math.ceil((((dt - new Date(dt.getFullYear(), 0, 1)) / 86400000) + new Date(dt.getFullYear(), 0, 1).getDay() + 1) / 7)).padStart(2, "0")}`; };
function getStreak(checkIns) {
  const sorted = [...checkIns].sort((a, b) => new Date(b.date) - new Date(a.date));
  let streak = 0, prev = null;
  for (const ci of sorted) {
    const d = new Date(ci.date); d.setHours(0, 0, 0, 0);
    if (!prev) { streak = 1; prev = d; continue; }
    const diff = (prev - d) / 86400000;
    if (diff === 1 || diff === 2) { streak++; prev = d; } else break;
  }
  return streak;
}
function getWeekCount(checkIns) {
  const wk = isoWeek(today());
  return checkIns.filter(c => isoWeek(c.date) === wk).length;
}

// ─── Design tokens ─────────────────────────────────────────────────────────
const T = {
  orange: "#D85A30", orangeL: "#FAECE7", orangeM: "#F0997B",
  dark: "#1a1a18", mid: "#5F5E5A", muted: "#888780",
  bg: "var(--color-background-primary)", bg2: "var(--color-background-secondary)",
  border: "rgba(0,0,0,0.1)", text: "var(--color-text-primary)", text2: "var(--color-text-secondary)",
  green: "#3B6D11", greenL: "#EAF3DE", blue: "#185FA5", blueL: "#E6F1FB",
  r: "14px", rsm: "8px",
};

const css = {
  app: { fontFamily: "var(--font-sans)", background: T.bg2, minHeight: "100vh", display: "flex", justifyContent: "center", alignItems: "flex-start" },
  shell: { width: "100%", maxWidth: 430, minHeight: "100vh", background: T.bg, position: "relative", display: "flex", flexDirection: "column" },
  topbar: { padding: "14px 18px 12px", display: "flex", alignItems: "center", justifyContent: "space-between", borderBottom: `0.5px solid ${T.border}`, background: T.bg, position: "sticky", top: 0, zIndex: 10 },
  logo: { fontSize: 17, fontWeight: 500, color: T.orange, letterSpacing: -0.3 },
  body: { flex: 1, overflowY: "auto", padding: "18px 18px 88px" },
  bottomNav: { position: "sticky", bottom: 0, background: T.bg, borderTop: `0.5px solid ${T.border}`, display: "flex", zIndex: 20 },
  navItem: (active) => ({ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", padding: "10px 4px 8px", cursor: "pointer", border: "none", background: "none", gap: 2, color: active ? T.orange : T.muted }),
  card: { background: T.bg, border: `0.5px solid ${T.border}`, borderRadius: T.r, padding: "14px 16px", marginBottom: 10 },
  pill: (type) => ({ display: "inline-flex", alignItems: "center", gap: 4, padding: "3px 9px", borderRadius: 20, fontSize: 11, fontWeight: 500, background: type === "green" ? T.greenL : type === "orange" ? T.orangeL : "var(--color-background-secondary)", color: type === "green" ? T.green : type === "orange" ? "#993C1D" : T.mid }),
  btnP: { width: "100%", padding: "13px", background: T.orange, color: "#fff", border: "none", borderRadius: T.r, fontSize: 15, fontWeight: 500, cursor: "pointer" },
  btnS: { width: "100%", padding: "12px", background: "transparent", color: T.orange, border: `1.5px solid ${T.orange}`, borderRadius: T.r, fontSize: 15, fontWeight: 500, cursor: "pointer" },
  choiceBtn: (selected) => ({ display: "flex", alignItems: "center", gap: 10, padding: "11px 13px", border: selected ? `1.5px solid ${T.orange}` : `1px solid ${T.border}`, borderRadius: T.rsm, background: selected ? T.orangeL : T.bg, cursor: "pointer", marginBottom: 8, width: "100%", textAlign: "left", fontSize: 14, color: selected ? "#993C1D" : T.text, fontFamily: "var(--font-sans)" }),
  statCard: { background: T.bg2, borderRadius: T.rsm, padding: "12px", textAlign: "center", flex: 1 },
  avatar: (size=40) => ({ width: size, height: size, borderRadius: "50%", background: T.orangeL, display: "flex", alignItems: "center", justifyContent: "center", fontSize: size*0.34, fontWeight: 500, color: "#993C1D", flexShrink: 0 }),
  divider: { height: "0.5px", background: T.border, margin: "14px 0" },
  label: { fontSize: 11, color: T.muted, textTransform: "uppercase", letterSpacing: 0.6, marginBottom: 6 },
  h2: { fontSize: 18, fontWeight: 500, color: T.text, margin: 0 },
  h3: { fontSize: 15, fontWeight: 500, color: T.text, margin: 0 },
  body14: { fontSize: 14, color: T.text2, lineHeight: 1.6, margin: 0 },
};

// ─── Mini chart component ────────────────────────────────────────────────────
function LineChart({ data, color = T.orange, height = 80 }) {
  if (!data || data.length < 2) return null;
  const vals = data.map(d => d.value);
  const min = Math.min(...vals) - 1, max = Math.max(...vals) + 1;
  const W = 300, H = height;
  const x = (i) => (i / (vals.length - 1)) * W;
  const y = (v) => H - ((v - min) / (max - min)) * H;
  const pts = vals.map((v, i) => `${x(i)},${y(v)}`).join(" ");
  const area = `M${x(0)},${y(vals[0])} ` + vals.map((v, i) => `L${x(i)},${y(v)}`).join(" ") + ` L${x(vals.length-1)},${H} L0,${H} Z`;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", height, display: "block" }}>
      <defs>
        <linearGradient id="lg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.18" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={area} fill="url(#lg)" />
      <polyline points={pts} fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      {vals.map((v, i) => (
        <circle key={i} cx={x(i)} cy={y(v)} r={i === vals.length-1 ? 4 : 3} fill={color} />
      ))}
      {data.map((d, i) => (
        <text key={i} x={x(i)} y={H - 2} textAnchor="middle" fontSize="9" fill={T.muted} style={{ fontFamily: "var(--font-sans)" }}>{d.label}</text>
      ))}
    </svg>
  );
}

function BarChart({ data, color = T.orange, height = 80 }) {
  if (!data || data.length === 0) return null;
  const max = Math.max(...data.map(d => d.value), 1);
  const W = 300, H = height, gap = 6, barW = (W - gap * (data.length - 1)) / data.length;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", height, display: "block" }}>
      {data.map((d, i) => {
        const bh = ((d.value / max) * (H - 18)) || 2;
        const bx = i * (barW + gap);
        return (
          <g key={i}>
            <rect x={bx} y={H - 18 - bh} width={barW} height={bh} rx="3" fill={d.highlight ? color : `${color}55`} />
            <text x={bx + barW / 2} y={H - 4} textAnchor="middle" fontSize="9" fill={T.muted} style={{ fontFamily: "var(--font-sans)" }}>{d.label}</text>
            {d.value > 0 && <text x={bx + barW / 2} y={H - 22 - bh + 2} textAnchor="middle" fontSize="9" fill={color} style={{ fontFamily: "var(--font-sans)" }}>{d.value}</text>}
          </g>
        );
      })}
    </svg>
  );
}

// ─── Shared components ───────────────────────────────────────────────────────
function TopBar({ title, onBack, right }) {
  return (
    <div style={css.topbar}>
      {onBack ? <button onClick={onBack} style={{ background: "none", border: "none", color: T.orange, fontSize: 14, cursor: "pointer", display: "flex", alignItems: "center", gap: 4, fontFamily: "var(--font-sans)" }}>← Back</button> : <div style={{ width: 60 }} />}
      <div style={css.logo}>{title || "OpenStage"}</div>
      <div style={{ width: 60, display: "flex", justifyContent: "flex-end" }}>{right || null}</div>
    </div>
  );
}

function ProgressBar({ value, max = 100, color = T.orange }) {
  return (
    <div style={{ background: T.bg2, borderRadius: 4, height: 6, overflow: "hidden" }}>
      <div style={{ width: `${Math.min(100, (value / max) * 100)}%`, height: "100%", background: color, borderRadius: 4, transition: "width 0.4s ease" }} />
    </div>
  );
}

function StatRow({ stats }) {
  return (
    <div style={{ display: "grid", gridTemplateColumns: `repeat(${stats.length}, 1fr)`, gap: 8, marginBottom: 14 }}>
      {stats.map((s, i) => (
        <div key={i} style={css.statCard}>
          <div style={{ fontSize: 20, fontWeight: 500, color: T.text }}>{s.value}</div>
          <div style={{ fontSize: 11, color: T.muted, marginTop: 2 }}>{s.label}</div>
        </div>
      ))}
    </div>
  );
}

// ─── Screens ─────────────────────────────────────────────────────────────────

function LandingScreen({ onNav }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", minHeight: "100vh" }}>
      <div style={{ ...css.body, paddingBottom: 40 }}>
        <div style={{ textAlign: "center", padding: "36px 0 20px" }}>
          <div style={{ fontSize: 32, fontWeight: 500, color: T.orange, letterSpacing: -1 }}>OpenStage</div>
          <div style={{ fontSize: 12, color: T.muted, letterSpacing: 2, textTransform: "uppercase", marginTop: 4 }}>Gym</div>
        </div>
        <div style={{ background: T.orange, borderRadius: 20, padding: "28px 22px", textAlign: "center", marginBottom: 22 }}>
          <div style={{ fontSize: 24, fontWeight: 500, color: "#fff", lineHeight: 1.3, marginBottom: 10 }}>Small steps.<br />Consistent habits.<br />Real progress.</div>
          <div style={{ fontSize: 14, color: "rgba(255,255,255,0.8)" }}>Your workouts should count somewhere.</div>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 22 }}>
          {[["✓", "Check in fast", "Log workouts in 60 sec"], ["👥", "Get verified", "Your crew confirms check-ins"], ["🏆", "See your rank", "Compared to similar users"], ["💡", "Learn what works", "Strategies from people like you"]].map(([icon, title, body]) => (
            <div key={title} style={{ ...css.card, textAlign: "center", padding: "14px 10px", marginBottom: 0 }}>
              <div style={{ fontSize: 22, marginBottom: 6 }}>{icon}</div>
              <div style={{ ...css.h3, fontSize: 13 }}>{title}</div>
              <div style={{ fontSize: 12, color: T.text2, marginTop: 3 }}>{body}</div>
            </div>
          ))}
        </div>
        <button style={css.btnP} onClick={() => onNav("signup")}>Start your free trial</button>
        <button style={{ background: "none", border: "none", color: T.orange, fontSize: 14, cursor: "pointer", width: "100%", textAlign: "center", marginTop: 12, fontFamily: "var(--font-sans)" }} onClick={() => onNav("today")}>Already have an account? Sign in</button>
      </div>
    </div>
  );
}

function SignupScreen({ onNav }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", minHeight: "100vh" }}>
      <TopBar title="OpenStage" onBack={() => onNav("landing")} />
      <div style={css.body}>
        <div style={{ ...css.h2, marginBottom: 4 }}>Create your account</div>
        <div style={{ ...css.body14, marginBottom: 22 }}>Start your free 7-day trial</div>
        {[["Full name", "text", "Jordan Smith"], ["Email", "email", "you@email.com"], ["Password", "password", "••••••••"]].map(([label, type, ph]) => (
          <div key={label} style={{ marginBottom: 14 }}>
            <div style={css.label}>{label}</div>
            <input type={type} placeholder={ph} style={{ width: "100%", padding: "11px 13px", borderRadius: T.rsm, border: `0.5px solid ${T.border}`, background: T.bg, fontSize: 15, color: T.text, fontFamily: "var(--font-sans)", boxSizing: "border-box" }} />
          </div>
        ))}
        <button style={{ ...css.btnP, marginTop: 8, marginBottom: 12 }} onClick={() => onNav("onboarding")}>Continue</button>
        <div style={{ fontSize: 12, textAlign: "center", color: T.muted }}>By continuing you agree to our Terms & Privacy Policy</div>
      </div>
    </div>
  );
}

function OnboardingScreen({ onNav, data, setData }) {
  const [step, setStep] = useState(0);
  const [choices, setChoices] = useState({ goals: [], freq: "", basics: { height: "", weight: "", goalWeight: "", eating: "No preference" }, loc: "", exp: "", priv: "Crew visible", acct: "Crew" });
  const total = 5;

  const toggle = (field, val) => setChoices(c => ({ ...c, [field]: Array.isArray(c[field]) ? c[field].includes(val) ? c[field].filter(x => x !== val) : [...c[field], val] : val }));

  const finish = () => {
    setData(d => ({ ...d, user: { ...d.user, goal: choices.goals[0] || d.user.goal, frequency: { "2 days": 2, "3 days": 3, "4 days": 4, "5+ days": 5 }[choices.freq] || 4, experience: choices.exp || d.user.experience, location: choices.loc || d.user.location, eating: choices.basics.eating, height: choices.basics.height || d.user.height, weight: parseInt(choices.basics.weight) || d.user.weight, goalWeight: parseInt(choices.basics.goalWeight) || d.user.goalWeight } }));
    onNav("today");
  };

  const steps = [
    { title: "What are your goals?", sub: "Pick all that apply", content: (
      <div>
        {["Lose weight", "Build muscle", "Improve strength", "Build consistency", "General fitness reset"].map(g => (
          <button key={g} style={css.choiceBtn(choices.goals.includes(g))} onClick={() => toggle("goals", g)}>{g}</button>
        ))}
      </div>
    )},
    { title: "How often will you train?", sub: "Sets your weekly target", content: (
      <div>
        {["2 days", "3 days", "4 days", "5+ days"].map(f => (
          <button key={f} style={css.choiceBtn(choices.freq === f)} onClick={() => toggle("freq", f)}>{f} a week</button>
        ))}
      </div>
    )},
    { title: "A few basics", sub: "Optional — shapes suggestions only", content: (
      <div>
        {[["Height", "height", 'e.g. 5\'9" or 175cm'], ["Current weight", "weight", "e.g. 185 lbs"], ["Goal weight", "goalWeight", "Optional"]].map(([label, key, ph]) => (
          <div key={key} style={{ marginBottom: 12 }}>
            <div style={css.label}>{label}</div>
            <input placeholder={ph} value={choices.basics[key]} onChange={e => setChoices(c => ({ ...c, basics: { ...c.basics, [key]: e.target.value } }))} style={{ width: "100%", padding: "11px 13px", borderRadius: T.rsm, border: `0.5px solid ${T.border}`, background: T.bg, fontSize: 14, color: T.text, fontFamily: "var(--font-sans)", boxSizing: "border-box" }} />
          </div>
        ))}
        <div style={css.label}>Eating style</div>
        <select value={choices.basics.eating} onChange={e => setChoices(c => ({ ...c, basics: { ...c.basics, eating: e.target.value } }))} style={{ width: "100%", padding: "11px 13px", borderRadius: T.rsm, border: `0.5px solid ${T.border}`, background: T.bg, fontSize: 14, color: T.text, fontFamily: "var(--font-sans)" }}>
          {["No preference", "High protein", "Low carb / keto", "Plant-based", "Intermittent fasting", "Balanced / flexible"].map(o => <option key={o}>{o}</option>)}
        </select>
      </div>
    )},
    { title: "Where do you train?", sub: "Shapes presets", content: (
      <div>
        {["Commercial gym", "Home gym", "Outdoors", "Mix of all"].map(l => (
          <button key={l} style={css.choiceBtn(choices.loc === l)} onClick={() => toggle("loc", l)}>{l}</button>
        ))}
        <div style={css.divider} />
        <div style={{ ...css.h3, marginBottom: 10 }}>Experience level</div>
        {["Beginner — less than 1 year", "Intermediate — 1–3 years", "Advanced — 3+ years"].map(e => (
          <button key={e} style={css.choiceBtn(choices.exp === e)} onClick={() => toggle("exp", e)}>{e}</button>
        ))}
      </div>
    )},
    { title: "Privacy & accountability", sub: "You control what's shared", content: (
      <div>
        <div style={css.label}>Default check-in visibility</div>
        {["Private — only me", "Crew visible — my crew only", "Public — everyone"].map(p => (
          <button key={p} style={css.choiceBtn(choices.priv === p)} onClick={() => toggle("priv", p)}>{p}</button>
        ))}
        <div style={css.divider} />
        <div style={css.label}>Accountability mode</div>
        {["Self — I'll track myself", "Crew — small group verification"].map(a => (
          <button key={a} style={css.choiceBtn(choices.acct === a)} onClick={() => toggle("acct", a)}>{a}</button>
        ))}
      </div>
    )},
  ];

  return (
    <div style={{ display: "flex", flexDirection: "column", minHeight: "100vh" }}>
      <TopBar title="OpenStage" onBack={() => step > 0 ? setStep(s => s - 1) : onNav("signup")} right={<span style={{ fontSize: 12, color: T.muted }}>{step + 1} of {total}</span>} />
      <div style={css.body}>
        <div style={{ marginBottom: 8 }}>
          <ProgressBar value={step + 1} max={total} />
        </div>
        <div style={{ ...css.h2, marginTop: 16, marginBottom: 4 }}>{steps[step].title}</div>
        <div style={{ ...css.body14, marginBottom: 18 }}>{steps[step].sub}</div>
        {steps[step].content}
        <div style={{ marginTop: 20 }}>
          <button style={css.btnP} onClick={() => step < total - 1 ? setStep(s => s + 1) : finish()}>{step < total - 1 ? "Continue" : "Start training →"}</button>
        </div>
      </div>
    </div>
  );
}

function CheckInScreen({ onNav, data, setData }) {
  const [step, setStep] = useState(0);
  const [ci, setCi] = useState({ type: "Weight training", duration: "30–60 min", intensity: "Solid", note: "" });
  const total = 4;

  const submit = () => {
    const newCi = { id: Date.now(), date: today(), ...ci, verified: false };
    setData(d => {
      const updated = { ...d, checkIns: [newCi, ...d.checkIns], streak: getStreak([newCi, ...d.checkIns]) };
      return updated;
    });
    setStep(3);
  };

  const sel = (field, val) => setCi(c => ({ ...c, [field]: val }));
  const streak = getStreak(data.checkIns);
  const todayCheckedIn = data.checkIns.some(c => c.date === today());

  const steps = [
    <div key="s0">
      <div style={{ textAlign: "center", padding: "28px 0 22px" }}>
        <div style={{ fontSize: 44, marginBottom: 10 }}>💪</div>
        <div style={{ ...css.h2, marginBottom: 8 }}>Did you train today?</div>
        <div style={css.body14}>Be honest — streaks only count when they're real.</div>
      </div>
      {todayCheckedIn && <div style={{ ...css.card, background: T.greenL, border: `1px solid ${T.green}33`, textAlign: "center", color: T.green, fontSize: 14, marginBottom: 12 }}>✓ You already checked in today</div>}
      <button style={{ ...css.btnP, marginBottom: 10 }} onClick={() => setStep(1)}>Yes, I trained!</button>
      <button style={css.btnS} onClick={() => onNav("today")}>No, rest day</button>
    </div>,
    <div key="s1">
      <div style={{ ...css.h2, marginBottom: 4 }}>What did you do?</div>
      <div style={{ ...css.body14, marginBottom: 16 }}>Pick your activity type</div>
      {["Cardio / running", "Weight training", "Weight loss / lifestyle", "Sport"].map(t => (
        <button key={t} style={css.choiceBtn(ci.type === t || (ci.type === "Weight training" && t === "Weight training"))} onClick={() => sel("type", t)}>{t}</button>
      ))}
      <div style={css.divider} />
      <div style={{ ...css.h3, marginBottom: 10 }}>Duration</div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginBottom: 14 }}>
        {["Under 30 min", "30–60 min", "60–90 min", "90+ min"].map(d => (
          <button key={d} style={{ ...css.choiceBtn(ci.duration === d), justifyContent: "center", marginBottom: 0 }} onClick={() => sel("duration", d)}>{d}</button>
        ))}
      </div>
      <div style={{ ...css.h3, marginBottom: 10 }}>Intensity</div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8, marginBottom: 16 }}>
        {[["😌", "Easy"], ["💪", "Solid"], ["🔥", "Hard"]].map(([e, v]) => (
          <button key={v} style={{ ...css.choiceBtn(ci.intensity === v), justifyContent: "center", flexDirection: "column", gap: 2, marginBottom: 0 }} onClick={() => sel("intensity", v)}><span style={{ fontSize: 18 }}>{e}</span><span style={{ fontSize: 12 }}>{v}</span></button>
        ))}
      </div>
      <div style={{ ...css.h3, marginBottom: 8 }}>Notes (optional)</div>
      <input placeholder="e.g. Push day, bench PR…" value={ci.note} onChange={e => setCi(c => ({ ...c, note: e.target.value }))} style={{ width: "100%", padding: "11px 13px", borderRadius: T.rsm, border: `0.5px solid ${T.border}`, background: T.bg, fontSize: 14, color: T.text, fontFamily: "var(--font-sans)", boxSizing: "border-box", marginBottom: 16 }} />
      <button style={css.btnP} onClick={() => setStep(2)}>Continue</button>
    </div>,
    <div key="s2">
      <div style={{ ...css.h2, marginBottom: 4 }}>Add proof</div>
      <div style={{ ...css.body14, marginBottom: 16 }}>A selfie or gym photo anchors the habit and enables Crew Verified status.</div>
      <div style={{ border: `2px dashed ${T.border}`, borderRadius: T.r, padding: "36px 20px", textAlign: "center", marginBottom: 16, cursor: "pointer", background: T.bg2 }}>
        <div style={{ fontSize: 32, marginBottom: 8 }}>📷</div>
        <div style={{ ...css.h3, color: T.muted }}>Tap to take or upload photo</div>
        <div style={{ fontSize: 12, color: T.muted, marginTop: 4 }}>JPG, PNG up to 10MB</div>
      </div>
      <div style={css.label}>Visibility</div>
      {["Private", "Send to Check-In Crew", "Public"].map(v => (
        <button key={v} style={css.choiceBtn(false)} onClick={() => {}}>{v}</button>
      ))}
      <div style={{ marginTop: 16 }}>
        <button style={{ ...css.btnP, marginBottom: 10 }} onClick={submit}>Submit check-in</button>
        <button style={{ background: "none", border: "none", color: T.orange, fontSize: 14, cursor: "pointer", width: "100%", fontFamily: "var(--font-sans)" }} onClick={submit}>Skip photo (self-reported only)</button>
      </div>
    </div>,
    <div key="s3">
      <div style={{ textAlign: "center", padding: "24px 0 20px" }}>
        <div style={{ fontSize: 44, marginBottom: 10 }}>🎉</div>
        <div style={{ ...css.h2, marginBottom: 4 }}>Check-in complete!</div>
        <div style={css.body14}>Sent to your Check-In Crew for verification.</div>
      </div>
      <StatRow stats={[{ value: `🔥 ${streak + 1}`, label: "Day streak" }, { value: `${getWeekCount(data.checkIns)}/4`, label: "Week" }]} />
      <div style={{ ...css.card, textAlign: "center" }}>
        <div style={css.label}>Estimated rank impact</div>
        <div style={{ fontSize: 20, fontWeight: 500, color: T.orange, marginTop: 4 }}>#28 → #24</div>
        <div style={{ fontSize: 13, color: T.text2, marginTop: 4 }}>Crew Verified could push you to #19</div>
      </div>
      <div style={{ display: "flex", gap: 8, justifyContent: "center", marginBottom: 18 }}>
        {["M","T","W","T","F","S","S"].map((d, i) => {
          const done = i < 4, isToday = i === 3;
          return <div key={i} style={{ width: 34, height: 34, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontWeight: 500, background: done ? T.orange : T.bg2, color: done ? "#fff" : T.muted, border: isToday ? `2px solid ${T.orange}` : "none" }}>{d}</div>;
        })}
      </div>
      <button style={{ ...css.btnP, marginBottom: 10 }} onClick={() => onNav("today")}>Back to today</button>
      <button style={{ ...css.btnS }} onClick={() => onNav("progress")}>View my progress</button>
    </div>,
  ];

  return (
    <div style={{ display: "flex", flexDirection: "column", minHeight: "100vh" }}>
      <TopBar title="Check in" onBack={() => step > 0 ? setStep(s => s - 1) : onNav("today")} right={step < 3 ? <span style={{ fontSize: 12, color: T.muted }}>{step + 1} of {total}</span> : null} />
      <div style={css.body}>
        {steps[step]}
      </div>
    </div>
  );
}

function ProgressScreen({ onNav, data, setData }) {
  const [weightInput, setWeightInput] = useState("");
  const [activeTab, setActiveTab] = useState("overview");

  const streak = getStreak(data.checkIns);
  const weekCount = getWeekCount(data.checkIns);
  const totalVerified = data.checkIns.filter(c => c.verified).length;

  // Build last 8 weeks chart data
  const last8 = [];
  for (let w = 7; w >= 0; w--) {
    const d = new Date(); d.setDate(d.getDate() - w * 7);
    const wk = isoWeek(d.toISOString().split("T")[0]);
    const count = data.checkIns.filter(c => isoWeek(c.date) === wk).length;
    last8.push({ label: `W${8 - w}`, value: count, highlight: w === 0 });
  }

  // Weight history
  const wChart = data.weeklyWeights.map(w => ({ label: w.week, value: w.weight }));

  // Activity breakdown
  const types = {};
  data.checkIns.forEach(c => { types[c.type] = (types[c.type] || 0) + 1; });

  const addWeight = () => {
    const w = parseFloat(weightInput);
    if (!w) return;
    const weekLabel = new Date().toLocaleDateString("en-US", { month: "short", day: "numeric" });
    setData(d => {
      const updated = { ...d, weeklyWeights: [...d.weeklyWeights, { week: weekLabel, weight: w }] };
      return updated;
    });
    setWeightInput("");
  };

  const tabs = ["overview", "weight", "consistency"];

  return (
    <div style={{ display: "flex", flexDirection: "column", minHeight: "100vh" }}>
      <TopBar title="Progress" onBack={() => onNav("today")} />
      <div style={css.body}>
        <div style={{ display: "flex", gap: 6, marginBottom: 18 }}>
          {tabs.map(t => (
            <button key={t} onClick={() => setActiveTab(t)} style={{ flex: 1, padding: "8px 4px", borderRadius: 20, border: activeTab === t ? `1.5px solid ${T.orange}` : `0.5px solid ${T.border}`, background: activeTab === t ? T.orangeL : T.bg, color: activeTab === t ? "#993C1D" : T.mid, fontSize: 13, fontWeight: activeTab === t ? 500 : 400, cursor: "pointer", fontFamily: "var(--font-sans)", textTransform: "capitalize" }}>{t}</button>
          ))}
        </div>

        {activeTab === "overview" && (
          <div>
            <StatRow stats={[{ value: data.checkIns.length, label: "Total check-ins" }, { value: totalVerified, label: "Verified" }, { value: `🔥 ${streak}`, label: "Streak" }, { value: `#${data.rank}`, label: "Rank" }]} />
            <div style={{ ...css.card, marginBottom: 12 }}>
              <div style={{ ...css.h3, marginBottom: 12 }}>Weekly check-ins (last 8 weeks)</div>
              <BarChart data={last8} height={90} />
            </div>
            <div style={{ ...css.card, marginBottom: 12 }}>
              <div style={{ ...css.h3, marginBottom: 4 }}>This week</div>
              <div style={{ fontSize: 13, color: T.text2, marginBottom: 10 }}>{weekCount} of {data.user.frequency} sessions</div>
              <ProgressBar value={weekCount} max={data.user.frequency} />
            </div>
            <div style={{ ...css.card }}>
              <div style={{ ...css.h3, marginBottom: 12 }}>Activity breakdown</div>
              {Object.entries(types).sort((a, b) => b[1] - a[1]).map(([type, count]) => (
                <div key={type} style={{ marginBottom: 10 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                    <span style={{ fontSize: 13, color: T.text2 }}>{type}</span>
                    <span style={{ fontSize: 13, fontWeight: 500, color: T.text }}>{count}</span>
                  </div>
                  <ProgressBar value={count} max={data.checkIns.length} />
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === "weight" && (
          <div>
            <div style={css.card}>
              <div style={{ ...css.h3, marginBottom: 2 }}>Weight tracking</div>
              <div style={{ fontSize: 13, color: T.text2, marginBottom: 14 }}>Goal: {data.user.goalWeight} lbs</div>
              {wChart.length >= 2 ? <LineChart data={wChart} height={100} /> : <div style={{ fontSize: 13, color: T.muted, textAlign: "center", padding: "20px 0" }}>Add at least 2 weigh-ins to see the trend</div>}
              <div style={css.divider} />
              <div style={{ ...css.label, marginBottom: 8 }}>Log today's weight</div>
              <div style={{ display: "flex", gap: 8 }}>
                <input type="number" placeholder="e.g. 183" value={weightInput} onChange={e => setWeightInput(e.target.value)} style={{ flex: 1, padding: "10px 13px", borderRadius: T.rsm, border: `0.5px solid ${T.border}`, background: T.bg, fontSize: 14, color: T.text, fontFamily: "var(--font-sans)" }} />
                <button onClick={addWeight} style={{ padding: "10px 18px", background: T.orange, color: "#fff", border: "none", borderRadius: T.rsm, fontSize: 14, fontWeight: 500, cursor: "pointer", fontFamily: "var(--font-sans)" }}>Log</button>
              </div>
            </div>
            <div style={css.card}>
              <div style={{ ...css.h3, marginBottom: 12 }}>History</div>
              {[...data.weeklyWeights].reverse().map((w, i) => (
                <div key={i} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "8px 0", borderBottom: i < data.weeklyWeights.length - 1 ? `0.5px solid ${T.border}` : "none" }}>
                  <span style={{ fontSize: 14, color: T.text2 }}>{w.week}</span>
                  <span style={{ fontSize: 14, fontWeight: 500, color: T.text }}>{w.weight} lbs</span>
                </div>
              ))}
            </div>
            {data.weeklyWeights.length >= 2 && (
              <div style={css.card}>
                <div style={{ ...css.h3, marginBottom: 4 }}>Toward goal</div>
                <div style={{ fontSize: 13, color: T.text2, marginBottom: 10 }}>{data.user.weight} lbs now · {data.user.goalWeight} lbs goal</div>
                <ProgressBar value={Math.max(0, data.weeklyWeights[0].weight - data.user.weight)} max={Math.abs(data.weeklyWeights[0].weight - data.user.goalWeight)} />
                <div style={{ fontSize: 12, color: T.muted, marginTop: 6 }}>{Math.abs(data.weeklyWeights[data.weeklyWeights.length - 1].weight - data.user.goalWeight)} lbs to go</div>
              </div>
            )}
          </div>
        )}

        {activeTab === "consistency" && (
          <div>
            <div style={{ ...css.card, marginBottom: 12 }}>
              <div style={{ ...css.h3, marginBottom: 12 }}>Last 30 days</div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 5 }}>
                {Array.from({ length: 30 }, (_, i) => {
                  const d = new Date(); d.setDate(d.getDate() - (29 - i));
                  const ds = d.toISOString().split("T")[0];
                  const ci = data.checkIns.find(c => c.date === ds);
                  return (
                    <div key={i} title={ds} style={{ width: 28, height: 28, borderRadius: 5, background: ci ? (ci.verified ? T.orange : T.orangeM) : T.bg2, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 10, color: ci ? "#fff" : T.muted }}>
                      {d.getDate()}
                    </div>
                  );
                })}
              </div>
              <div style={{ display: "flex", gap: 12, marginTop: 12 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 5 }}><div style={{ width: 12, height: 12, borderRadius: 2, background: T.orange }} /><span style={{ fontSize: 11, color: T.muted }}>Verified</span></div>
                <div style={{ display: "flex", alignItems: "center", gap: 5 }}><div style={{ width: 12, height: 12, borderRadius: 2, background: T.orangeM }} /><span style={{ fontSize: 11, color: T.muted }}>Self-reported</span></div>
                <div style={{ display: "flex", alignItems: "center", gap: 5 }}><div style={{ width: 12, height: 12, borderRadius: 2, background: T.bg2 }} /><span style={{ fontSize: 11, color: T.muted }}>Rest/missed</span></div>
              </div>
            </div>
            <StatRow stats={[{ value: streak, label: "Current streak" }, { value: `${Math.round((totalVerified / Math.max(data.checkIns.length, 1)) * 100)}%`, label: "Verified rate" }]} />
            <div style={css.card}>
              <div style={{ ...css.h3, marginBottom: 12 }}>Check-in log</div>
              {data.checkIns.slice(0, 10).map((c, i) => (
                <div key={c.id} style={{ display: "flex", alignItems: "center", gap: 12, padding: "9px 0", borderBottom: i < Math.min(data.checkIns.length - 1, 9) ? `0.5px solid ${T.border}` : "none" }}>
                  <div style={{ width: 8, height: 8, borderRadius: "50%", background: c.verified ? T.orange : T.orangeM, flexShrink: 0 }} />
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 13, fontWeight: 500, color: T.text }}>{c.note || c.type}</div>
                    <div style={{ fontSize: 11, color: T.muted }}>{fmt(c.date)} · {c.duration} · {c.intensity}</div>
                  </div>
                  <span style={css.pill(c.verified ? "green" : "orange")}>{c.verified ? "✓ Verified" : "Pending"}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function TodayScreen({ onNav, data, setData }) {
  const streak = getStreak(data.checkIns);
  const weekCount = getWeekCount(data.checkIns);
  return (
    <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
      <div style={css.topbar}>
        <div>
          <div style={css.logo}>OpenStage</div>
          <div style={{ fontSize: 11, color: T.muted }}>
            {new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}
          </div>
        </div>
        <button onClick={() => onNav("passport")} style={{ background: "none", border: "none", cursor: "pointer" }}>
          <div style={{ ...css.avatar(38), background: T.orange, color: "#fff" }}>{data.user.initials}</div>
        </button>
      </div>
      <div style={css.body}>
        <div style={{ marginBottom: 18 }}>
          <div style={{ ...css.h2, marginBottom: 4 }}>Good morning, {data.user.name.split(" ")[0]} 👋</div>
          <div style={css.body14}>{weekCount} of {data.user.frequency} sessions this week. {weekCount >= data.user.frequency ? "Week complete! 🎉" : "Keep the streak going."}</div>
        </div>
        <StatRow stats={[{ value: `🔥 ${streak}`, label: "Day streak" }, { value: `#${data.rank}`, label: "Rank" }]} />
        <div style={{ marginBottom: 16 }}>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
            <div style={css.label}>This week</div>
            <div style={css.label}>{weekCount} / {data.user.frequency} days</div>
          </div>
          <ProgressBar value={weekCount} max={data.user.frequency} />
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 16 }}>
          <div style={{ ...css.card, background: T.orange, border: "none", cursor: "pointer", marginBottom: 0 }} onClick={() => onNav("checkin")}>
            <div style={{ fontSize: 22, marginBottom: 6 }}>✓</div>
            <div style={{ fontSize: 14, fontWeight: 500, color: "#fff" }}>Check in now</div>
            <div style={{ fontSize: 12, color: "rgba(255,255,255,0.75)", marginTop: 2 }}>Log today's workout</div>
          </div>
          <div style={{ ...css.card, cursor: "pointer", marginBottom: 0 }} onClick={() => onNav("progress")}>
            <div style={{ fontSize: 22, marginBottom: 6 }}>📈</div>
            <div style={{ ...css.h3, fontSize: 14 }}>My progress</div>
            <div style={{ fontSize: 12, color: T.text2, marginTop: 2 }}>Charts & tracking</div>
          </div>
          <div style={{ ...css.card, cursor: "pointer", marginBottom: 0 }} onClick={() => onNav("community")}>
            <div style={{ fontSize: 22, marginBottom: 6 }}>🏆</div>
            <div style={{ ...css.h3, fontSize: 14 }}>Leaderboard</div>
            <div style={{ fontSize: 12, color: T.text2, marginTop: 2 }}>#{data.rank} in your cohort</div>
          </div>
          <div style={{ ...css.card, cursor: "pointer", marginBottom: 0 }} onClick={() => onNav("assistant")}>
            <div style={{ fontSize: 22, marginBottom: 6 }}>✨</div>
            <div style={{ ...css.h3, fontSize: 14 }}>Coach</div>
            <div style={{ fontSize: 12, color: T.text2, marginTop: 2 }}>Strategies & tips</div>
          </div>
        </div>
        <div style={css.divider} />
        <div style={{ ...css.label, marginBottom: 10 }}>Recent check-ins</div>
        {data.checkIns.slice(0, 3).map((c, i) => (
          <div key={c.id} style={{ ...css.card, display: "flex", alignItems: "center", gap: 12, marginBottom: 8 }}>
            <div style={{ fontSize: 20 }}>{c.type === "Cardio / running" || c.type === "Cardio" ? "🏃" : c.type === "Weight training" ? "🏋️" : "⚡"}</div>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 14, fontWeight: 500, color: T.text }}>{c.note || c.type}</div>
              <div style={{ fontSize: 12, color: T.muted }}>{fmt(c.date)} · {c.duration}</div>
            </div>
            <span style={css.pill(c.verified ? "green" : "orange")}>{c.verified ? "✓" : "⏳"}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function CommunityScreen({ onNav, data, setData }) {
  const handleVerify = (id) => setData(d => ({ ...d, crewPending: d.crewPending.filter(c => c.id !== id) }));
  return (
    <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
      <TopBar title="Community" />
      <div style={css.body}>
        {data.crewPending.length > 0 && (
          <div>
            <div style={{ ...css.label, marginBottom: 10 }}>Verify check-ins · <span style={{ color: T.orange }}>{data.crewPending.length} pending</span></div>
            {data.crewPending.map(p => (
              <div key={p.id} style={{ ...css.card, display: "flex", gap: 12, alignItems: "flex-start" }}>
                <div style={css.avatar(38)}>{p.initials}</div>
                <div style={{ flex: 1 }}>
                  <div style={{ ...css.h3, fontSize: 14 }}>{p.name}</div>
                  <div style={{ fontSize: 12, color: T.text2, marginBottom: 10 }}>{p.type} · {p.duration} · {p.intensity}</div>
                  <div style={{ display: "flex", gap: 8 }}>
                    <button onClick={() => handleVerify(p.id)} style={{ flex: 1, padding: "8px", background: T.greenL, color: T.green, border: "none", borderRadius: T.rsm, fontSize: 13, fontWeight: 500, cursor: "pointer", fontFamily: "var(--font-sans)" }}>✓ Verify</button>
                    <button onClick={() => handleVerify(p.id)} style={{ flex: 1, padding: "8px", background: T.bg2, color: T.mid, border: "none", borderRadius: T.rsm, fontSize: 13, fontWeight: 500, cursor: "pointer", fontFamily: "var(--font-sans)" }}>✕ Flag</button>
                  </div>
                </div>
              </div>
            ))}
            <div style={css.divider} />
          </div>
        )}
        <div style={{ ...css.label, marginBottom: 10 }}>Leaderboard · Your cohort</div>
        {[
          { rank: 1, name: "Alicia L.", initials: "AL", cis: 7, verified: 7 },
          { rank: 2, name: "Tom N.", initials: "TN", cis: 6, verified: 6 },
          { rank: 3, name: "Priya W.", initials: "PW", cis: 5, verified: 5 },
          { rank: data.rank, name: `You · ${data.user.name.split(" ")[0]}`, initials: data.user.initials, cis: getWeekCount(data.checkIns), verified: data.checkIns.filter(c => c.verified && isoWeek(c.date) === isoWeek(today())).length, isYou: true },
          { rank: data.rank + 1, name: "Ben F.", initials: "BF", cis: 3, verified: 3 },
        ].map((r, i) => (
          <div key={i} style={{ display: "flex", alignItems: "center", gap: 12, padding: "10px", borderRadius: T.rsm, background: r.isYou ? T.orangeL : "transparent", marginBottom: 2 }}>
            <div style={{ width: 24, textAlign: "center", fontSize: 13, fontWeight: 500, color: r.isYou ? T.orange : T.muted }}>#{r.rank}</div>
            <div style={{ ...css.avatar(32), background: r.isYou ? T.orange : T.orangeL, color: r.isYou ? "#fff" : "#993C1D" }}>{r.initials}</div>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 14, fontWeight: 500, color: r.isYou ? T.orange : T.text }}>{r.name}</div>
              <div style={{ fontSize: 12, color: T.text2 }}>{r.cis} check-ins · {r.verified} verified</div>
            </div>
            {r.rank <= 3 && <span style={{ fontSize: 18 }}>{["🏆", "🥈", "🥉"][r.rank - 1]}</span>}
            {r.isYou && <span style={css.pill("orange")}>↑ +4</span>}
          </div>
        ))}
      </div>
    </div>
  );
}

function EventsScreen({ onNav }) {
  const events = [
    { emoji: "👟", title: "Step Into It Challenge", sub: "Cardio · walking · movement", joined: true, progress: 82, rank: "#12", label: "8,200 / 10,000 steps" },
    { emoji: "🏋️", title: "Form & Foundation League", sub: "Weight training · lifts · strength", joined: true, progress: 75, rank: "#4", label: "3 / 4 sessions" },
    { emoji: "🥗", title: "Habit Loop Showdown", sub: "Lifestyle · habits · wellness", joined: false, desc: "Track daily habits: water, veg, sleep. 134 participants." },
    { emoji: "⚽", title: "Playbook Performance Tracker", sub: "Sports · drills · benchmarks", joined: false, desc: "Log sport sessions and game results. 89 participants." },
  ];
  return (
    <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
      <TopBar title="Events" right={<span style={{ fontSize: 12, color: T.muted }}>Week of Jun 23</span>} />
      <div style={css.body}>
        <div style={{ ...css.body14, marginBottom: 16 }}>Weekly events — run Monday through Sunday.</div>
        {events.map((e, i) => (
          <div key={i} style={{ ...css.card }}>
            <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: e.joined ? 12 : 0 }}>
              <div style={{ width: 44, height: 44, borderRadius: 10, background: T.bg2, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 22 }}>{e.emoji}</div>
              <div style={{ flex: 1 }}>
                <div style={{ ...css.h3, fontSize: 14 }}>{e.title}</div>
                <div style={{ fontSize: 12, color: T.text2 }}>{e.sub}</div>
              </div>
              {e.joined ? <span style={css.pill("green")}>Joined</span> : <button style={{ background: T.orange, color: "#fff", border: "none", borderRadius: 20, padding: "4px 12px", fontSize: 12, cursor: "pointer", fontFamily: "var(--font-sans)" }}>Join</button>}
            </div>
            {e.joined && (
              <div>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                  <span style={{ fontSize: 12, color: T.text2 }}>{e.label}</span>
                  <span style={{ fontSize: 12, fontWeight: 500, color: T.text }}>Rank {e.rank}</span>
                </div>
                <ProgressBar value={e.progress} />
              </div>
            )}
            {e.desc && <div style={{ fontSize: 13, color: T.muted, marginTop: 8 }}>{e.desc}</div>}
          </div>
        ))}
      </div>
    </div>
  );
}

function AssistantScreen({ onNav }) {
  const [msgs, setMsgs] = useState([
    { from: "ai", text: "Based on your check-in history, you train best Tuesday through Friday. Today is a great day for upper body. Users with your profile average 8% strength gains in 6 weeks of 4x/week training." },
    { from: "user", text: "What's working for people like me?" },
    { from: "ai", text: "For intermediate lifters training 4x/week with muscle-building goals, the top pattern is a push-pull-legs split with one full-body day. Users on this plan show the strongest consistency scores in your cohort." },
  ]);
  const [input, setInput] = useState("");
  const bottomRef = useRef(null);
  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: "smooth" }); }, [msgs]);

  const send = () => {
    if (!input.trim()) return;
    setMsgs(m => [...m, { from: "user", text: input }, { from: "ai", text: "That's a great question! Based on your recent check-ins, I'd recommend focusing on progressive overload this week — even a 5% increase in load across your main lifts will compound over time." }]);
    setInput("");
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
      <TopBar title="Coach" right={<span style={css.pill("green")}>✨ Context-aware</span>} />
      <div style={{ flex: 1, overflowY: "auto", padding: "16px 16px 100px" }}>
        {msgs.map((m, i) => (
          <div key={i} style={{ display: "flex", justifyContent: m.from === "user" ? "flex-end" : "flex-start", marginBottom: 10 }}>
            {m.from === "ai" && <div style={{ width: 32, height: 32, borderRadius: "50%", background: T.orange, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 14, color: "#fff", flexShrink: 0, marginRight: 8, alignSelf: "flex-end" }}>✨</div>}
            <div style={{ maxWidth: "82%", padding: "10px 14px", borderRadius: m.from === "user" ? "14px 14px 4px 14px" : "14px 14px 14px 4px", background: m.from === "user" ? T.orange : T.bg2, color: m.from === "user" ? "#fff" : T.text, fontSize: 14, lineHeight: 1.5 }}>{m.text}</div>
          </div>
        ))}
        <div ref={bottomRef} />
      </div>
      <div style={{ position: "sticky", bottom: 60, padding: "10px 14px", background: T.bg, borderTop: `0.5px solid ${T.border}` }}>
        <div style={{ display: "flex", gap: 8 }}>
          <input value={input} onChange={e => setInput(e.target.value)} onKeyDown={e => e.key === "Enter" && send()} placeholder="Ask your coach…" style={{ flex: 1, padding: "10px 14px", borderRadius: 20, border: `0.5px solid ${T.border}`, background: T.bg2, fontSize: 14, color: T.text, fontFamily: "var(--font-sans)" }} />
          <button onClick={send} style={{ width: 40, height: 40, borderRadius: "50%", background: T.orange, color: "#fff", border: "none", cursor: "pointer", fontSize: 18 }}>↑</button>
        </div>
      </div>
    </div>
  );
}

function PassportScreen({ onNav, data }) {
  const streak = getStreak(data.checkIns);
  const verified = data.checkIns.filter(c => c.verified).length;
  return (
    <div style={{ display: "flex", flexDirection: "column", minHeight: "100vh" }}>
      <TopBar title="Passport" onBack={() => onNav("today")} right={<button style={{ background: "none", border: "none", color: T.orange, fontSize: 13, cursor: "pointer" }}>Edit</button>} />
      <div style={css.body}>
        <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 20 }}>
          <div style={{ width: 64, height: 64, borderRadius: "50%", background: T.orange, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 22, fontWeight: 500, color: "#fff" }}>{data.user.initials}</div>
          <div>
            <div style={css.h2}>{data.user.name}</div>
            <div style={{ fontSize: 13, color: T.text2, marginTop: 2 }}>{data.user.experience} · {data.user.location}</div>
            <div style={{ marginTop: 6 }}><span style={css.pill("green")}>✓ Crew Verified</span></div>
          </div>
        </div>
        <StatRow stats={[{ value: data.checkIns.length, label: "Check-ins" }, { value: `🔥 ${streak}`, label: "Streak" }, { value: verified, label: "Verified" }, { value: `#${data.rank}`, label: "Rank" }]} />
        {[
          { label: "Goals", content: <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>{[data.user.goal, "Build consistency"].map(g => <span key={g} style={css.pill("orange")}>{g}</span>)}</div> },
          { label: "Training", rows: [["Frequency", `${data.user.frequency}x / week`], ["Experience", data.user.experience], ["Location", data.user.location], ["Eating style", data.user.eating]] },
          { label: "Private details", rows: [["Height", data.user.height], ["Current weight", `${data.user.weight} lbs`], ["Goal weight", `${data.user.goalWeight} lbs`]], priv: true },
        ].map((section, i) => (
          <div key={i} style={{ ...css.card }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
              <div style={css.label}>{section.label}</div>
              {section.priv && <span style={css.pill("gray")}>🔒 Only me</span>}
            </div>
            {section.content}
            {section.rows && section.rows.map(([k, v]) => (
              <div key={k} style={{ display: "flex", justifyContent: "space-between", padding: "7px 0", borderBottom: `0.5px solid ${T.border}` }}>
                <span style={{ fontSize: 14, color: T.text2 }}>{k}</span>
                <span style={{ fontSize: 14, fontWeight: 500, color: T.text }}>{v}</span>
              </div>
            ))}
          </div>
        ))}
        <button style={{ ...css.btnP, marginTop: 4 }} onClick={() => onNav("progress")}>View full progress →</button>
      </div>
    </div>
  );
}

// ─── Nav bar ─────────────────────────────────────────────────────────────────
const NAV_TABS = [
  { id: "today", icon: "🏠", label: "Today" },
  { id: "activities", icon: "📋", label: "Activity" },
  { id: "progress", icon: "📈", label: "Progress" },
  { id: "community", icon: "👥", label: "Community" },
  { id: "events", icon: "🏆", label: "Events" },
  { id: "assistant", icon: "✨", label: "Coach" },
];

function ActivitiesScreen({ onNav, data }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
      <div style={css.topbar}>
        <div style={css.logo}>Activity</div>
        <button onClick={() => onNav("checkin")} style={{ background: T.orange, color: "#fff", border: "none", borderRadius: 20, padding: "6px 14px", fontSize: 13, cursor: "pointer", fontFamily: "var(--font-sans)" }}>+ Log</button>
      </div>
      <div style={css.body}>
        <StatRow stats={[{ value: data.checkIns.length, label: "Total check-ins" }, { value: data.checkIns.filter(c => c.verified).length, label: "Crew verified" }]} />
        <div style={{ ...css.label, marginBottom: 10 }}>Recent</div>
        {data.checkIns.slice(0, 8).map((c, i) => (
          <div key={c.id} style={{ ...css.card, display: "flex", alignItems: "center", gap: 12 }}>
            <div style={{ fontSize: 22 }}>{c.type === "Cardio / running" || c.type === "Cardio" ? "🏃" : c.type === "Weight training" ? "🏋️" : "⚡"}</div>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 14, fontWeight: 500, color: T.text }}>{c.note || c.type}</div>
              <div style={{ fontSize: 12, color: T.muted }}>{fmt(c.date)} · {c.duration} · {c.intensity}</div>
            </div>
            <span style={css.pill(c.verified ? "green" : "orange")}>{c.verified ? "✓" : "⏳"}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Root ─────────────────────────────────────────────────────────────────────
export default function App() {
  const [screen, setScreen] = useState("landing");
  const [data, setDataRaw] = useState(() => load());

  const setData = (updater) => {
    setDataRaw(prev => {
      const next = typeof updater === "function" ? updater(prev) : updater;
      save(next);
      return next;
    });
  };

  const mainTabs = ["today", "activities", "progress", "community", "events", "assistant"];
  const showNav = mainTabs.includes(screen);

  const renderScreen = () => {
    const props = { onNav: setScreen, data, setData };
    switch (screen) {
      case "landing": return <LandingScreen {...props} />;
      case "signup": return <SignupScreen {...props} />;
      case "onboarding": return <OnboardingScreen {...props} />;
      case "today": return <TodayScreen {...props} />;
      case "checkin": return <CheckInScreen {...props} />;
      case "activities": return <ActivitiesScreen {...props} />;
      case "progress": return <ProgressScreen {...props} />;
      case "community": return <CommunityScreen {...props} />;
      case "events": return <EventsScreen {...props} />;
      case "assistant": return <AssistantScreen {...props} />;
      case "passport": return <PassportScreen {...props} />;
      default: return <TodayScreen {...props} />;
    }
  };

  return (
    <div style={css.app}>
      <div style={css.shell}>
        <div style={{ flex: 1, overflowY: "auto" }}>
          {renderScreen()}
        </div>
        {showNav && (
          <div style={css.bottomNav}>
            {NAV_TABS.map(tab => (
              <button key={tab.id} style={css.navItem(screen === tab.id)} onClick={() => setScreen(tab.id)}>
                <span style={{ fontSize: 20 }}>{tab.icon}</span>
                <span style={{ fontSize: 10 }}>{tab.label}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
