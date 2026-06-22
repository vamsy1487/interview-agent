"use client";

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

// ── Animated circular gauge ──────────────────────────────────────────────────
function Gauge({ score, size = 120, animated = true }) {
  const [displayed, setDisplayed] = useState(0);
  const r = (size - 16) / 2;
  const circ = 2 * Math.PI * r;
  const dash = (displayed / 100) * circ;
  const color = scoreColor(score);

  useEffect(() => {
    if (!animated) { setDisplayed(score); return; }
    setDisplayed(0);
    let start = null;
    const duration = 1200;
    const step = (ts) => {
      if (!start) start = ts;
      const p = Math.min((ts - start) / duration, 1);
      const ease = 1 - Math.pow(1 - p, 3);
      setDisplayed(Math.round(ease * score));
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }, [score, animated]);

  return (
    <svg width={size} height={size} style={{ transform: "rotate(-90deg)" }}>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={BORDER} strokeWidth={8} />
      <circle
        cx={size / 2} cy={size / 2} r={r} fill="none"
        stroke={color} strokeWidth={8}
        strokeDasharray={`${dash} ${circ}`}
        strokeLinecap="round"
        style={{ filter: `drop-shadow(0 0 6px ${color}88)`, transition: "none" }}
      />
      <text
        x={size / 2} y={size / 2}
        textAnchor="middle" dominantBaseline="middle"
        fill={color} fontSize={size * 0.22} fontWeight="700"
        fontFamily="'DM Mono', monospace"
        style={{ transform: `rotate(90deg)`, transformOrigin: `${size / 2}px ${size / 2}px` }}
      >
        {displayed}%
      </text>
    </svg>
  );
}

// ── Mini bar ─────────────────────────────────────────────────────────────────
function Bar({ score, label, note }) {
  const [width, setWidth] = useState(0);
  const color = scoreColor(score);
  useEffect(() => {
    const t = setTimeout(() => setWidth(score), 100);
    return () => clearTimeout(t);
  }, [score]);
  return (
    <div style={{ marginBottom: 10 }}>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4, fontSize: 11 }}>
        <span style={{ color: TEXT }}>{label}</span>
        <span style={{ color, fontWeight: 700 }}>{score}%</span>
      </div>
      <div style={{ height: 5, background: BORDER, borderRadius: 3, overflow: "hidden" }}>
        <div style={{
          height: "100%", width: `${width}%`, background: color,
          borderRadius: 3, transition: "width 0.9s cubic-bezier(0.16,1,0.3,1)",
          boxShadow: `0 0 8px ${color}66`,
        }} />
      </div>
      {note && <div style={{ fontSize: 10, color: MUTED, marginTop: 3 }}>{note}</div>}
    </div>
  );
}

// ── Match Score Panel ─────────────────────────────────────────────────────────
function MatchPanel({ resume, jobDesc }) {
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [open, setOpen] = useState(false);

  const analyze = async () => {
    if (!resume.trim() || !jobDesc.trim()) {
      setError("Add your resume and job description first");
      return;
    }
    setLoading(true);
    setError("");
    setResult(null);
    setOpen(true);
    try {
      const res = await fetch("/api/match", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ resume, jobDesc }),
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      setResult(data);
    } catch (e) {
      setError("Analysis failed — try again");
    }
    setLoading(false);
  };

  const color = result ? scoreColor(result.overall) : ACCENT;

  return (
    <div style={{ borderBottom: `1px solid ${BORDER}`, flexShrink: 0 }}>
      {/* Trigger button */}
      <div style={{ padding: "12px 20px" }}>
        <button
          onClick={analyze}
          disabled={loading}
          style={{
            width: "100%", padding: "10px 0", borderRadius: 8, border: "none",
            background: loading ? SURFACE2 : `linear-gradient(135deg, ${ACCENT}33, ${ACCENT2}33)`,
            color: loading ? MUTED : ACCENT,
            fontFamily: "'DM Mono', monospace", fontWeight: 700, fontSize: 11,
            letterSpacing: "0.1em", cursor: loading ? "not-allowed" : "pointer",
            border: `1px solid ${loading ? BORDER : ACCENT + "55"}`,
            transition: "all 0.2s",
          }}
        >
          {loading ? "ANALYSING..." : "⚡ ANALYSE JOB FIT"}
        </button>
        {error && <div style={{ fontSize: 11, color: DANGER, marginTop: 6, textAlign: "center" }}>{error}</div>}
      </div>

      {/* Results */}
      {open && result && (
        <div style={{ padding: "0 20px 16px" }}>
          {/* Score + verdict */}
          <div style={{
            background: SURFACE2, border: `1px solid ${color}44`,
            borderRadius: 12, padding: "16px", marginBottom: 12,
            display: "flex", alignItems: "center", gap: 16,
          }}>
            <Gauge score={result.overall} size={90} />
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 13, fontWeight: 700, color, marginBottom: 4 }}>{result.verdict}</div>
              <div style={{ fontSize: 11, color: MUTED, lineHeight: 1.5 }}>{result.summary}</div>
            </div>
          </div>

          {/* Category bars */}
          <div style={{ marginBottom: 12 }}>
            {result.categories.map((c, i) => (
              <Bar key={i} score={c.score} label={c.name} note={c.note} />
            ))}
          </div>

          {/* Strengths */}
          <div style={{ marginBottom: 10 }}>
            <div style={{ fontSize: 10, color: ACCENT, letterSpacing: "0.12em", marginBottom: 6 }}>✓ STRENGTHS</div>
            {result.strengths.map((s, i) => (
              <div key={i} style={{ fontSize: 11, color: TEXT, marginBottom: 4, paddingLeft: 10, borderLeft: `2px solid ${ACCENT}55` }}>
                {s}
              </div>
            ))}
          </div>

          {/* Gaps */}
          {result.gaps?.length > 0 && (
            <div style={{ marginBottom: 10 }}>
              <div style={{ fontSize: 10, color: DANGER, letterSpacing: "0.12em", marginBottom: 6 }}>✗ GAPS</div>
              {result.gaps.map((g, i) => (
                <div key={i} style={{ fontSize: 11, color: TEXT, marginBottom: 4, paddingLeft: 10, borderLeft: `2px solid ${DANGER}55` }}>
                  {g}
                </div>
              ))}
            </div>
          )}

          {/* Tip */}
          {result.tip && (
            <div style={{
              background: `${WARN}11`, border: `1px solid ${WARN}33`,
              borderRadius: 8, padding: "10px 12px", fontSize: 11, color: WARN, lineHeight: 1.5,
            }}>
              💡 {result.tip}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ── Wave animation ────────────────────────────────────────────────────────────
function WaveAnimation({ active }) {
  return (
    <div style={{ display: "flex", gap: 3, alignItems: "center", height: 24 }}>
      {[1, 2, 3, 4, 5].map((i) => (
        <div key={i} style={{
          width: 3, borderRadius: 2,
          background: active ? ACCENT : MUTED, height: 4,
          animation: active ? `wave${i} 0.8s ease-in-out ${i * 0.12}s infinite` : "none",
        }} />
      ))}
      <style>{`
        @keyframes wave1{0%,100%{height:4px}50%{height:18px}}
        @keyframes wave2{0%,100%{height:6px}50%{height:22px}}
        @keyframes wave3{0%,100%{height:4px}50%{height:16px}}
        @keyframes wave4{0%,100%{height:8px}50%{height:20px}}
        @keyframes wave5{0%,100%{height:4px}50%{height:14px}}
        .hist-item:hover{background:#131D2E!important;color:#E8F0FE!important}
      `}</style>
    </div>
  );
}

// ── Main component ────────────────────────────────────────────────────────────
export default function InterviewAgent() {
  const [resume, setResume] = useState("");
  const [jobDesc, setJobDesc] = useState("");
  const [listening, setListening] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [interimText, setInterimText] = useState("");
  const [qaHistory, setQaHistory] = useState([]);
  const [currentAnswer, setCurrentAnswer] = useState("");
  const [currentQuestion, setCurrentQuestion] = useState("");
  const [loading, setLoading] = useState(false);
  const [activeIdx, setActiveIdx] = useState(null);
  const [statusMsg, setStatusMsg] = useState("Ready");
  const [micSupported, setMicSupported] = useState(true);
  const recognitionRef = useRef(null);
  const finalTranscriptRef = useRef("");
  const shouldRestartRef = useRef(false);
  const answerEndRef = useRef(null);

  useEffect(() => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) setMicSupported(false);
  }, []);

  useEffect(() => {
    answerEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [currentAnswer, qaHistory]);

  const createRecognition = useCallback(() => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) return null;
    const rec = new SR();
    rec.continuous = true;
    rec.interimResults = true;
    rec.lang = "en-US";
    rec.onresult = (e) => {
      let interim = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const t = e.results[i][0].transcript;
        if (e.results[i].isFinal) {
          finalTranscriptRef.current += (finalTranscriptRef.current ? " " : "") + t.trim();
          setTranscript(finalTranscriptRef.current);
          setInterimText("");
        } else { interim += t; }
      }
      if (interim) setInterimText(interim);
    };
    rec.onerror = (e) => {
      if (e.error === "not-allowed") {
        setStatusMsg("Mic blocked — allow microphone in browser settings");
        setMicSupported(false);
        shouldRestartRef.current = false;
        setListening(false);
      } else if (e.error !== "no-speech") {
        setStatusMsg(`Mic error: ${e.error}`);
      }
    };
    rec.onend = () => {
      setInterimText("");
      if (shouldRestartRef.current) { try { rec.start(); } catch {} }
      else setListening(false);
    };
    return rec;
  }, []);

  const startListening = useCallback(() => {
    if (!micSupported) { setStatusMsg("Mic not supported — use the text box"); return; }
    finalTranscriptRef.current = transcript;
    shouldRestartRef.current = true;
    const rec = createRecognition();
    if (!rec) return;
    recognitionRef.current = rec;
    try { rec.start(); setListening(true); setStatusMsg("Listening..."); }
    catch { setStatusMsg("Could not start mic — try typing instead"); }
  }, [micSupported, transcript, createRecognition]);

  const stopListening = useCallback(() => {
    shouldRestartRef.current = false;
    recognitionRef.current?.stop();
    setInterimText("");
    setListening(false);
    setStatusMsg("Ready");
  }, []);

  const getAnswer = async (question) => {
    if (!question.trim()) return;
    const q = question.trim();
    setLoading(true);
    setCurrentAnswer("");
    setCurrentQuestion(q);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: q, resume, jobDesc }),
      });
      if (!res.ok) throw new Error("API error");
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let fullAnswer = "";
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        const chunk = decoder.decode(value);
        for (const line of chunk.split("\n")) {
          if (line.startsWith("data: ")) {
            const payload = line.slice(6).trim();
            if (payload === "[DONE]") break;
            try { const { text } = JSON.parse(payload); if (text) { fullAnswer += text; setCurrentAnswer(fullAnswer); } }
            catch {}
          }
        }
      }
      setQaHistory((prev) => [...prev, { question: q, answer: fullAnswer, ts: new Date() }]);
      setCurrentAnswer(""); setCurrentQuestion(""); setTranscript("");
      finalTranscriptRef.current = ""; setInterimText(""); setStatusMsg("Ready");
    } catch {
      setCurrentAnswer("Connection error — check your API key and try again.");
      setStatusMsg("Error");
    }
    setLoading(false);
  };

  const handleAsk = () => { if (transcript.trim()) getAnswer(transcript); };

  const sectionLabel = {
    fontSize: 10, letterSpacing: "0.15em", color: MUTED,
    textTransform: "uppercase", marginBottom: 10,
    display: "flex", alignItems: "center", gap: 6,
  };
  const textarea = {
    width: "100%", background: SURFACE2, border: `1px solid ${BORDER}`,
    borderRadius: 8, color: TEXT, fontFamily: "'DM Mono', monospace",
    fontSize: 12, padding: "10px 12px", resize: "vertical", outline: "none",
    lineHeight: 1.6, boxSizing: "border-box", transition: "border-color 0.2s",
  };

  return (
    <div style={{ height: "100vh", background: BG, color: TEXT, fontFamily: "'DM Mono','Courier New',monospace", display: "flex", flexDirection: "column", overflow: "hidden" }}>

      {/* Header */}
      <div style={{ padding: "14px 28px", borderBottom: `1px solid ${BORDER}`, display: "flex", alignItems: "center", justifyContent: "space-between", background: SURFACE, flexShrink: 0 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12, fontSize: 17, fontWeight: 700, letterSpacing: "0.05em" }}>
          <div style={{ width: 10, height: 10, borderRadius: "50%", background: ACCENT, boxShadow: `0 0 12px ${ACCENT}` }} />
          INTERVIEW AGENT
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12, color: MUTED }}>
            <div style={{ width: 8, height: 8, borderRadius: "50%", background: listening ? ACCENT : loading ? ACCENT2 : MUTED, boxShadow: listening ? `0 0 8px ${ACCENT}` : "none", flexShrink: 0 }} />
            {statusMsg}
          </div>
          <div style={{ fontSize: 11, padding: "3px 10px", borderRadius: 20, background: `${ACCENT}22`, color: ACCENT, border: `1px solid ${ACCENT}44`, letterSpacing: "0.1em" }}>AI ASSIST</div>
        </div>
      </div>

      <div style={{ display: "flex", flex: 1, overflow: "hidden" }}>

        {/* Sidebar */}
        <div style={{ width: 300, borderRight: `1px solid ${BORDER}`, display: "flex", flexDirection: "column", background: SURFACE, overflow: "hidden", flexShrink: 0 }}>

          {/* Resume */}
          <div style={{ padding: "14px 18px", borderBottom: `1px solid ${BORDER}`, flexShrink: 0 }}>
            <div style={sectionLabel}><span>📄</span> Resume</div>
            <textarea style={{ ...textarea, height: 130 }}
              placeholder="Paste your resume — experience, skills, education..."
              value={resume} onChange={(e) => setResume(e.target.value)}
              onFocus={(e) => (e.target.style.borderColor = ACCENT)}
              onBlur={(e) => (e.target.style.borderColor = BORDER)} />
          </div>

          {/* Job Desc */}
          <div style={{ padding: "14px 18px", borderBottom: `1px solid ${BORDER}`, flexShrink: 0 }}>
            <div style={sectionLabel}><span>💼</span> Job Description</div>
            <textarea style={{ ...textarea, height: 100 }}
              placeholder="Paste the job description and requirements..."
              value={jobDesc} onChange={(e) => setJobDesc(e.target.value)}
              onFocus={(e) => (e.target.style.borderColor = ACCENT2)}
              onBlur={(e) => (e.target.style.borderColor = BORDER)} />
          </div>

          {/* Match Score Panel */}
          <MatchPanel resume={resume} jobDesc={jobDesc} />

          {/* History */}
          <div style={{ padding: "10px 18px 4px", ...sectionLabel, marginBottom: 0 }}>
            <span>🕐</span> Q&A History ({qaHistory.length})
          </div>
          <div style={{ flex: 1, overflowY: "auto", padding: "4px 0" }}>
            {qaHistory.length === 0 && (
              <div style={{ padding: "12px 18px", fontSize: 11, color: MUTED }}>Answered questions appear here</div>
            )}
            {qaHistory.map((qa, i) => (
              <div key={i} className="hist-item"
                style={{ padding: "9px 18px", cursor: "pointer", borderBottom: `1px solid ${BORDER}`, fontSize: 12, color: activeIdx === i ? TEXT : MUTED, background: activeIdx === i ? SURFACE2 : "transparent", lineHeight: 1.5 }}
                onClick={() => setActiveIdx(activeIdx === i ? null : i)}>
                <div style={{ color: ACCENT2, marginBottom: 2, fontSize: 10 }}>Q{i + 1}</div>
                {qa.question.slice(0, 55)}{qa.question.length > 55 ? "..." : ""}
              </div>
            ))}
          </div>
        </div>

        {/* Main */}
        <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>

          {/* Voice Panel */}
          <div style={{ padding: "18px 26px", borderBottom: `1px solid ${BORDER}`, background: SURFACE, display: "flex", flexDirection: "column", gap: 12, flexShrink: 0 }}>
            <div style={{ ...sectionLabel, marginBottom: 0 }}>
              <WaveAnimation active={listening} />
              <span style={{ marginLeft: 4 }}>{listening ? "LISTENING FOR QUESTION" : "VOICE INPUT"}</span>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
              <button
                style={{ width: 50, height: 50, borderRadius: "50%", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 20, transition: "all 0.2s", flexShrink: 0, background: listening ? `${ACCENT}22` : SURFACE2, border: `2px solid ${listening ? ACCENT : BORDER}`, boxShadow: listening ? `0 0 20px ${ACCENT}44` : "none" }}
                onClick={listening ? stopListening : startListening}>
                {listening ? "⏹" : "🎤"}
              </button>
              <div style={{ flex: 1, background: SURFACE2, border: `1px solid ${listening ? ACCENT + "66" : BORDER}`, borderRadius: 10, padding: "11px 14px", minHeight: 48, fontSize: 14, lineHeight: 1.6 }}>
                {!transcript && !interimText
                  ? <span style={{ color: MUTED }}>{listening ? "Speak now — interviewer's question appears here..." : "Press mic to listen, or type below..."}</span>
                  : <>{transcript}{interimText && <span style={{ color: MUTED }}> {interimText}</span>}</>
                }
              </div>
            </div>
            <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
              <textarea
                style={{ ...textarea, flex: 1, height: 38, resize: "none", paddingTop: 10 }}
                placeholder="Or type the question manually and press Enter..."
                value={transcript}
                onChange={(e) => { setTranscript(e.target.value); finalTranscriptRef.current = e.target.value; }}
                onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleAsk(); } }}
              />
              <button
                style={{ background: `linear-gradient(135deg, ${ACCENT}, ${ACCENT2})`, border: "none", borderRadius: 8, padding: "10px 20px", color: "#000", fontFamily: "'DM Mono',monospace", fontWeight: 700, fontSize: 11, letterSpacing: "0.08em", cursor: !transcript.trim() || loading ? "not-allowed" : "pointer", opacity: !transcript.trim() || loading ? 0.4 : 1, whiteSpace: "nowrap", textTransform: "uppercase" }}
                onClick={handleAsk} disabled={!transcript.trim() || loading}>
                {loading ? "THINKING..." : "GET ANSWER →"}
              </button>
            </div>
          </div>

          {/* Answers */}
          <div style={{ flex: 1, overflowY: "auto", padding: "22px 26px", display: "flex", flexDirection: "column", gap: 18 }}>
            {qaHistory.length === 0 && !currentAnswer && (
              <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", color: MUTED, gap: 12, fontSize: 13, textAlign: "center", padding: "0 32px" }}>
                <div style={{ fontSize: 38 }}>🎯</div>
                <div style={{ fontWeight: 700, color: TEXT, fontSize: 15 }}>Ready for your interview</div>
                <div style={{ maxWidth: 360 }}>Paste your resume & job description, check your fit score, then activate the mic when the interviewer asks a question.</div>
                <div style={{ marginTop: 8, padding: "8px 16px", background: SURFACE, border: `1px solid ${BORDER}`, borderRadius: 8, fontSize: 11, color: MUTED }}>
                  💡 TIP: Keep this tab open during your interview
                </div>
              </div>
            )}

            {qaHistory.map((qa, i) => (
              <div key={i} style={{ background: SURFACE, border: `1px solid ${BORDER}`, borderRadius: 12, overflow: "hidden", flexShrink: 0, display: activeIdx !== null && activeIdx !== i ? "none" : "block" }}>
                <div style={{ padding: "11px 15px", borderBottom: `1px solid ${BORDER}`, fontSize: 13, color: ACCENT2, display: "flex", alignItems: "flex-start", gap: 10 }}>
                  <span style={{ color: ACCENT, fontWeight: 700, flexShrink: 0 }}>Q{i + 1}</span>
                  {qa.question}
                </div>
                <div style={{ padding: "15px", fontSize: 14, lineHeight: 1.8, color: TEXT, whiteSpace: "pre-wrap" }}>{qa.answer}</div>
              </div>
            ))}

            {currentAnswer && (
              <div style={{ background: SURFACE, border: `1px solid ${BORDER}`, borderRadius: 12, overflow: "hidden", flexShrink: 0 }}>
                <div style={{ padding: "11px 15px", borderBottom: `1px solid ${BORDER}`, fontSize: 13, color: ACCENT2, display: "flex", gap: 10 }}>
                  <span style={{ color: ACCENT, fontWeight: 700, flexShrink: 0 }}>◉</span>{currentQuestion}
                </div>
                <div style={{ padding: "15px", fontSize: 14, lineHeight: 1.8, color: TEXT, whiteSpace: "pre-wrap" }}>
                  {currentAnswer}
                  <span style={{ display: "inline-block", width: 2, height: 16, background: ACCENT, marginLeft: 2, verticalAlign: "middle", animation: "blink 1s step-end infinite" }} />
                  <style>{`@keyframes blink{0%,100%{opacity:1}50%{opacity:0}}`}</style>
                </div>
              </div>
            )}
            <div ref={answerEndRef} />
          </div>
        </div>
      </div>
    </div>
  );
}
