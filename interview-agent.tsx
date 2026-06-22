import { useState, useRef, useEffect, useCallback } from "react";

const ACCENT = "#00FFB2";
const ACCENT2 = "#00C8FF";
const WARN = "#FFB347";
const DANGER = "#FF6B6B";
const BG = "#080C12";
const SURFACE = "#0E1520";
const SURFACE2 = "#131D2E";
const BORDER = "#1E2E44";
const TEXT = "#E8F0FE";
const MUTED = "#5A7090";

function scoreColor(s) {
  if (s >= 80) return ACCENT;
  if (s >= 60) return ACCENT2;
  if (s >= 40) return WARN;
  return DANGER;
}

function Gauge({ score, size = 90 }) {
  const [displayed, setDisplayed] = useState(0);
  const r = (size - 14) / 2;
  const circ = 2 * Math.PI * r;
  const dash = (displayed / 100) * circ;
  const color = scoreColor(score);
  useEffect(() => {
    setDisplayed(0);
    let start = null;
    const step = (ts) => {
      if (!start) start = ts;
      const p = Math.min((ts - start) / 1200, 1);
      setDisplayed(Math.round((1 - Math.pow(1 - p, 3)) * score));
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }, [score]);
  return (
    <svg width={size} height={size} style={{ transform: "rotate(-90deg)", flexShrink: 0 }}>
      <circle cx={size/2} cy={size/2} r={r} fill="none" stroke={BORDER} strokeWidth={7} />
      <circle cx={size/2} cy={size/2} r={r} fill="none" stroke={color} strokeWidth={7}
        strokeDasharray={`${dash} ${circ}`} strokeLinecap="round"
        style={{ filter: `drop-shadow(0 0 5px ${color}88)` }} />
      <text x={size/2} y={size/2} textAnchor="middle" dominantBaseline="middle"
        fill={color} fontSize={size * 0.21} fontWeight="700" fontFamily="'DM Mono',monospace"
        style={{ transform: `rotate(90deg)`, transformOrigin: `${size/2}px ${size/2}px` }}>
        {displayed}%
      </text>
    </svg>
  );
}

function Bar({ score, label, note }) {
  const [w, setW] = useState(0);
  const color = scoreColor(score);
  useEffect(() => { const t = setTimeout(() => setW(score), 80); return () => clearTimeout(t); }, [score]);
  return (
    <div style={{ marginBottom: 9 }}>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 3, fontSize: 11 }}>
        <span style={{ color: TEXT }}>{label}</span>
        <span style={{ color, fontWeight: 700 }}>{score}%</span>
      </div>
      <div style={{ height: 4, background: BORDER, borderRadius: 2, overflow: "hidden" }}>
        <div style={{ height: "100%", width: `${w}%`, background: color, borderRadius: 2,
          transition: "width 0.9s cubic-bezier(0.16,1,0.3,1)", boxShadow: `0 0 6px ${color}66` }} />
      </div>
      {note && <div style={{ fontSize: 10, color: MUTED, marginTop: 2 }}>{note}</div>}
    </div>
  );
}

function MatchPanel({ resume, jobDesc }) {
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [open, setOpen] = useState(false);

  const analyze = async () => {
    if (!resume.trim() || !jobDesc.trim()) { setError("Add resume & job description first"); return; }
    setLoading(true); setError(""); setResult(null); setOpen(true);
    try {
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514",
          max_tokens: 1000,
          messages: [{
            role: "user",
            content: `You are an expert recruiter and ATS analyst. Analyze the match between this resume and job description.

RESUME:
${resume}

JOB DESCRIPTION:
${jobDesc}

Return ONLY valid JSON, no markdown, no explanation, exactly this shape:
{"overall":72,"verdict":"Strong Candidate","summary":"One sentence summary","categories":[{"name":"Skills Match","score":80,"note":"brief note"},{"name":"Experience Level","score":70,"note":"brief note"},{"name":"Education","score":65,"note":"brief note"},{"name":"Keywords / ATS","score":75,"note":"brief note"},{"name":"Culture Fit","score":60,"note":"brief note"}],"strengths":["strength 1","strength 2","strength 3"],"gaps":["gap 1","gap 2"],"tip":"One actionable tip"}
Scoring: 85-100 Excellent, 70-84 Strong, 50-69 Moderate, 30-49 Weak. Be honest and realistic.`
          }]
        })
      });
      const data = await res.json();
      const raw = data.content[0].text.replace(/```json|```/g, "").trim();
      setResult(JSON.parse(raw));
    } catch { setError("Analysis failed — try again"); }
    setLoading(false);
  };

  const color = result ? scoreColor(result.overall) : ACCENT;
  return (
    <div style={{ borderBottom: `1px solid ${BORDER}`, flexShrink: 0 }}>
      <div style={{ padding: "10px 16px" }}>
        <button onClick={analyze} disabled={loading} style={{
          width: "100%", padding: "9px 0", borderRadius: 8,
          background: loading ? SURFACE2 : `${ACCENT}18`, color: loading ? MUTED : ACCENT,
          fontFamily: "'DM Mono',monospace", fontWeight: 700, fontSize: 11,
          letterSpacing: "0.1em", cursor: loading ? "not-allowed" : "pointer",
          border: `1px solid ${loading ? BORDER : ACCENT+"44"}`, transition: "all 0.2s",
        }}>
          {loading ? "ANALYSING..." : "⚡ ANALYSE JOB FIT"}
        </button>
        {error && <div style={{ fontSize: 11, color: DANGER, marginTop: 5, textAlign: "center" }}>{error}</div>}
      </div>
      {open && result && (
        <div style={{ padding: "0 16px 14px" }}>
          <div style={{ background: SURFACE2, border: `1px solid ${color}33`, borderRadius: 10,
            padding: "12px", marginBottom: 10, display: "flex", alignItems: "center", gap: 12 }}>
            <Gauge score={result.overall} size={82} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 12, fontWeight: 700, color, marginBottom: 3 }}>{result.verdict}</div>
              <div style={{ fontSize: 10, color: MUTED, lineHeight: 1.5 }}>{result.summary}</div>
            </div>
          </div>
          <div style={{ marginBottom: 10 }}>
            {result.categories.map((c, i) => <Bar key={i} score={c.score} label={c.name} note={c.note} />)}
          </div>
          <div style={{ marginBottom: 8 }}>
            <div style={{ fontSize: 9, color: ACCENT, letterSpacing: "0.12em", marginBottom: 5 }}>✓ STRENGTHS</div>
            {result.strengths.map((s, i) => (
              <div key={i} style={{ fontSize: 11, color: TEXT, marginBottom: 3, paddingLeft: 8, borderLeft: `2px solid ${ACCENT}44` }}>{s}</div>
            ))}
          </div>
          {result.gaps?.length > 0 && (
            <div style={{ marginBottom: 8 }}>
              <div style={{ fontSize: 9, color: DANGER, letterSpacing: "0.12em", marginBottom: 5 }}>✗ GAPS</div>
              {result.gaps.map((g, i) => (
                <div key={i} style={{ fontSize: 11, color: TEXT, marginBottom: 3, paddingLeft: 8, borderLeft: `2px solid ${DANGER}44` }}>{g}</div>
              ))}
            </div>
          )}
          {result.tip && (
            <div style={{ background: `${WARN}11`, border: `1px solid ${WARN}33`,
              borderRadius: 7, padding: "8px 10px", fontSize: 11, color: WARN, lineHeight: 1.5 }}>
              💡 {result.tip}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function Wave({ active }) {
  return (
    <div style={{ display: "flex", gap: 3, alignItems: "center", height: 20 }}>
      {[1,2,3,4,5].map(i => (
        <div key={i} style={{ width: 3, borderRadius: 2, background: active ? ACCENT : MUTED, height: 4,
          animation: active ? `wv${i} 0.8s ease-in-out ${i*0.12}s infinite` : "none" }} />
      ))}
      <style>{`
        @keyframes wv1{0%,100%{height:4px}50%{height:16px}}
        @keyframes wv2{0%,100%{height:5px}50%{height:20px}}
        @keyframes wv3{0%,100%{height:4px}50%{height:14px}}
        @keyframes wv4{0%,100%{height:7px}50%{height:18px}}
        @keyframes wv5{0%,100%{height:4px}50%{height:12px}}
        .hi:hover{background:#131D2E!important;color:#E8F0FE!important}
        @keyframes blink{0%,100%{opacity:1}50%{opacity:0}}
        @import url('https://fonts.googleapis.com/css2?family=DM+Mono:wght@400;700&display=swap');
      `}</style>
    </div>
  );
}

export default function App() {
  const [resume, setResume] = useState("");
  const [jobDesc, setJobDesc] = useState("");
  const [listening, setListening] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [interim, setInterim] = useState("");
  const [qaHistory, setQaHistory] = useState([]);
  const [curAnswer, setCurAnswer] = useState("");
  const [curQ, setCurQ] = useState("");
  const [loading, setLoading] = useState(false);
  const [activeIdx, setActiveIdx] = useState(null);
  const [status, setStatus] = useState("Ready");
  const [micBlocked, setMicBlocked] = useState(false);
  const recRef = useRef(null);
  const finalRef = useRef("");
  const restartRef = useRef(false);
  const bottomRef = useRef(null);

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: "smooth" }); }, [curAnswer, qaHistory]);

  const buildRec = useCallback(() => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) return null;
    const rec = new SR();
    rec.continuous = true; rec.interimResults = true; rec.lang = "en-US";
    rec.onresult = (e) => {
      let tmp = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const t = e.results[i][0].transcript;
        if (e.results[i].isFinal) {
          finalRef.current += (finalRef.current ? " " : "") + t.trim();
          setTranscript(finalRef.current); setInterim("");
        } else tmp += t;
      }
      if (tmp) setInterim(tmp);
    };
    rec.onerror = (e) => {
      setInterim("");
      if (e.error === "not-allowed" || e.error === "service-not-allowed") {
        setMicBlocked(true); restartRef.current = false; setListening(false);
        setStatus("Mic blocked — type questions below");
      } else if (e.error !== "no-speech") {
        setStatus(`Mic: ${e.error}`);
      }
    };
    rec.onend = () => {
      setInterim("");
      if (restartRef.current) { try { rec.start(); } catch {} } else setListening(false);
    };
    return rec;
  }, []);

  const startListening = useCallback(() => {
    if (micBlocked) { setStatus("Mic blocked — type your question below"); return; }
    finalRef.current = transcript; restartRef.current = true;
    const rec = buildRec(); if (!rec) { setMicBlocked(true); return; }
    recRef.current = rec;
    try { rec.start(); setListening(true); setStatus("Listening..."); }
    catch { setMicBlocked(true); setStatus("Mic unavailable — type below"); }
  }, [micBlocked, transcript, buildRec]);

  const stopListening = useCallback(() => {
    restartRef.current = false; recRef.current?.stop();
    setInterim(""); setListening(false); setStatus("Ready");
  }, []);

  const getAnswer = async (question) => {
    if (!question.trim()) return;
    const q = question.trim();
    setLoading(true); setCurAnswer(""); setCurQ(q);
    try {
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514", max_tokens: 1000, stream: true,
          system: `You are an expert interview coach helping a candidate in real time.\n\nRESUME:\n${resume || "(none)"}\n\nJOB DESCRIPTION:\n${jobDesc || "(none)"}\n\nGive a concise confident STAR-method answer (150-250 words). Tailor to the candidate's background.`,
          messages: [{ role: "user", content: `Interviewer asked: "${q}"\n\nProvide a strong tailored answer I can use right now.` }]
        })
      });
      const reader = res.body.getReader(); const dec = new TextDecoder(); let full = "";
      while (true) {
        const { done, value } = await reader.read(); if (done) break;
        for (const line of dec.decode(value).split("\n")) {
          if (line.startsWith("data: ")) {
            const p = line.slice(6).trim(); if (p === "[DONE]") break;
            try { const { delta } = JSON.parse(p); if (delta?.text) { full += delta.text; setCurAnswer(full); } } catch {}
          }
        }
      }
      setQaHistory(prev => [...prev, { question: q, answer: full }]);
      setCurAnswer(""); setCurQ(""); setTranscript(""); finalRef.current = ""; setInterim(""); setStatus("Ready");
    } catch { setCurAnswer("Error — check connection and try again."); setStatus("Error"); }
    setLoading(false);
  };

  const handleAsk = () => { if (transcript.trim()) getAnswer(transcript); };

  const SL = { fontSize: 10, letterSpacing: "0.14em", color: MUTED, textTransform: "uppercase", marginBottom: 8, display: "flex", alignItems: "center", gap: 6 };
  const TA = { width: "100%", background: SURFACE2, border: `1px solid ${BORDER}`, borderRadius: 8, color: TEXT, fontFamily: "'DM Mono',monospace", fontSize: 12, padding: "9px 11px", resize: "vertical", outline: "none", lineHeight: 1.6, boxSizing: "border-box", transition: "border-color 0.2s" };

  return (
    <div style={{ height: "100vh", background: BG, color: TEXT, fontFamily: "'DM Mono','Courier New',monospace", display: "flex", flexDirection: "column", overflow: "hidden" }}>
      <div style={{ padding: "13px 24px", borderBottom: `1px solid ${BORDER}`, display: "flex", alignItems: "center", justifyContent: "space-between", background: SURFACE, flexShrink: 0 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 16, fontWeight: 700, letterSpacing: "0.05em" }}>
          <div style={{ width: 9, height: 9, borderRadius: "50%", background: ACCENT, boxShadow: `0 0 10px ${ACCENT}` }} />
          INTERVIEW AGENT
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 7, fontSize: 11, color: MUTED }}>
            <div style={{ width: 7, height: 7, borderRadius: "50%", flexShrink: 0, background: listening ? ACCENT : loading ? ACCENT2 : MUTED, boxShadow: listening ? `0 0 7px ${ACCENT}` : "none" }} />
            {status}
          </div>
          <div style={{ fontSize: 10, padding: "3px 9px", borderRadius: 20, background: `${ACCENT}20`, color: ACCENT, border: `1px solid ${ACCENT}40`, letterSpacing: "0.1em" }}>AI ASSIST</div>
        </div>
      </div>

      <div style={{ display: "flex", flex: 1, overflow: "hidden" }}>
        <div style={{ width: 290, borderRight: `1px solid ${BORDER}`, display: "flex", flexDirection: "column", background: SURFACE, overflow: "hidden", flexShrink: 0 }}>
          <div style={{ padding: "13px 16px", borderBottom: `1px solid ${BORDER}`, flexShrink: 0 }}>
            <div style={SL}><span>📄</span> Resume</div>
            <textarea style={{ ...TA, height: 120 }} placeholder="Paste resume — experience, skills, education..."
              value={resume} onChange={e => setResume(e.target.value)}
              onFocus={e => e.target.style.borderColor = ACCENT} onBlur={e => e.target.style.borderColor = BORDER} />
          </div>
          <div style={{ padding: "13px 16px", borderBottom: `1px solid ${BORDER}`, flexShrink: 0 }}>
            <div style={SL}><span>💼</span> Job Description</div>
            <textarea style={{ ...TA, height: 90 }} placeholder="Paste the job description..."
              value={jobDesc} onChange={e => setJobDesc(e.target.value)}
              onFocus={e => e.target.style.borderColor = ACCENT2} onBlur={e => e.target.style.borderColor = BORDER} />
          </div>
          <MatchPanel resume={resume} jobDesc={jobDesc} />
          <div style={{ padding: "9px 16px 3px", ...SL, marginBottom: 0 }}><span>🕐</span> Q&A History ({qaHistory.length})</div>
          <div style={{ flex: 1, overflowY: "auto", padding: "3px 0" }}>
            {qaHistory.length === 0
              ? <div style={{ padding: "10px 16px", fontSize: 11, color: MUTED }}>Questions appear here</div>
              : qaHistory.map((qa, i) => (
                <div key={i} className="hi" onClick={() => setActiveIdx(activeIdx === i ? null : i)}
                  style={{ padding: "8px 16px", cursor: "pointer", borderBottom: `1px solid ${BORDER}`, fontSize: 11, color: activeIdx === i ? TEXT : MUTED, background: activeIdx === i ? SURFACE2 : "transparent", lineHeight: 1.5 }}>
                  <div style={{ color: ACCENT2, fontSize: 10, marginBottom: 2 }}>Q{i+1}</div>
                  {qa.question.slice(0, 52)}{qa.question.length > 52 ? "..." : ""}
                </div>
              ))
            }
          </div>
        </div>

        <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>
          {micBlocked && (
            <div style={{ padding: "7px 20px", background: `${WARN}15`, borderBottom: `1px solid ${WARN}30`, fontSize: 11, color: WARN, display: "flex", alignItems: "center", gap: 7, flexShrink: 0 }}>
              🎤 Mic blocked in this preview — type questions below. Voice works after you deploy.
            </div>
          )}
          <div style={{ padding: "16px 22px", borderBottom: `1px solid ${BORDER}`, background: SURFACE, display: "flex", flexDirection: "column", gap: 11, flexShrink: 0 }}>
            <div style={{ ...SL, marginBottom: 0 }}>
              <Wave active={listening} />
              <span style={{ marginLeft: 3 }}>{listening ? "LISTENING FOR QUESTION" : "VOICE INPUT"}</span>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <button onClick={listening ? stopListening : startListening}
                style={{ width: 46, height: 46, borderRadius: "50%", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18, transition: "all 0.2s", flexShrink: 0,
                  background: listening ? `${ACCENT}20` : micBlocked ? `${WARN}10` : SURFACE2,
                  border: `2px solid ${listening ? ACCENT : micBlocked ? WARN+"33" : BORDER}`,
                  boxShadow: listening ? `0 0 16px ${ACCENT}44` : "none", opacity: micBlocked ? 0.5 : 1 }}>
                {listening ? "⏹" : micBlocked ? "🚫" : "🎤"}
              </button>
              <div style={{ flex: 1, background: SURFACE2, border: `1px solid ${listening ? ACCENT+"55" : BORDER}`, borderRadius: 9, padding: "10px 13px", minHeight: 44, fontSize: 13, lineHeight: 1.6 }}>
                {!transcript && !interim
                  ? <span style={{ color: MUTED }}>{listening ? "Speak now..." : micBlocked ? "Mic unavailable — type below" : "Press 🎤 or type below..."}</span>
                  : <>{transcript}{interim && <span style={{ color: MUTED }}> {interim}</span>}</>
                }
              </div>
            </div>
            <div style={{ display: "flex", gap: 9, alignItems: "center" }}>
              <textarea style={{ ...TA, flex: 1, height: 36, resize: "none", paddingTop: 9 }}
                placeholder="Type the interview question and press Enter..."
                value={transcript}
                onChange={e => { setTranscript(e.target.value); finalRef.current = e.target.value; }}
                onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleAsk(); } }} />
              <button onClick={handleAsk} disabled={!transcript.trim() || loading}
                style={{ background: `linear-gradient(135deg,${ACCENT},${ACCENT2})`, border: "none", borderRadius: 8, padding: "9px 16px", color: "#000", fontFamily: "'DM Mono',monospace", fontWeight: 700, fontSize: 11, letterSpacing: "0.08em", cursor: !transcript.trim()||loading ? "not-allowed" : "pointer", opacity: !transcript.trim()||loading ? 0.4 : 1, whiteSpace: "nowrap", textTransform: "uppercase" }}>
                {loading ? "THINKING..." : "GET ANSWER →"}
              </button>
            </div>
          </div>

          <div style={{ flex: 1, overflowY: "auto", padding: "18px 22px", display: "flex", flexDirection: "column", gap: 15 }}>
            {qaHistory.length === 0 && !curAnswer && (
              <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", color: MUTED, gap: 11, fontSize: 12, textAlign: "center", padding: "0 24px" }}>
                <div style={{ fontSize: 34 }}>🎯</div>
                <div style={{ fontWeight: 700, color: TEXT, fontSize: 14 }}>Ready for your interview</div>
                <div style={{ maxWidth: 320, lineHeight: 1.7 }}>
                  1. Paste resume & job description<br />
                  2. Click <span style={{ color: ACCENT }}>⚡ ANALYSE JOB FIT</span> for your match score<br />
                  3. Type questions to get AI-powered answers
                </div>
              </div>
            )}
            {qaHistory.map((qa, i) => (
              <div key={i} style={{ background: SURFACE, border: `1px solid ${BORDER}`, borderRadius: 10, overflow: "hidden", flexShrink: 0, display: activeIdx !== null && activeIdx !== i ? "none" : "block" }}>
                <div style={{ padding: "10px 13px", borderBottom: `1px solid ${BORDER}`, fontSize: 12, color: ACCENT2, display: "flex", alignItems: "flex-start", gap: 8 }}>
                  <span style={{ color: ACCENT, fontWeight: 700, flexShrink: 0 }}>Q{i+1}</span>{qa.question}
                </div>
                <div style={{ padding: "13px", fontSize: 13, lineHeight: 1.8, color: TEXT, whiteSpace: "pre-wrap" }}>{qa.answer}</div>
              </div>
            ))}
            {curAnswer && (
              <div style={{ background: SURFACE, border: `1px solid ${BORDER}`, borderRadius: 10, overflow: "hidden", flexShrink: 0 }}>
                <div style={{ padding: "10px 13px", borderBottom: `1px solid ${BORDER}`, fontSize: 12, color: ACCENT2, display: "flex", gap: 8 }}>
                  <span style={{ color: ACCENT, fontWeight: 700, flexShrink: 0 }}>◉</span>{curQ}
                </div>
                <div style={{ padding: "13px", fontSize: 13, lineHeight: 1.8, color: TEXT, whiteSpace: "pre-wrap" }}>
                  {curAnswer}
                  <span style={{ display: "inline-block", width: 2, height: 14, background: ACCENT, marginLeft: 2, verticalAlign: "middle", animation: "blink 1s step-end infinite" }} />
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>
        </div>
      </div>
    </div>
  );
}
