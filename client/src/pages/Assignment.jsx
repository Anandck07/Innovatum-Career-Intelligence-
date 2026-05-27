import { useState } from "react";
import { assignmentQuestions } from "../data/mockData";
import Badge from "../components/ui/Badge";
import Button from "../components/ui/Button";

const DOMAINS = [
  { id: "frontend",  label: "Frontend",        icon: "🖥️",  langs: ["JavaScript", "TypeScript"] },
  { id: "backend",   label: "Backend",          icon: "⚙️",  langs: ["JavaScript", "Python", "Java"] },
  { id: "dsa",       label: "DSA",              icon: "🧩",  langs: ["JavaScript", "Python", "Java", "C++"] },
  { id: "database",  label: "Database / SQL",   icon: "🗄️",  langs: ["SQL"] },
  { id: "python",    label: "Python / ML",      icon: "🐍",  langs: ["Python"] },
  { id: "devops",    label: "DevOps / Cloud",   icon: "☁️",  langs: ["Bash", "Python"] },
];

const DIFF_COLOR = { Easy: "green", Medium: "yellow", Hard: "red" };

/* pick a random question matching domain + language */
const pickQuestion = (domainId, lang) => {
  const pool = assignmentQuestions.filter(
    (q) => q.domain === domainId && q.languages.includes(lang)
  );
  if (!pool.length) return null;
  return pool[Math.floor(Math.random() * pool.length)];
};

/* ── Step indicator ── */
const Steps = ({ step }) => (
  <div className="flex items-center gap-2 mb-8">
    {["Domain", "Language", "Solve"].map((s, i) => (
      <div key={s} className="flex items-center gap-2">
        <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition-colors ${
          step > i ? "bg-primary text-white" :
          step === i ? "bg-primary/20 text-primary border-2 border-primary" :
          "bg-gray-100 dark:bg-gray-800 text-gray-400"
        }`}>{step > i ? "✓" : i + 1}</div>
        <span className={`text-sm font-medium hidden sm:inline ${step === i ? "text-gray-900 dark:text-white" : "text-gray-400"}`}>{s}</span>
        {i < 2 && <span className="text-gray-300 dark:text-gray-700 mx-1">›</span>}
      </div>
    ))}
  </div>
);

/* ── Result screen ── */
const ResultScreen = ({ question, code, onRetry, onNew }) => {
  const hasCode = code.trim().length > 10;
  const score = hasCode ? Math.floor(Math.random() * 31) + 65 : 20; // mock score
  const pass = score >= 60;

  return (
    <div className="max-w-xl mx-auto text-center space-y-6 animate-fade-up">
      <div className={`w-20 h-20 rounded-full flex items-center justify-center text-4xl mx-auto ${pass ? "bg-green-100 dark:bg-green-900/30" : "bg-red-100 dark:bg-red-900/30"}`}>
        {pass ? "🎉" : "😓"}
      </div>
      <div>
        <p className="text-3xl font-bold text-gray-900 dark:text-white">{score}%</p>
        <p className={`text-sm font-medium mt-1 ${pass ? "text-green-600 dark:text-green-400" : "text-red-500"}`}>
          {pass ? "Great job! Assignment passed." : "Keep practicing — you'll get there!"}
        </p>
      </div>
      <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4 text-left space-y-2">
        <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">Your submission</p>
        <pre className="text-xs text-gray-700 dark:text-gray-300 whitespace-pre-wrap font-mono bg-gray-50 dark:bg-gray-800 rounded-lg p-3 max-h-40 overflow-y-auto">
          {code.trim() || "(empty)"}
        </pre>
      </div>
      <div className="flex gap-3 justify-center">
        <Button variant="secondary" onClick={onRetry}>↩ Retry Same</Button>
        <Button onClick={onNew}>🎲 New Question</Button>
      </div>
    </div>
  );
};

/* ── Main ── */
const Assignment = () => {
  const [step, setStep] = useState(0);          // 0 domain | 1 lang | 2 solve | 3 result
  const [domain, setDomain] = useState(null);
  const [lang, setLang] = useState(null);
  const [question, setQuestion] = useState(null);
  const [code, setCode] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const card = "bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl";

  const handleDomain = (d) => { setDomain(d); setStep(1); };

  const handleLang = (l) => {
    const q = pickQuestion(domain.id, l);
    if (!q) return alert("No questions available for this combination yet.");
    setLang(l);
    setQuestion(q);
    setCode(q.starterCode?.[l.toLowerCase()] || "");
    setStep(2);
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    await new Promise((r) => setTimeout(r, 900)); // simulate grading
    setSubmitting(false);
    setStep(3);
  };

  const handleNew = () => {
    const q = pickQuestion(domain.id, lang);
    if (!q) return alert("No more questions available.");
    setQuestion(q);
    setCode(q.starterCode?.[lang.toLowerCase()] || "");
    setStep(2);
  };

  const handleRetry = () => {
    setCode(question.starterCode?.[lang.toLowerCase()] || "");
    setStep(2);
  };

  const reset = () => { setStep(0); setDomain(null); setLang(null); setQuestion(null); setCode(""); };

  return (
    <section className="animate-fade-up max-w-3xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">📋 Assignments</h1>
        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
          Pick a domain and language — get a real coding question to solve.
        </p>
      </div>

      <Steps step={Math.min(step, 2)} />

      {/* ── Step 0: Domain ── */}
      {step === 0 && (
        <div>
          <p className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-4">Choose your domain</p>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {DOMAINS.map((d) => (
              <button
                key={d.id}
                onClick={() => handleDomain(d)}
                className={`${card} p-5 text-left hover:border-primary dark:hover:border-primary transition-colors group`}
              >
                <span className="text-3xl">{d.icon}</span>
                <p className="mt-2 font-semibold text-sm text-gray-900 dark:text-white group-hover:text-primary">{d.label}</p>
                <p className="text-xs text-gray-400 mt-0.5">{d.langs.join(", ")}</p>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* ── Step 1: Language ── */}
      {step === 1 && domain && (
        <div>
          <button onClick={() => setStep(0)} className="text-sm text-primary hover:underline mb-4 block">← Back</button>
          <p className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-4">
            {domain.icon} {domain.label} — choose a language
          </p>
          <div className="flex flex-wrap gap-3">
            {domain.langs.map((l) => (
              <button
                key={l}
                onClick={() => handleLang(l)}
                className={`${card} px-6 py-4 font-semibold text-sm text-gray-900 dark:text-white hover:border-primary dark:hover:border-primary hover:text-primary transition-colors`}
              >
                {l}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* ── Step 2: Solve ── */}
      {step === 2 && question && (
        <div className="space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <button onClick={() => setStep(1)} className="text-sm text-primary hover:underline">← Back</button>
            <div className="flex gap-2 flex-wrap">
              <Badge color={DIFF_COLOR[question.difficulty]}>{question.difficulty}</Badge>
              <Badge>{domain.label}</Badge>
              <Badge>{lang}</Badge>
            </div>
          </div>

          {/* Question card */}
          <div className={`${card} p-5 space-y-3`}>
            <h2 className="text-lg font-bold text-gray-900 dark:text-white">{question.title}</h2>
            <p className="text-sm text-gray-600 dark:text-gray-300 whitespace-pre-line">{question.description}</p>
            {question.examples?.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">Examples</p>
                {question.examples.map((ex, i) => (
                  <div key={i} className="bg-gray-50 dark:bg-gray-800 rounded-lg p-3 text-xs font-mono space-y-1">
                    <p><span className="text-gray-400">Input:</span> {ex.input}</p>
                    <p><span className="text-gray-400">Output:</span> {ex.output}</p>
                    {ex.note && <p className="text-gray-400 italic">{ex.note}</p>}
                  </div>
                ))}
              </div>
            )}
            {question.constraints && (
              <div>
                <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-1">Constraints</p>
                <ul className="text-xs text-gray-500 dark:text-gray-400 list-disc list-inside space-y-0.5">
                  {question.constraints.map((c, i) => <li key={i}>{c}</li>)}
                </ul>
              </div>
            )}
          </div>

          {/* Code editor */}
          <div className={`${card} overflow-hidden`}>
            <div className="flex items-center justify-between px-4 py-2 border-b border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-800/60">
              <span className="text-xs font-medium text-gray-500 dark:text-gray-400">✏️ Your Solution — {lang}</span>
              <button
                onClick={() => setCode(question.starterCode?.[lang.toLowerCase()] || "")}
                className="text-xs text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
              >
                Reset
              </button>
            </div>
            <textarea
              value={code}
              onChange={(e) => setCode(e.target.value)}
              spellCheck={false}
              rows={14}
              className="w-full px-4 py-3 text-sm font-mono bg-white dark:bg-gray-900 text-gray-900 dark:text-white focus:outline-none resize-y"
              placeholder="Write your solution here…"
            />
          </div>

          <div className="flex gap-3 justify-end">
            <Button variant="secondary" onClick={handleNew}>🎲 New Question</Button>
            <Button onClick={handleSubmit} disabled={submitting}>
              {submitting ? "Grading…" : "Submit ✓"}
            </Button>
          </div>
        </div>
      )}

      {/* ── Step 3: Result ── */}
      {step === 3 && (
        <ResultScreen question={question} code={code} onRetry={handleRetry} onNew={handleNew} />
      )}

      {step > 0 && step < 3 && (
        <button onClick={reset} className="mt-6 text-xs text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 block">
          ↺ Start over
        </button>
      )}
    </section>
  );
};

export default Assignment;
