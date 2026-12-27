import React, { useState, useEffect, useRef } from "react";
import {
  Sparkles,
  Bot,
  Search,
  Mic,
  Volume2,
  X,
  Send,
  ArrowUpRight,
  BriefcaseBusiness,
  ScanText,
  Code2,
  Languages,
  Download,
  UserRound,
  Copy,
  ChevronRight,
  LoaderCircle,
  ArrowRight,
  ExternalLink,
} from "lucide-react";
import { features } from "./config.js";
import { api } from "../api.js";
import QRCode from "qrcode";
import {
  ask,
  rankedProjects,
  allSkills,
  matchJob,
  searchLocal,
  semanticSearch,
  readImage,
  translate,
  track,
  publicKeys,
} from "./engine.js";
import { fileUrl } from "../components/DocumentViewer.jsx";
const examples = [
  "What is your experience?",
  "Show technical skills",
  "Tell me about your projects",
  "How can I contact you?",
];
const scroll = (id) =>
  document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
const enabled = (d, k) => d.ai.enabled && d.ai.features[k];
const textDownload = (name, text, mime = "text/plain") => {
  const u = URL.createObjectURL(new Blob([text], { type: mime }));
  let a = document.createElement("a");
  a.href = u;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(u), 1000);
};
function CopyText({ text }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      className="studio-mini"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setCopied(true);
        } catch {
          setCopied(false);
        }
      }}
    >
      <Copy size={14} />
      {copied ? "Copied" : "Copy"}
    </button>
  );
}
function Speech({ onText, lang }) {
  const [state, setState] = useState("");
  const rec = useRef(null);
  useEffect(() => () => rec.current?.abort(), []);
  return (
    <div className="speech-controls">
      <button
        className="studio-mini"
        onClick={() => {
          const S = window.SpeechRecognition || window.webkitSpeechRecognition;
          if (!S) {
            setState("Voice input is not supported in this browser.");
            return;
          }
          if (rec.current) {
            rec.current.stop();
            return;
          }
          const r = new S();
          rec.current = r;
          r.lang = lang === "hi" ? "hi-IN" : "en-IN";
          r.onstart = () => setState("Listening…");
          r.onresult = (e) => {
            onText(e.results[0][0].transcript);
            setState("");
          };
          r.onerror = () =>
            setState("Microphone unavailable or permission denied.");
          r.onend = () => {
            rec.current = null;
            setState((s) => (s === "Listening…" ? "" : s));
          };
          try {
            r.start();
          } catch {
            rec.current = null;
            setState("Could not start microphone.");
          }
        }}
      >
        <Mic size={16} /> Speak
      </button>
      {state && <small role="status">{state}</small>}
    </div>
  );
}
export function ChatAssistant({ data: d }) {
  const [open, setOpen] = useState(false),
    [input, setInput] = useState(""),
    [lang, setLang] = useState(d.ai.language),
    [messages, setMessages] = useState([]),
    [consent, setConsent] = useState(false);
  const end = useRef(null);
  useEffect(() => {
    setLang(d.ai.language);
    if (d.ai.initialOpen) setOpen(true);
  }, [d.ai.language, d.ai.initialOpen]);
  useEffect(() => {
    if (open) end.current?.scrollIntoView({ block: "nearest" });
  }, [messages, open]);
  useEffect(() => {
    if (!open) return;
    const f = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", f);
    return () => window.removeEventListener("keydown", f);
  }, [open]);
  if (!enabled(d, "twin")) return null;
  const send = (q) => {
    q = q.trim().slice(0, 700);
    if (!q) return;
    const a = ask(d, q, lang);
    setMessages((m) => [
      ...m.slice(-38),
      { role: "user", text: q },
      { role: "assistant", ...a },
    ]);
    setInput("");
    track(d, "assistant");
    if (
      d.ai.chatLogging &&
      consent &&
      !new URLSearchParams(location.search).has("studioPreview")
    )
      api("/chatlog", {
        method: "POST",
        body: JSON.stringify({
          question: q,
          answer: a.text.slice(0, 4000),
          consent: true,
        }),
      }).catch(() => {});
  };
  const speak = (t) => {
    if (!window.speechSynthesis) return;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(t);
    u.lang = lang === "hi" ? "hi-IN" : "en-IN";
    speechSynthesis.speak(u);
  };
  return (
    <aside className="chat-widget">
      {open && (
        <section className="chat-box" aria-label={d.ai.assistant}>
          <header>
            <span className="chat-avatar">
              {d.ai.avatar ? (
                <img src={d.ai.avatar} alt="" />
              ) : (
                <Bot size={24} />
              )}
            </span>
            <div>
              <strong>{d.ai.assistant}</strong>
              <small>Portfolio knowledge assistant</small>
            </div>
            <button
              className="studio-icon"
              aria-label="Close chat"
              onClick={() => setOpen(false)}
            >
              <X />
            </button>
          </header>
          <div className="chat-messages" aria-live="polite">
            <div className="chat-bubble assistant">{d.ai.welcome}</div>
            {!messages.length && (
              <div className="chat-prompts">
                {examples.map((q) => (
                  <button key={q} onClick={() => send(q)}>
                    {q}
                  </button>
                ))}
              </div>
            )}
            {messages.map((m, i) => (
              <div className={"chat-bubble " + m.role} key={i}>
                {m.text}
                {m.role === "assistant" && (
                  <div className="chat-links">
                    {m.section &&
                      d.appearance.sections.some(
                        (s) => s.id === m.section && s.visible,
                      ) && (
                        <button
                          onClick={() => {
                            scroll(m.section);
                            setOpen(false);
                          }}
                        >
                          View section <ArrowUpRight size={13} />
                        </button>
                      )}
                    {enabled(d, "voice") && (
                      <button
                        onClick={() => speak(m.text)}
                        aria-label="Read response aloud"
                      >
                        <Volume2 size={15} />
                      </button>
                    )}
                  </div>
                )}
              </div>
            ))}
            <div ref={end} />
          </div>
          <div className="chat-bar">
            <select
              aria-label="Assistant language"
              value={lang}
              onChange={(e) => setLang(e.target.value)}
            >
              <option value="en">English</option>
              <option value="hi">हिन्दी</option>
            </select>
            {enabled(d, "voice") && <Speech onText={setInput} lang={lang} />}
            <button className="studio-mini" onClick={() => setMessages([])}>
              Clear
            </button>
          </div>
          <form
            className="chat-form"
            onSubmit={(e) => {
              e.preventDefault();
              send(input);
            }}
          >
            <input
              maxLength={700}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about my work…"
              aria-label="Your question"
            />
            <button
              aria-label="Send question"
              className="studio-send"
              disabled={!input.trim()}
            >
              <Send size={18} />
            </button>
          </form>
          {d.ai.chatLogging && (
            <label className="chat-consent">
              <input
                type="checkbox"
                checked={consent}
                onChange={(e) => setConsent(e.target.checked)}
              />{" "}
              Share this chat with the portfolio owner for up to 14 days. Do not
              enter sensitive information.
            </label>
          )}
          <small className="chat-foot">
            Answers use published portfolio data.{" "}
            {consent ? "Sharing enabled." : "Chat stays in this tab."}
          </small>
        </section>
      )}
      <button
        className="chat-launch"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
      >
        <span>{open ? <X size={21} /> : <Bot size={23} />}</span>
        <b>{open ? "Close" : d.ai.assistant}</b>
        <Sparkles size={16} />
      </button>
    </aside>
  );
}
const tools = [
  [
    "match",
    "Recruiter match",
    "Compare job requirements against my published skills.",
    BriefcaseBusiness,
  ],
  [
    "search",
    "Smart search",
    "Find relevant projects, skills and sections.",
    Search,
  ],
  [
    "project",
    "Project explorer",
    "Explore project features and technology.",
    Code2,
  ],
  [
    "resume",
    "Resume assistant",
    "View credentials and ask resume-related questions.",
    UserRound,
  ],
  [
    "recommend",
    "Project recommendations",
    "Find work related to your business or tech requirements.",
    Sparkles,
  ],
  ["skill", "Skill analyzer", "See the overlap with a technology list.", Code2],
  [
    "translate",
    "Translate text",
    "On-device translation when the browser supports it.",
    Languages,
  ],
  [
    "service",
    "Service assistant",
    "Discover available development services.",
    BriefcaseBusiness,
  ],
  [
    "estimate",
    "Project estimator",
    "Calculate a rough development estimate.",
    BriefcaseBusiness,
  ],
  [
    "ocr",
    "Certificate reader",
    "Read text from a local certificate image.",
    ScanText,
  ],
  ["faq", "FAQ assistant", "Get answers using published data.", Bot],
  ["guide", "Site guide", "Navigate directly to relevant content.", Search],
  ["code", "Code explorer", "Learn from published code samples.", Code2],
  [
    "voice",
    "Voice assistant",
    "Ask using a supported microphone and hear the answer.",
    Mic,
  ],
  [
    "twin",
    "Ask Chirag",
    "Ask the portfolio assistant about skills or experience.",
    Bot,
  ],
];
function Tool({ kind, d }) {
  const [input, setInput] = useState(""),
    [result, setResult] = useState(null),
    [loading, setLoading] = useState(false),
    [error, setError] = useState(""),
    [file, setFile] = useState(null),
    [lang, setLang] = useState("en"),
    [hours, setHours] = useState(20),
    [complexity, setComplexity] = useState(1),
    [semantic, setSemantic] = useState(false),
    [status, setStatus] = useState("");
  const run = async (e) => {
    e?.preventDefault();
    setError("");
    setResult(null);
    setLoading(true);
    try {
      let r;
      switch (kind) {
        case "match":
        case "skill":
          r = { match: matchJob(d, input) };
          track(d, "match");
          break;
        case "search":
          r = {
            entries: semantic
              ? await semanticSearch(d, input, setStatus)
              : searchLocal(d, input),
          };
          break;
        case "project":
        case "recommend":
          r = { projects: rankedProjects(d, input) };
          break;
        case "guide":
          r = {
            entries: searchLocal(d, input).filter((x) =>
              d.appearance.sections.some(
                (s) => s.id === x.section && s.visible,
              ),
            ),
          };
          break;
        case "resume":
        case "faq":
        case "twin":
        case "voice":
          r = { text: ask(d, input, lang).text };
          track(d, "assistant");
          break;
        case "translate":
          r = {
            text: await translate(
              input,
              lang === "en" ? "en" : "hi",
              lang === "en" ? "hi" : "en",
            ),
          };
          break;
        case "service": {
          const matches = d.extras.services.filter((s) =>
            s
              .toLowerCase()
              .split(/\W+/)
              .some((w) => w.length > 2 && input.toLowerCase().includes(w)),
          );
          r = {
            text:
              (matches.length ? matches : d.extras.services).join("\n") +
              "\n\nContact " +
              d.profile.name +
              " to confirm requirements and availability.",
          };
          break;
        }
        case "estimate":
          r = {
            text:
              "Estimated development: " +
              Math.round(hours * complexity) +
              " hours\nIndicative cost: ₹" +
              Math.round(hours * complexity * d.ai.hourlyRate).toLocaleString(
                "en-IN",
              ) +
              "\nBased on ₹" +
              d.ai.hourlyRate +
              "/hour. Not a binding quotation; final scope and timeline need discussion.",
          };
          break;
        case "ocr":
          r = {
            text: await readImage(
              file,
              lang === "en" ? "eng" : "hin",
              setStatus,
            ),
          };
          break;
        case "code":
          r = {
            samples: d.extras.codeSamples.filter(
              (x) =>
                !input ||
                [x.title, x.language, x.explanation]
                  .join(" ")
                  .toLowerCase()
                  .includes(input.toLowerCase()),
            ),
          };
          break;
      }
      setResult(r);
    } catch (err) {
      setError(err.message || "Tool unavailable. Try again.");
    } finally {
      setLoading(false);
      setStatus("");
    }
  };
  const noInput = ["ocr", "estimate"].includes(kind);
  const optional = ["project", "recommend", "code", "service"].includes(kind);
  return (
    <form onSubmit={run} className="studio-tool-form">
      <div className="tool-head">
        <strong>{tools.find((t) => t[0] === kind)?.[1]}</strong>
        <p>{tools.find((t) => t[0] === kind)?.[2]}</p>
      </div>
      {!noInput && (
        <textarea
          aria-label="Tool input"
          rows={kind === "match" ? 5 : 3}
          maxLength={12000}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={
            kind === "match"
              ? "Paste job description (skills and requirements)…"
              : kind === "skill"
                ? "React, Node.js, MongoDB, Docker…"
                : kind === "translate"
                  ? "Enter text to translate…"
                  : kind === "code"
                    ? "Filter by title or language (optional)"
                    : kind === "search"
                      ? "e.g. MongoDB project or internship"
                      : optional
                        ? "Enter requirements or leave empty to browse"
                        : "Ask a question…"
          }
        />
      )}
      {kind === "resume" && d.resume?.file && (
        <a
          className="studio-mini"
          href={fileUrl(d.resume.file, "download")}
          download
          onClick={() => track(d, "resume")}
        >
          <Download size={15} /> Download published resume
        </a>
      )}
      {kind === "search" && (
        <label className="studio-check">
          <input
            type="checkbox"
            checked={semantic}
            onChange={(e) => setSemantic(e.target.checked)}
          />{" "}
          Optional semantic ML model (downloads model files to browser)
        </label>
      )}
      {kind === "estimate" && (
        <div className="studio-form-grid">
          <label>
            Base hours
            <input
              type="number"
              min="1"
              max="1000"
              value={hours}
              onChange={(e) =>
                setHours(
                  Math.max(1, Math.min(1000, Number(e.target.value) || 1)),
                )
              }
            />
          </label>
          <label>
            Complexity
            <select
              value={complexity}
              onChange={(e) => setComplexity(Number(e.target.value))}
            >
              <option value="1">Basic ×1</option>
              <option value="1.5">Standard ×1.5</option>
              <option value="2">Complex ×2</option>
            </select>
          </label>
        </div>
      )}
      {kind === "ocr" && (
        <>
          <input
            type="file"
            accept="image/*"
            onChange={(e) => setFile(e.target.files[0])}
          />
          <small>
            OCR downloads a free language model. The image is processed on your
            device; do not upload private IDs.
          </small>
        </>
      )}
      {["translate", "voice", "ocr", "faq", "twin"].includes(kind) && (
        <label className="studio-check">
          <span>{kind === "translate" ? "Translate from" : "Language"}</span>
          <select value={lang} onChange={(e) => setLang(e.target.value)}>
            <option value="en">English</option>
            <option value="hi">Hindi</option>
          </select>
        </label>
      )}
      {kind === "voice" && <Speech onText={setInput} lang={lang} />}
      <button
        className="studio-action"
        disabled={
          loading ||
          (!noInput && !optional && !input.trim()) ||
          (kind === "ocr" && !file)
        }
      >
        {loading ? (
          <LoaderCircle className="spin" size={17} />
        ) : (
          <Sparkles size={17} />
        )}{" "}
        {loading ? status || "Processing…" : "Run tool"}
      </button>
      {error && (
        <p className="studio-error" role="alert">
          {error}
        </p>
      )}
      {result && (
        <div className="studio-result" aria-live="polite">
          {result.match && (
            <>
              <span className="match-score">
                {result.match.score === null ? "—" : result.match.score + "%"}
              </span>
              <small>
                Recognized skill overlap only, not a hiring/ATS prediction.
              </small>
              <div className="meter">
                <i style={{ width: (result.match.score || 0) + "%" }} />
              </div>
              <strong>Matched</strong>
              <div className="chips">
                {result.match.matched.map((x) => (
                  <span key={x}>{x}</span>
                ))}
              </div>
              <strong>Not found in portfolio</strong>
              <div className="chips">
                {result.match.missing.map((x) => (
                  <span key={x}>{x}</span>
                ))}
              </div>
              {!result.match.requested.length && (
                <p>
                  No recognized technical skill. Paste more specific
                  requirements.
                </p>
              )}
            </>
          )}
          {result.text !== undefined && (
            <>
              <pre>{result.text || "No text found."}</pre>
              <div className="studio-result-actions">
                <CopyText text={result.text} />
                {kind === "voice" && window.speechSynthesis && (
                  <button
                    className="studio-mini"
                    onClick={() => {
                      const u = new SpeechSynthesisUtterance(result.text);
                      u.lang = lang === "hi" ? "hi-IN" : "en-IN";
                      speechSynthesis.speak(u);
                    }}
                  >
                    <Volume2 size={15} /> Listen
                  </button>
                )}
              </div>
            </>
          )}
          {result.entries &&
            (!result.entries.length ? (
              <p>No matching content found.</p>
            ) : (
              result.entries.map((x, i) => (
                <article key={i}>
                  <strong>{x.title}</strong>
                  <p>{x.text}</p>
                  {d.appearance.sections.some(
                    (s) => s.id === x.section && s.visible,
                  ) && (
                    <button
                      className="studio-mini"
                      onClick={() => scroll(x.section)}
                    >
                      Go to section <ArrowUpRight size={14} />
                    </button>
                  )}
                </article>
              ))
            ))}
          {result.projects &&
            (!result.projects.length ? (
              <p>No related projects found.</p>
            ) : (
              result.projects.map((p) => (
                <article key={p.id}>
                  <strong>{p.title}</strong>
                  <p>{p.description}</p>
                  <div className="chips">
                    {p.tags?.map((t) => (
                      <span key={t}>{t}</span>
                    ))}
                  </div>
                  {p.github && (
                    <a
                      className="studio-mini"
                      target="_blank"
                      rel="noreferrer"
                      href={p.github}
                    >
                      Code <ExternalLink size={14} />
                    </a>
                  )}
                </article>
              ))
            ))}
          {result.samples &&
            (!result.samples.length ? (
              <p>
                No matching public code sample. Add one via Admin → Publishing.
              </p>
            ) : (
              result.samples.map((s, i) => (
                <article key={i}>
                  <strong>
                    {s.title} ({s.language})
                  </strong>
                  <pre>{s.code}</pre>
                  <p>
                    {s.explanation ||
                      "Review the code and its language syntax."}
                  </p>
                  <CopyText text={s.code} />
                </article>
              ))
            ))}
        </div>
      )}
    </form>
  );
}
export function PublicStudio({ data: d }) {
  const available = tools.filter((t) => enabled(d, t[0]));
  const [selected, setSelected] = useState("match");
  const kind = available.some((t) => t[0] === selected)
    ? selected
    : available[0]?.[0];
  const [hr, setHr] = useState(false),
    [repo, setRepo] = useState(null),
    [repoError, setRepoError] = useState(""),
    [qr, setQr] = useState("");
  useEffect(() => {
    if (d.extras.card)
      QRCode.toDataURL(location.origin, { width: 220, margin: 2 })
        .then(setQr)
        .catch(() => {});
  }, [d.extras.card]);
  useEffect(() => {
    const fn = () => {
      setHr(true);
      setSelected("match");
    };
    window.addEventListener("studio-recruiter", fn);
    return () => window.removeEventListener("studio-recruiter", fn);
  }, []);
  async function loadRepos() {
    setRepoError("");
    setRepo(null);
    try {
      const user = new URL(d.profile.github).pathname
        .split("/")
        .filter(Boolean)[0];
      if (!/^[a-zA-Z0-9-]+$/.test(user)) throw Error("Invalid GitHub profile.");
      const res = await fetch(
        "https://api.github.com/users/" +
          user +
          "/repos?sort=updated&per_page=6",
      );
      if (!res.ok)
        throw Error("GitHub public API unavailable or rate limited.");
      setRepo(await res.json());
    } catch (e) {
      setRepoError(e.message);
    }
  }
  const vcard = () => {
    const esc = (v) =>
      String(v)
        .replace(/[\r\n]/g, " ")
        .replace(/[\\;,]/g, "\\$&");
    const p = d.profile;
    textDownload(
      "chirag-contact.vcf",
      [
        "BEGIN:VCARD",
        "VERSION:3.0",
        "FN:" + esc(p.name),
        "TITLE:" + esc(p.role),
        "TEL:" + esc(p.phone),
        "EMAIL:" + esc(p.email),
        "URL:" + esc(location.origin),
        "END:VCARD",
      ].join("\r\n"),
      "text/vcard",
    );
  };
  return (
    <section id="studio" className="section container studio-section">
      <div className="studio-section-heading">
        <div>
          <span className="studio-kicker">
            <Sparkles size={16} /> INTERACTIVE PORTFOLIO
          </span>
          <h2>
            Explore my work<span>.</span>
          </h2>
          <p>Find the right project, compare skills, or connect with me.</p>
        </div>
        {d.extras.hr && (
          <button className="studio-action" onClick={() => setHr(!hr)}>
            <UserRound size={17} />
            {hr ? "Close recruiter view" : "Recruiter mode"}
          </button>
        )}
      </div>
      {hr && d.extras.hr && (
        <div className="recruiter-view">
          <div>
            <small>PROFILE</small>
            <h3>{d.profile.name}</h3>
            <p>
              {d.profile.role} · {d.profile.location}
            </p>
            <p>{d.experience.description}</p>
          </div>
          <div>
            <small>AVAILABLE SKILLS</small>
            <div className="chips">
              {allSkills(d)
                .slice(0, 20)
                .map((x) => (
                  <span key={x}>{x}</span>
                ))}
            </div>
          </div>
          <div>
            <a
              className="studio-action"
              href={"mailto:" + d.profile.email}
              onClick={() => track(d, "contact")}
            >
              Contact candidate <ArrowUpRight size={16} />
            </a>
            {d.resume?.file && (
              <a
                className="studio-mini"
                href={fileUrl(d.resume.file, "download")}
                download
                onClick={() => track(d, "resume")}
              >
                <Download size={15} /> Resume PDF
              </a>
            )}
          </div>
        </div>
      )}
      {available.length > 0 && (
        <div className="studio-workbench">
          <div className="studio-tool-nav">
            {available.map(([id, label, desc, Icon]) => (
              <button
                key={id}
                className={kind === id ? "active" : ""}
                onClick={() => setSelected(id)}
              >
                <Icon size={18} />
                {label}
                <ChevronRight size={15} />
              </button>
            ))}
          </div>
          <Tool key={kind} kind={kind} d={d} />
        </div>
      )}
      <div className="studio-extras">
        {d.extras.skillmap && (
          <article>
            <span className="studio-kicker">SKILL MAP</span>
            <h3>Skills in action</h3>
            {Object.entries(d.skills).map(([k, list]) => (
              <details key={k}>
                <summary>
                  {k} <b>{list.length}</b>
                </summary>
                {list.map((s) => (
                  <div key={s} className="skill-map-row">
                    <span>{s}</span>
                    <small>
                      {rankedProjects(d, s)
                        .map((p) => p.title)
                        .join(", ") || "Listed skill"}
                    </small>
                  </div>
                ))}
              </details>
            ))}
          </article>
        )}
        {d.extras.card && (
          <article>
            <span className="studio-kicker">CONTACT CARD</span>
            <h3>{d.profile.name}</h3>
            <p>
              {d.profile.role}
              <br />
              {d.profile.location}
            </p>
            <button className="studio-mini" onClick={vcard}>
              <Download size={15} /> Save contact (.vcf)
            </button>
            <CopyText text={location.origin} />
            {qr && (
              <div className="studio-qr">
                <img src={qr} alt="QR code linking to the portfolio" />
                <a
                  className="studio-mini"
                  href={qr}
                  download="portfolio-qr.png"
                >
                  <Download size={14} /> Download QR
                </a>
              </div>
            )}
          </article>
        )}
        {d.extras.github && (
          <article>
            <span className="studio-kicker">GITHUB</span>
            <h3>My repositories</h3>
            <a
              className="studio-mini"
              href={d.profile.github}
              target="_blank"
              rel="noreferrer"
            >
              Open profile <ExternalLink size={14} />
            </a>
            <button className="studio-mini" onClick={loadRepos}>
              Load recent public repos
            </button>
            {repoError && <p>{repoError}</p>}
            {Array.isArray(repo) &&
              repo.map((r) => (
                <a
                  className="repo-link"
                  key={r.id}
                  href={r.html_url}
                  target="_blank"
                  rel="noreferrer"
                >
                  {r.name} <span>★ {r.stargazers_count}</span>
                </a>
              ))}
          </article>
        )}
      </div>
    </section>
  );
}
export function Articles({ data: d }) {
  return (
    <section id="blog" className="section container">
      <div className="studio-section-heading">
        <div>
          <span className="studio-kicker">ARTICLES</span>
          <h2>
            Notes on building software<span>.</span>
          </h2>
        </div>
      </div>
      <div className="studio-extras">
        {d.extras.blogs
          .filter((b) => b.published)
          .map((b) => (
            <article key={b.id}>
              <h3>{b.title}</h3>
              <pre>{b.body}</pre>
            </article>
          ))}
      </div>
    </section>
  );
}

export function ContactInquiry({ data: d }) {
  const [value, setValue] = useState({
      name: "",
      email: "",
      message: "",
      consent: false,
    }),
    [busy, setBusy] = useState(false),
    [status, setStatus] = useState("");
  const field = (k, v) => setValue((prev) => ({ ...prev, [k]: v }));
  if (!d.extras.inbox) return null;
  return (
    <form
      className="studio-inquiry"
      onSubmit={async (e) => {
        e.preventDefault();
        if (new URLSearchParams(location.search).has("studioPreview")) {
          setStatus("Draft preview — messages are not sent.");
          return;
        }
        setBusy(true);
        setStatus("");
        try {
          await api("/inquiry", {
            method: "POST",
            body: JSON.stringify(value),
          });
          track(d, "contact");
          setStatus("Message sent successfully.");
          setValue({ name: "", email: "", message: "", consent: false });
        } catch (e) {
          setStatus(e.message);
        } finally {
          setBusy(false);
        }
      }}
    >
      <h3>Send an inquiry</h3>
      <div className="studio-form-grid">
        <label>
          Name
          <input
            required
            maxLength={100}
            value={value.name}
            onChange={(e) => field("name", e.target.value)}
          />
        </label>
        <label>
          Email
          <input
            type="email"
            required
            maxLength={200}
            value={value.email}
            onChange={(e) => field("email", e.target.value)}
          />
        </label>
      </div>
      <label>
        Message
        <textarea
          required
          maxLength={2000}
          rows={4}
          value={value.message}
          onChange={(e) => field("message", e.target.value)}
        />
      </label>
      <label className="studio-check">
        <input
          type="checkbox"
          required
          checked={value.consent}
          onChange={(e) => field("consent", e.target.checked)}
        />{" "}
        I agree to share my contact details and message with the portfolio owner
        to respond to my inquiry.
      </label>
      <button className="studio-action" disabled={busy}>
        {busy ? "Sending…" : "Send message"} <Send size={16} />
      </button>
      {status && <p role="status">{status}</p>}
    </form>
  );
}
