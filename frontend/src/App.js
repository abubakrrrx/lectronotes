import React, { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { useDropzone } from "react-dropzone";
import axios from "axios";
import {
  BookOpen, Zap, Brain, FileText, HelpCircle, Sparkles,
  Upload, CheckCircle2, Copy, Sun, Moon, Clock, Hash,
  Share2, Download, ArrowRight, Cpu, Network,
  Layers, Wand2, ChevronRight, Activity, TrendingUp
} from "lucide-react";
import "./App.css";

const API = "http://127.0.0.1:8000";

const STEPS = [
  { icon: "🎙️", label: "Transcribing audio", sub: "Whisper Neural Network", tooltip: "OpenAI Whisper: Transformer encoder-decoder trained on 680k hours of multilingual audio data", color: "#3b82f6" },
  { icon: "📝", label: "Summarizing content", sub: "BART Transformer", tooltip: "Facebook BART: Bidirectional encoder + autoregressive decoder for abstractive summarization", color: "#8b5cf6" },
  { icon: "🧠", label: "Extracting concepts", sub: "BERT Embeddings", tooltip: "Sentence-BERT: Siamese network producing 384-dim sentence embeddings via cosine similarity", color: "#ec4899" },
  { icon: "🗂️", label: "Clustering topics", sub: "K-Means + Sentence-BERT", tooltip: "K-Means clusters sentence embeddings into topic groups. PCA reduces 384 dims to 2D for visualization", color: "#f59e0b" },
  { icon: "❓", label: "Generating quiz", sub: "T5 Model", tooltip: "Google T5: Text-to-text transformer that frames every NLP task as seq2seq generation", color: "#10b981" },
  { icon: "📊", label: "Scoring quality", sub: "TensorFlow ANN", tooltip: "Custom 3-layer Keras ANN trained on TED Talks dataset (2500+ samples) — 97.84% accuracy", color: "#06b6d4" },
];

const ML_TOOLTIPS = {
  "Summary": "BART Transformer — abstractive summarization neural network",
  "Notes": "K-Means clustering on Sentence-BERT 384-dim embeddings",
  "Concepts": "BERT cosine similarity scoring — most central sentences",
  "Quiz": "T5 text2text generation model",
  "Flashcards": "Extracted from BERT key concept ranking",
  "Mind Map": "PCA dimensionality reduction of sentence embeddings",
  "Transcript": "OpenAI Whisper — transformer ASR model",
  "Whisper": "OpenAI's transformer-based ASR — 680k hours of training",
  "BART": "Facebook's bidirectional & autoregressive transformer",
  "BERT": "Sentence-BERT for semantic embeddings",
  "TensorFlow": "Custom ANN — 97.84% accuracy on TED dataset"
};

function MeshBackground() {
  return (
    <div className="mesh-bg" aria-hidden="true">
      <div className="mesh-blob mesh-1" />
      <div className="mesh-blob mesh-2" />
      <div className="mesh-blob mesh-3" />
      <div className="mesh-grid" />
    </div>
  );
}

function Particles() {
  const canvasRef = useRef(null);
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    const dpr = window.devicePixelRatio || 1;
    let animId;
    const resize = () => {
      canvas.width = window.innerWidth * dpr;
      canvas.height = window.innerHeight * dpr;
      canvas.style.width = window.innerWidth + "px";
      canvas.style.height = window.innerHeight + "px";
      ctx.scale(dpr, dpr);
    };
    resize();
    window.addEventListener("resize", resize);
    const dots = Array.from({ length: 60 }, () => ({
      x: Math.random() * window.innerWidth,
      y: Math.random() * window.innerHeight,
      r: Math.random() * 1.2 + 0.3,
      vx: (Math.random() - 0.5) * 0.25,
      vy: (Math.random() - 0.5) * 0.25,
      o: Math.random() * 0.4 + 0.1,
    }));
    const draw = () => {
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      dots.forEach(d => {
        d.x += d.vx; d.y += d.vy;
        if (d.x < 0) d.x = window.innerWidth;
        if (d.x > window.innerWidth) d.x = 0;
        if (d.y < 0) d.y = window.innerHeight;
        if (d.y > window.innerHeight) d.y = 0;
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(251,191,36,${d.o})`;
        ctx.fill();
      });
      dots.forEach((a, i) => {
        dots.slice(i + 1).forEach(b => {
          const dist = Math.hypot(a.x - b.x, a.y - b.y);
          if (dist < 130) {
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.strokeStyle = `rgba(251,191,36,${0.05 * (1 - dist / 130)})`;
            ctx.lineWidth = 0.4;
            ctx.stroke();
          }
        });
      });
      animId = requestAnimationFrame(draw);
    };
    draw();
    return () => { cancelAnimationFrame(animId); window.removeEventListener("resize", resize); };
  }, []);
  return <canvas ref={canvasRef} className="particles-canvas" aria-hidden="true" />;
}

function MagneticWrap({ children, strength = 0.3 }) {
  const ref = useRef(null);
  const handleMove = (e) => {
    const rect = ref.current.getBoundingClientRect();
    const x = e.clientX - rect.left - rect.width / 2;
    const y = e.clientY - rect.top - rect.height / 2;
    ref.current.style.transform = `translate(${x * strength}px, ${y * strength}px)`;
  };
  const handleLeave = () => { ref.current.style.transform = "translate(0,0)"; };
  return (
    <div ref={ref} onMouseMove={handleMove} onMouseLeave={handleLeave}
      style={{ transition: "transform 0.4s cubic-bezier(0.23,1,0.32,1)", display: "inline-block" }}>
      {children}
    </div>
  );
}

function TypeWriter({ text, speed = 8 }) {
  const [displayed, setDisplayed] = useState("");
  const [idx, setIdx] = useState(0);
  useEffect(() => { setDisplayed(""); setIdx(0); }, [text]);
  useEffect(() => {
    if (idx < text.length) {
      const t = setTimeout(() => { setDisplayed(text.slice(0, idx + 1)); setIdx(i => i + 1); }, speed);
      return () => clearTimeout(t);
    }
  }, [idx, text, speed]);
  return <span>{displayed}<span className="cursor-blink">{idx < text.length ? "▋" : ""}</span></span>;
}

function ProgressRing({ value, color, label, size = 92 }) {
  const r = (size - 12) / 2;
  const circ = 2 * Math.PI * r;
  const [animValue, setAnimValue] = useState(0);
  useEffect(() => {
    const t = setTimeout(() => setAnimValue(value), 100);
    return () => clearTimeout(t);
  }, [value]);
  const offset = circ - (animValue / 100) * circ;
  return (
    <div className="progress-ring">
      <svg width={size} height={size} style={{ transform: "rotate(-90deg)" }}>
        <defs>
          <linearGradient id={`grad-${label}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={color} stopOpacity="0.6" />
            <stop offset="100%" stopColor={color} stopOpacity="1" />
          </linearGradient>
          <filter id={`glow-${label}`}>
            <feGaussianBlur stdDeviation="2" result="blur" />
            <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
          </filter>
        </defs>
        <circle cx={size/2} cy={size/2} r={r} fill="none" stroke="rgba(255,255,255,0.04)" strokeWidth={6} />
        <circle cx={size/2} cy={size/2} r={r} fill="none" stroke={`url(#grad-${label})`} strokeWidth={6}
          strokeDasharray={circ} strokeDashoffset={offset} strokeLinecap="round"
          filter={`url(#glow-${label})`}
          style={{ transition: "stroke-dashoffset 1.4s cubic-bezier(0.34,1.56,0.64,1)" }} />
      </svg>
      <div className="progress-ring-text">
        <span className="progress-ring-value" style={{ color }}>{animValue}<small>%</small></span>
        <span className="progress-ring-label">{label}</span>
      </div>
    </div>
  );
}

function CopyBtn({ text }) {
  const [copied, setCopied] = useState(false);
  const copy = (e) => {
    e?.stopPropagation();
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  return (
    <button onClick={copy} className={`copy-btn ${copied ? "copied" : ""}`} aria-label="Copy to clipboard">
      {copied ? <CheckCircle2 size={13} /> : <Copy size={13} />}
      <span>{copied ? "Copied" : "Copy"}</span>
    </button>
  );
}

function Tooltip({ text, children, position = "top" }) {
  const [show, setShow] = useState(false);
  if (!text) return children;
  return (
    <div className="tooltip-wrap" onMouseEnter={() => setShow(true)} onMouseLeave={() => setShow(false)}>
      {children}
      {show && (
        <div className={`tooltip tooltip-${position}`} role="tooltip">
          <div className="tooltip-content">
            <span className="tooltip-tag">ML</span>
            <span>{text}</span>
          </div>
        </div>
      )}
    </div>
  );
}

export default function App() {
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [tab, setTab] = useState("summary");
  const [currentStep, setCurrentStep] = useState(0);
  const [flipped, setFlipped] = useState({});
  const [darkMode, setDarkMode] = useState(true);
  const [shared, setShared] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    accept: { "audio/*": [], "video/*": [] },
    maxFiles: 1,
    onDrop: (files) => { setFile(files[0]); setResult(null); setError(null); }
  });

  const generate = async () => {
    setLoading(true); setError(null); setResult(null); setCurrentStep(0);
    let step = 0;
    const interval = setInterval(() => { step = Math.min(step+1, STEPS.length-1); setCurrentStep(step); }, 14000);
    try {
      const form = new FormData();
      if (file) form.append("file", file);
      const res = await axios.post(`${API}/api/notes/generate`, form);
      setResult(res.data); setTab("summary");
    } catch (e) {
      setError("Something went wrong. Make sure the backend is running.");
    } finally {
      setLoading(false); setCurrentStep(0); clearInterval(interval);
    }
  };

  const shareNote = () => {
    navigator.clipboard.writeText(window.location.href);
    setShared(true);
    setTimeout(() => setShared(false), 2500);
  };

  const qualityColor = q => ({ Good:"#10b981", Average:"#f59e0b", Poor:"#ef4444" }[q] || "#64748b");
  const wordCount = useMemo(() => result?.transcript?.split(" ").length || 0, [result]);
  const readTime = useMemo(() => Math.ceil(wordCount / 200), [wordCount]);

  const TABS = [
    { id:"summary",    icon:<BookOpen size={14}/>,   label:"Summary"    },
    { id:"sections",   icon:<Layers size={14}/>,     label:"Notes"      },
    { id:"concepts",   icon:<Brain size={14}/>,      label:"Concepts"   },
    { id:"quiz",       icon:<HelpCircle size={14}/>, label:"Quiz"       },
    { id:"flashcards", icon:<Zap size={14}/>,        label:"Flashcards" },
    { id:"mindmap",    icon:<Network size={14}/>,    label:"Mind Map"   },
    { id:"transcript", icon:<FileText size={14}/>,   label:"Transcript" },
  ];

  const PCAChart = ({ data }) => {
    if (!data) return null;
    const xs = data.x, ys = data.y;
    const minX=Math.min(...xs),maxX=Math.max(...xs),minY=Math.min(...ys),maxY=Math.max(...ys);
    const pad=44,w=560,h=340;
    const sx = x => pad+((x-minX)/(maxX-minX||1))*(w-pad*2);
    const sy = y => h-pad-((y-minY)/(maxY-minY||1))*(h-pad*2);
    const colors=["#fbbf24","#10b981","#38bdf8","#f87171","#a78bfa","#fb923c","#34d399","#ec4899"];
    return (
      <div className="pca-wrap">
        <svg viewBox={`0 0 ${w} ${h}`} style={{ width:"100%", maxWidth:560 }}>
          <defs>
            <filter id="pca-glow"><feGaussianBlur stdDeviation="3" result="blur"/><feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
            <pattern id="pca-grid" width="40" height="40" patternUnits="userSpaceOnUse">
              <path d="M 40 0 L 0 0 0 40" fill="none" stroke="rgba(255,255,255,0.03)" strokeWidth="1"/>
            </pattern>
          </defs>
          <rect x={pad} y={pad} width={w-pad*2} height={h-pad*2} fill="url(#pca-grid)" />
          <line x1={pad} y1={h-pad} x2={w-pad} y2={h-pad} stroke="rgba(255,255,255,0.1)" strokeWidth="1"/>
          <line x1={pad} y1={pad} x2={pad} y2={h-pad} stroke="rgba(255,255,255,0.1)" strokeWidth="1"/>
          <text x={w/2} y={h-12} textAnchor="middle" fill="#64748b" fontSize="10" fontWeight="500" letterSpacing="1">PRINCIPAL COMPONENT 1</text>
          <text x={14} y={h/2} textAnchor="middle" fill="#64748b" fontSize="10" fontWeight="500" letterSpacing="1" transform={`rotate(-90,14,${h/2})`}>PRINCIPAL COMPONENT 2</text>
          {xs.map((x,i) => (
            <g key={i} filter="url(#pca-glow)">
              <circle cx={sx(x)} cy={sy(ys[i])} r={8} fill={colors[i%colors.length]} opacity={0.95}/>
              <circle cx={sx(x)} cy={sy(ys[i])} r={14} fill={colors[i%colors.length]} opacity={0.15}/>
              <text x={sx(x)+13} y={sy(ys[i])+4} fill="#94a3b8" fontSize="10" fontWeight="500">{data.labels[i]}</text>
            </g>
          ))}
        </svg>
      </div>
    );
  };

  return (
    <div className={`app ${darkMode ? "dark" : "light"}`}>
      <MeshBackground />
      <Particles />

      <header className={`header ${scrolled ? "scrolled" : ""}`}>
        <div className="header-inner">
          <div className="logo">
            <div className="logo-icon"><Sparkles size={18} /></div>
            <div className="logo-text">
              <span className="logo-name">LectroNotes</span>
              <span className="logo-tag">AI Study Suite</span>
            </div>
          </div>
          <nav className="header-nav" aria-label="Main">
            {["Whisper","BART","BERT","TensorFlow"].map(t => (
              <Tooltip key={t} text={ML_TOOLTIPS[t]}>
                <span className="nav-pill"><span className="nav-dot"/> {t}</span>
              </Tooltip>
            ))}
          </nav>
          <div className="header-right">
            <button className="icon-btn" onClick={() => setDarkMode(d => !d)} aria-label="Toggle theme">
              {darkMode ? <Sun size={16}/> : <Moon size={16}/>}
            </button>
          </div>
        </div>
      </header>

      <main className="main">
        {!result && !loading && (
          <section className="hero">
            <div className="hero-badge">
              <span className="hero-badge-pulse" />
              <Cpu size={12} /> Powered by 5 Neural Networks
            </div>
            <h1 className="hero-title">
              Transform any lecture into<br />
              <span className="gradient-text">intelligent study notes</span>
            </h1>
            <p className="hero-sub">
              Upload audio or video. Our AI pipeline generates transcripts,
              summaries, key concepts, quizzes, and flashcards in seconds.
            </p>
            <div className="hero-stats">
              <div className="hstat">
                <Activity size={14} className="hstat-icon" />
                <div><span className="hstat-num">5</span><span className="hstat-label">Neural Networks</span></div>
              </div>
              <div className="hstat">
                <TrendingUp size={14} className="hstat-icon" />
                <div><span className="hstat-num">97.8<small>%</small></span><span className="hstat-label">Model Accuracy</span></div>
              </div>
              <div className="hstat">
                <Wand2 size={14} className="hstat-icon" />
                <div><span className="hstat-num">2.5K<small>+</small></span><span className="hstat-label">Training Samples</span></div>
              </div>
            </div>
          </section>
        )}

        <div className="upload-card">
          <div className="upload-card-glow" />
          <div className="upload-header">
            <div>
              <h3 className="upload-title">Get started</h3>
              <p className="upload-sub">Upload a lecture file to generate study materials</p>
            </div>
          </div>

          <div {...getRootProps()} className={`dropzone ${isDragActive?"active":""} ${file?"has-file":""}`}>
            <input {...getInputProps()} />
            {file ? (
              <div className="file-info">
                <div className="file-icon-wrap"><CheckCircle2 size={26}/></div>
                <div className="file-meta">
                  <p className="file-name">{file.name}</p>
                  <p className="file-size">
                    <span>{(file.size/1024/1024).toFixed(2)} MB</span>
                    <span className="dot-sep">•</span>
                    <span className="ready-tag">Ready to process</span>
                  </p>
                </div>
              </div>
            ) : (
              <div className="drop-content">
                <div className="drop-icon">
                  <Upload size={28}/>
                  <div className="drop-icon-ring" />
                </div>
                <p className="drop-text">Drop your lecture here</p>
                <p className="drop-sub">or <span className="link-style">browse files</span></p>
                <div className="format-tags">
                  {["MP3","MP4","WAV","M4A"].map(f => <span key={f} className="format-tag">{f}</span>)}
                </div>
              </div>
            )}
          </div>

          <button className={`generate-btn ${loading?"loading":""}`} onClick={generate} disabled={!file || loading}>
            <span className="btn-glow" />
            {loading
              ? <span className="btn-inner"><span className="spinner"/>Processing your lecture…</span>
              : <span className="btn-inner"><Wand2 size={16}/>Generate Study Notes <ArrowRight size={15} className="btn-arrow"/></span>}
          </button>
          {error && <div className="error">⚠️ {error}</div>}
        </div>

        {loading && (
          <div className="steps-card">
            <div className="steps-header">
              <div>
                <p className="steps-eyebrow">AI PIPELINE · LIVE</p>
                <h3 className="steps-title">Processing your lecture</h3>
              </div>
              <div className="steps-progress-text">Step {currentStep+1} of {STEPS.length}</div>
            </div>
            <div className="steps-progress-bar">
              <div className="steps-progress-fill" style={{ width:`${((currentStep+1)/STEPS.length)*100}%` }} />
            </div>
            <div className="steps">
              {STEPS.map((s,i) => (
                <Tooltip key={i} text={s.tooltip}>
                  <div className={`step-item ${i<currentStep?"done":i===currentStep?"active":"waiting"}`}>
                    <div className="step-icon-wrap" style={{ '--step-color': s.color }}>
                      {i < currentStep ? <CheckCircle2 size={16}/> : <span className="step-emoji">{s.icon}</span>}
                    </div>
                    <div className="step-text">
                      <span className="step-label">{s.label}</span>
                      <span className="step-sub">{s.sub}</span>
                    </div>
                    {i === currentStep && <div className="step-status active"><span className="step-pulse"/> Running</div>}
                    {i < currentStep && <div className="step-status done">✓ Complete</div>}
                    {i > currentStep && <ChevronRight size={14} className="step-chevron" />}
                  </div>
                </Tooltip>
              ))}
            </div>
          </div>
        )}

        {result && (
          <div className="results">
            <div className="stats-bar">
              <div className="stats-group">
                <div className="stat"><Hash size={13}/><span><b>{wordCount.toLocaleString()}</b> words</span></div>
                <div className="stat-sep"/>
                <div className="stat"><Clock size={13}/><span><b>{readTime}</b> min read</span></div>
                <div className="stat-sep"/>
                <div className="stat"><Brain size={13}/><span><b>{result.key_concepts?.length}</b> concepts</span></div>
                <div className="stat-sep"/>
                <div className="stat"><HelpCircle size={13}/><span><b>{result.quiz?.length}</b> questions</span></div>
              </div>
              <button className="share-btn" onClick={shareNote}>
                {shared ? <><CheckCircle2 size={13}/> Link copied</> : <><Share2 size={13}/> Share</>}
              </button>
            </div>

            <div className="quality-banner">
              <div className="quality-header">
                <div className="quality-title">
                  <div className="quality-icon"><Activity size={15}/></div>
                  <div>
                    <h3>Lecture Quality Analysis</h3>
                    <p>AI-evaluated metrics from a custom TensorFlow neural network</p>
                  </div>
                </div>
                <Tooltip text="Predicted by a custom TensorFlow ANN trained on 2500+ TED Talks. 97.84% test accuracy.">
                  <span className="info-badge">i</span>
                </Tooltip>
              </div>
              <div className="quality-rings">
                {Object.entries(result.quality?.scores || {}).map(([k,v]) => (
                  <ProgressRing key={k} value={v} color={qualityColor(k)} label={k} size={96}/>
                ))}
                <div className="quality-verdict" style={{ '--verdict-color': qualityColor(result.quality?.quality) }}>
                  <span className="verdict-label">VERDICT</span>
                  <span className="verdict-val">{result.quality?.quality}</span>
                  <div className="verdict-conf-bar">
                    <div className="verdict-conf-fill" style={{ width:`${result.quality?.confidence}%` }} />
                  </div>
                  <span className="verdict-conf">{result.quality?.confidence}% confidence</span>
                </div>
              </div>
            </div>

            <div className="tabs-wrap">
              <div className="tabs" role="tablist">
                {TABS.map(t => (
                  <Tooltip key={t.id} text={ML_TOOLTIPS[t.label] || ""}>
                    <button className={`tab ${tab===t.id?"active":""}`} onClick={() => setTab(t.id)} role="tab">
                      {t.icon} {t.label}
                    </button>
                  </Tooltip>
                ))}
              </div>
            </div>

            <div className="tab-content" key={tab}>
              {tab==="summary" && (
                <div className="section">
                  <div className="section-header">
                    <div className="section-icon"><BookOpen size={15}/></div>
                    <div className="section-title-wrap"><h3>Executive Summary</h3><span className="section-sub">AI-generated abstract</span></div>
                    <CopyBtn text={result.summary}/>
                  </div>
                  <p className="summary-text">{result.summary}</p>
                  <div className="meta-pills">
                    <span className="mpill">🌐 {result.language?.toUpperCase()}</span>
                    <span className="mpill">📝 {wordCount.toLocaleString()} words</span>
                    <span className="mpill">⏱️ {readTime} min read</span>
                    <span className="mpill">💡 {result.key_concepts?.length} concepts</span>
                  </div>
                </div>
              )}
              {tab==="sections" && (
                <div>
                  <div className="section-header">
                    <div className="section-icon"><Layers size={15}/></div>
                    <div className="section-title-wrap"><h3>Structured Notes</h3><span className="section-sub">Organized by topic clusters</span></div>
                    <CopyBtn text={Object.entries(result.sections||{}).map(([k,v])=>`${k}:\n${v.join(". ")}`).join("\n\n")}/>
                  </div>
                  {Object.entries(result.sections||{}).map(([title,sentences],i) => (
                    <div key={title} className="topic-block">
                      <div className="topic-header">
                        <span className="topic-num">{String(i+1).padStart(2,'0')}</span>
                        <h4>{title}</h4>
                      </div>
                      <ul>{sentences.map((s,j) => <li key={j}>{s}</li>)}</ul>
                    </div>
                  ))}
                </div>
              )}
              {tab==="concepts" && (
                <div>
                  <div className="section-header">
                    <div className="section-icon"><Brain size={15}/></div>
                    <div className="section-title-wrap"><h3>Key Concepts</h3><span className="section-sub">Ranked by semantic importance</span></div>
                    <CopyBtn text={result.key_concepts?.join("\n")}/>
                  </div>
                  <div className="concepts-grid">
                    {result.key_concepts?.map((c,i) => (
                      <div key={i} className="concept-card" style={{ animationDelay:`${i*50}ms` }}>
                        <span className="concept-num">{String(i+1).padStart(2,'0')}</span>
                        <p>{c}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              {tab==="quiz" && (
                <div>
                  <div className="section-header">
                    <div className="section-icon"><HelpCircle size={15}/></div>
                    <div className="section-title-wrap"><h3>Knowledge Check</h3><span className="section-sub">{result.quiz?.length} questions · Auto-generated</span></div>
                  </div>
                  {result.quiz?.map((q,i) => (
                    <div key={i} className="quiz-card" style={{ animationDelay:`${i*60}ms` }}>
                      <div className="quiz-header">
                        <span className="q-badge">Q{String(i+1).padStart(2,'0')}</span>
                        <p className="q-text">{q.question}</p>
                      </div>
                      <div className="options">
                        {q.options?.map((opt,j) => (
                          <div key={j} className={`option ${j===q.answer?"correct":""}`}>
                            <span className="opt-letter">{String.fromCharCode(65+j)}</span>
                            <span className="opt-text">{opt}</span>
                            {j === q.answer && <CheckCircle2 size={14} className="opt-check"/>}
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
              {tab==="flashcards" && (
                <div>
                  <div className="section-header">
                    <div className="section-icon"><Zap size={15}/></div>
                    <div className="section-title-wrap"><h3>Flashcards</h3><span className="section-sub">Click any card to reveal the answer</span></div>
                  </div>
                  <div className="flashcard-grid">
                    {result.flashcards?.map((f,i) => (
                      <div key={i} className={`flashcard ${flipped[i]?"flipped":""}`}
                        onClick={() => setFlipped(x=>({...x,[i]:!x[i]}))}
                        style={{ animationDelay:`${i*60}ms` }}>
                        <div className="flashcard-inner">
                          <div className="flashcard-front">
                            <div className="fc-header">
                              <span className="fc-label">CONCEPT</span>
                              <span className="fc-num">{String(i+1).padStart(2,'0')}</span>
                            </div>
                            <p>{f.front}</p>
                            <span className="fc-hint">↻ Tap to reveal</span>
                          </div>
                          <div className="flashcard-back">
                            <div className="fc-header">
                              <span className="fc-label">ANSWER</span>
                              <span className="fc-num">{String(i+1).padStart(2,'0')}</span>
                            </div>
                            <p>{f.back}</p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              {tab==="mindmap" && (
                <div className="section">
                  <div className="section-header">
                    <div className="section-icon"><Network size={15}/></div>
                    <div className="section-title-wrap"><h3>Concept Map</h3><span className="section-sub">PCA visualization of semantic embeddings</span></div>
                    <Tooltip text="PCA reduces 384-dimensional Sentence-BERT embeddings to 2D. Similar concepts appear closer together.">
                      <span className="info-badge">i</span>
                    </Tooltip>
                  </div>
                  <p className="mindmap-desc">Each point represents one sentence. Concepts with similar meaning cluster together.</p>
                  <PCAChart data={result.pca_data}/>
                </div>
              )}
              {tab==="transcript" && (
                <div className="section">
                  <div className="section-header">
                    <div className="section-icon"><FileText size={15}/></div>
                    <div className="section-title-wrap"><h3>Full Transcript</h3><span className="section-sub">Generated by OpenAI Whisper</span></div>
                    <CopyBtn text={result.transcript}/>
                  </div>
                  <div className="transcript-text">
                    <TypeWriter text={result.transcript} speed={5}/>
                  </div>
                </div>
              )}
            </div>

            <button className="download-btn" onClick={() => {
              const c=`LECTRONOTES — STUDY NOTES\n${'='.repeat(60)}\n\nSUMMARY\n${'-'.repeat(60)}\n${result.summary}\n\nKEY CONCEPTS\n${'-'.repeat(60)}\n${result.key_concepts?.map((c,i)=>`${i+1}. ${c}`).join("\n")}\n\nSTRUCTURED NOTES\n${'-'.repeat(60)}\n${Object.entries(result.sections||{}).map(([k,v])=>`\n▸ ${k}\n${v.map(s=>`  • ${s}`).join("\n")}`).join("\n")}\n\nFULL TRANSCRIPT\n${'-'.repeat(60)}\n${result.transcript}`;
              const a=document.createElement("a");
              a.href=URL.createObjectURL(new Blob([c],{type:"text/plain"}));
              a.download="lectronotes-study-notes.txt"; a.click();
            }}>
              <Download size={15}/> Export as TXT
            </button>
          </div>
        )}
      </main>

      <footer className="footer">
        <div className="footer-inner">
          <div className="footer-brand"><Sparkles size={14}/><span>LectroNotes © {new Date().getFullYear()}</span></div>
          <div className="footer-meta">Built with neural networks · v2.0</div>
        </div>
      </footer>
    </div>
  );
}