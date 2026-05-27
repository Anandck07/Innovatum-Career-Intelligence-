import { useState, useEffect, useRef, useCallback } from "react";
import { Link } from "react-router-dom";
import { supabase } from "../services/supabase";
import "./Home.css";

function useCounter(target, duration, active) {
  const [val, setVal] = useState(0);
  useEffect(() => {
    if (!active) return;
    let start = null;
    const tick = (ts) => {
      if (!start) start = ts;
      const p = Math.min((ts - start) / duration, 1);
      setVal(Math.floor(p * target));
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }, [active, target, duration]);
  return val;
}

function useReveal(threshold) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const obs = new IntersectionObserver(
      ([e]) => { if (e.isIntersecting) { setVisible(true); obs.disconnect(); } },
      { threshold: threshold || 0.15 }
    );
    if (ref.current) obs.observe(ref.current);
    return () => obs.disconnect();
  }, [threshold]);
  return [ref, visible];
}

const HEADLINES = [
  "Faster Hiring Decisions",
  "Smarter Skill Assessments",
  "Better Learning Outcomes",
  "Confident Career Moves",
];

function useTyping(words) {
  const [display, setDisplay] = useState("");
  const [wordIdx, setWordIdx] = useState(0);
  const [charIdx, setCharIdx] = useState(0);
  const [deleting, setDeleting] = useState(false);
  useEffect(() => {
    const word = words[wordIdx];
    const delay = deleting ? 40 : charIdx === word.length ? 1800 : 80;
    const t = setTimeout(() => {
      if (!deleting && charIdx < word.length) {
        setDisplay(word.slice(0, charIdx + 1));
        setCharIdx((c) => c + 1);
      } else if (!deleting && charIdx === word.length) {
        setDeleting(true);
      } else if (deleting && charIdx > 0) {
        setDisplay(word.slice(0, charIdx - 1));
        setCharIdx((c) => c - 1);
      } else {
        setDeleting(false);
        setWordIdx((i) => (i + 1) % words.length);
      }
    }, delay);
    return () => clearTimeout(t);
  }, [charIdx, deleting, wordIdx, words]);
  return display;
}

const FEATURES = [
  { icon: "🛡️", title: "AI Proctoring", desc: "Tamper-proof sessions with real-time face and tab monitoring.", color: "#6366f1" },
  { icon: "⚡", title: "Instant Evaluation", desc: "Auto-graded results the moment a candidate hits submit.", color: "#f59e0b" },
  { icon: "📊", title: "Smart Analytics", desc: "Rank candidates, spot skill gaps, export to your ATS.", color: "#10b981" },
  { icon: "🎓", title: "Certificates", desc: "Auto-generated PDF certificates on course completion.", color: "#0ea5e9" },
  { icon: "🤖", title: "AI Study Assistant", desc: "24/7 AI tutor answers learner questions in real time.", color: "#8b5cf6" },
  { icon: "💳", title: "Flexible Payments", desc: "Stripe and Razorpay integrations for paid course access.", color: "#ec4899" },
];

const USE_CASES = {
  hiring: {
    icon: "🏢", label: "Hiring Teams",
    title: "Hire the right talent, faster",
    desc: "Run role-specific assessments at scale with AI proctoring and instant candidate ranking dashboards.",
    points: ["Role-specific question banks", "AI proctoring prevents cheating", "Instant candidate ranking", "One-click ATS export"],
    img: "https://images.unsplash.com/photo-1600880292203-757bb62b4baf?auto=format&fit=crop&w=600&q=80",
  },
  training: {
    icon: "🏫", label: "Training Institutes",
    title: "Standardize quality across batches",
    desc: "Measure cohort performance, monitor weak skill areas, and reuse assessment templates across programs.",
    points: ["Reusable assessment templates", "Cohort performance tracking", "Weak skill area monitoring", "Batch comparison reports"],
    img: "https://images.unsplash.com/photo-1524178232363-1fb2b075b655?auto=format&fit=crop&w=600&q=80",
  },
  students: {
    icon: "🎒", label: "Students",
    title: "Practice, improve, and get hired",
    desc: "Practice in real test-like environments, get immediate feedback, and earn certificates to showcase your skills.",
    points: ["Real test-like environments", "Immediate detailed feedback", "Personal progress dashboard", "LinkedIn-ready certificates"],
    img: "https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=600&q=80",
  },
};

const STATS = [
  { value: 5000, suffix: "+", label: "Students enrolled", icon: "👩‍🎓" },
  { value: 250, suffix: "+", label: "Assessments run", icon: "📝" },
  { value: 95, suffix: "%", label: "Satisfaction rate", icon: "⭐" },
  { value: 120, suffix: "+", label: "Courses available", icon: "📚" },
];

const CANDIDATES = [
  { name: "Anand", score: 92, status: "pass" },
  { name: "Om", score: 80, status: "pass" },
  { name: "Rohan", score: 74, status: "pass" },
  { name: "Omsai", score: 45, status: "fail" },
];

export default function Home() {
  const [activeTab, setActiveTab] = useState("hiring");
  const [hoveredFeature, setHoveredFeature] = useState(null);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const heroRef = useRef(null);
  const typing = useTyping(HEADLINES);

  const [statsRef, statsVisible] = useReveal(0.2);
  const [featRef, featVisible] = useReveal(0.1);
  const [ucRef, ucVisible] = useReveal(0.1);

  const c0 = useCounter(STATS[0].value, 1600, statsVisible);
  const c1 = useCounter(STATS[1].value, 1400, statsVisible);
  const c2 = useCounter(STATS[2].value, 1200, statsVisible);
  const c3 = useCounter(STATS[3].value, 1500, statsVisible);
  const counts = [c0, c1, c2, c3];

  // story auto-advance removed (STORIES/setStoryIdx not used in this component)

  const handleMouseMove = useCallback((e) => {
    if (!heroRef.current) return;
    const { left, top, width, height } = heroRef.current.getBoundingClientRect();
    setMousePos({
      x: ((e.clientX - left) / width - 0.5) * 20,
      y: ((e.clientY - top) / height - 0.5) * 20,
    });
  }, []);

  return (
    <div className="hp-root">
      <div className="hp-blob hp-blob-1" />
      <div className="hp-blob hp-blob-2" />
      <div className="hp-blob hp-blob-3" />

      {/* HERO */}
      <section className="hp-section hp-hero" ref={heroRef} onMouseMove={handleMouseMove}>
        <div className="hp-hero-grid">
          <div className="hp-hero-left">
            <div className="hp-eyebrow">
              <span className="hp-eyebrow-pulse" />
              Innoovatum · Assessment Platform
            </div>
            <h1 className="hp-hero-title">
              Smarter Assessments for
              <br />
              <span className="hp-typing-wrap">
                <span className="hp-typing">{typing}</span>
                <span className="hp-cursor">|</span>
              </span>
            </h1>
            <p className="hp-hero-desc">
              Build role-ready tests, run secure proctored sessions, and evaluate
              candidates instantly — all in one modern platform.
            </p>
            <div className="hp-hero-actions">
              <Link to="/register" className="hp-btn-primary">
                🚀 Get Started Free
              </Link>
              <Link to="/courses" className="hp-btn-secondary">
                Explore Courses <span className="hp-btn-arrow">→</span>
              </Link>
            </div>
            <div className="hp-google-wrap">
              <button
                className="hp-btn-google"
                onClick={() =>
                  supabase.auth.signInWithOAuth({
                    provider: "google",
                    options: { redirectTo: `${window.location.origin}/dashboard` },
                  })
                }
              >
                <svg width="18" height="18" viewBox="0 0 24 24">
                  <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
                  <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                  <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" fill="#FBBC05" />
                  <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
                </svg>
                Continue with Google
              </button>
            </div>
            <div className="hp-trust-row">
              {["✅ No credit card", "✅ Free forever plan", "✅ 2-min setup"].map((t) => (
                <span key={t} className="hp-trust-chip">{t}</span>
              ))}
            </div>
          </div>

          <div className="hp-hero-right">
            <div
              className="hp-dashboard-card"
              style={{
                transform: `perspective(800px) rotateY(${mousePos.x * 0.4}deg) rotateX(${-mousePos.y * 0.3}deg)`,
              }}
            >
              <div className="hp-dash-chrome">
                <div className="hp-dash-dots">
                  <span className="hp-dot red" />
                  <span className="hp-dot yellow" />
                  <span className="hp-dot green" />
                </div>
                <span className="hp-dash-url">app.innoovatum.dev/dashboard</span>
                <span className="hp-dash-live">● Live</span>
              </div>
              <div className="hp-dash-header">
                <div>
                  <p className="hp-dash-title">Assessment Results</p>
                  <p className="hp-dash-sub">React Developer · Batch 2025</p>
                </div>
                <div className="hp-dash-badge">4 evaluated</div>
              </div>
              <div className="hp-dash-rows">
                {CANDIDATES.map((c, i) => (
                  <div key={c.name} className="hp-dash-row" style={{ animationDelay: `${i * 0.12}s` }}>
                    <div className="hp-dash-avatar" style={{ background: ["#6366f1", "#10b981", "#f59e0b", "#ef4444"][i] }}>
                      {c.name[0]}
                    </div>
                    <span className="hp-dash-name">{c.name}</span>
                    <div className="hp-dash-bar-track">
                      <div
                        className="hp-dash-bar-fill"
                        style={{ width: `${c.score}%`, background: c.status === "pass" ? "#10b981" : "#ef4444" }}
                      />
                    </div>
                    <span className="hp-dash-score">{c.score}%</span>
                    <span className={`hp-dash-status ${c.status}`}>
                      {c.status === "pass" ? "✓ Pass" : "✗ Fail"}
                    </span>
                  </div>
                ))}
              </div>
              <div className="hp-dash-footer">
                <span>⏱ Avg time: 16m 30s</span>
                <span>📊 Pass rate: 75%</span>
              </div>
              <div className="hp-dash-notif">
                <span>🎉</span>
                <span>New submission from <b>Anand</b></span>
              </div>
            </div>
          </div>
        </div>

        <div className="hp-user-strip">
          <span className="hp-user-strip-label">Trusted by</span>
          {["🏢 Campus Hiring Teams", "🏫 Training Academies", "🤝 EdTech Partners", "🏭 Enterprise L&D"].map((t) => (
            <span key={t} className="hp-user-chip">{t}</span>
          ))}
        </div>
      </section>

      {/* STATS */}
      <section className="hp-stats-band" ref={statsRef}>
        <div className="hp-stats-grid">
          {STATS.map((s, i) => (
            <div
              key={s.label}
              className={`hp-stat-card${statsVisible ? " hp-stat-visible" : ""}`}
              style={{ transitionDelay: `${i * 0.1}s` }}
            >
              <span className="hp-stat-icon">{s.icon}</span>
              <p className="hp-stat-value">{counts[i]}{s.suffix}</p>
              <p className="hp-stat-label">{s.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* FEATURES */}
      <section className="hp-section" ref={featRef}>
        <div className={`hp-section-head${featVisible ? " hp-reveal" : ""}`}>
          <p className="hp-eyebrow-sm">Platform Features</p>
          <h2 className="hp-section-title">Everything you need to assess &amp; learn</h2>
          <p className="hp-section-desc">
            One platform for assessments, courses, quizzes, certificates, and AI-powered learning.
          </p>
        </div>
        <div className="hp-features-grid">
          {FEATURES.map((f, i) => (
            <article
              key={f.title}
              className={`hp-feat-card${featVisible ? " hp-reveal" : ""}${hoveredFeature === i ? " hp-feat-hovered" : ""}`}
              style={{ transitionDelay: `${i * 0.07}s`, "--feat-color": f.color }}
              onMouseEnter={() => setHoveredFeature(i)}
              onMouseLeave={() => setHoveredFeature(null)}
            >
              <div className="hp-feat-icon-wrap">
                <span className="hp-feat-icon">{f.icon}</span>
                <div className="hp-feat-glow" />
              </div>
              <h3 className="hp-feat-title">{f.title}</h3>
              <p className="hp-feat-desc">{f.desc}</p>
              <span className="hp-feat-arrow">→</span>
            </article>
          ))}
        </div>
      </section>

      {/* TRUST / RECOGNITION */}
      <section className="hp-trust-section">
        <div className="hp-trust-header">
          <p className="hp-eyebrow-sm">Trusted & Recognized</p>
          <h2 className="hp-section-title">Backed by the best</h2>
        </div>
        <div className="hp-trust-grid">
          <div className="hp-trust-card">
            <div className="hp-trust-icon"><img src="https://innoovatum.com/static/images/logos/dpiit.webp" alt="" width={200} /></div>
            <h4>DPIIT Recognized</h4>
            <p>Startup India</p>
          </div>
          <div className="hp-trust-card highlight">
            <div className="hp-trust-icon"><img src="https://innoovatum.com/static/images/logos/ibr.webp" alt="" /></div>
            <h4>Record Holder</h4>
            <p>India Book of Records</p>
          </div>
          <div className="hp-trust-card">
            <div className="hp-trust-icon"><img src="https://innoovatum.com/static/images/logos/msme.webp" alt="" /></div>
            <h4>MSME Registered</h4>
            <p>Govt. of India</p>
          </div>
          <div className="hp-trust-card">
            <div className="hp-trust-icon"><img src="https://innoovatum.com/static/images/logos/vtu.png" alt="" /></div>
            <h4>VTU Approved</h4>
            <p>Official Partner</p>
          </div>
          <div className="hp-trust-card">
            <div className="hp-trust-icon"><img src="https://innoovatum.com/static/images/logos/time.png" alt="" /></div>
            <h4>Time Magazine</h4>
            <p>Media Partner</p>
          </div>
          <div className="hp-trust-card">
            <div className="hp-trust-icon"><img src="https://innoovatum.com/static/images/logos/entr.png" alt="" /></div>
            <h4>Entrepreneur</h4>
            <p>Magazine Partner</p>
          </div>
        </div>
      </section>

      {/* USE CASES */}
      {/* ───────────── EXPERIENCE GALLERY (FINAL) ───────────── */}
<section className="hp-section">
  <div className="hp-section-head">
    <p className="hp-eyebrow-sm">Our Impact</p>
    <h2 className="hp-section-title">Real Workshops. Real Results.</h2>
    <p className="hp-section-desc">
      Hands-on sessions, real-world training, and impactful learning experiences across domains.
    </p>
  </div>

  <div className="hp-gallery-modern">
    <div className="hp-card big">
      <img src="https://innoovatum.com/static/images/gallery/52.webp" alt="IoT Workshop" />
      <span className="hp-tag blue">IoT &amp; Robotics</span>
      <div className="hp-card-overlay">
        <h3>IoT &amp; Robotics Workshop 2025</h3>
        <p>100+ Students · Mangalore</p>
      </div>
    </div>
    <div className="hp-card">
      <img src="https://innoovatum.com/static/images/gallery/50.webp" alt="Web Dev" />
      <span className="hp-tag purple">Web Dev</span>
      <div className="hp-card-overlay">
        <h3>Web Development Training</h3>
        <p>1500+ Students</p>
      </div>
    </div>
    <div className="hp-card">
      <img src="https://innoovatum.com/static/images/gallery/38.webp" alt="Cloud" />
      <span className="hp-tag orange">Cloud</span>
      <div className="hp-card-overlay">
        <h3>Cloud Computing</h3>
        <p>300+ Students</p>
      </div>
    </div>
    <div className="hp-card">
      <img src="https://innoovatum.com/static/images/gallery/33.webp" alt="Full Stack" />
      <span className="hp-tag green">Full Stack</span>
      <div className="hp-card-overlay">
        <h3>Full Stack Workshop</h3>
        <p>250+ Students</p>
      </div>
    </div>
    <div className="hp-card">
      <img src="https://innoovatum.com/static/images/about/g15.webp" alt="Security" />
      <span className="hp-tag indigo">Security</span>
      <div className="hp-card-overlay">
        <h3>Cyber Security</h3>
        <p>400+ Students</p>
      </div>
    </div>
    <div className="hp-card">
      <img src="https://innoovatum.com/static/images/about/g7.webp" alt="Career" />
      <span className="hp-tag pink">Career</span>
      <div className="hp-card-overlay">
        <h3>Career Guidance</h3>
        <p>600+ Students</p>
      </div>
    </div>
  </div>
</section>


      {/* CTA BANNER */}
      <section className="hp-section">
        <div className="hp-cta-banner">
          <div className="hp-cta-orb hp-cta-orb-1" />
          <div className="hp-cta-orb hp-cta-orb-2" />
          <div className="hp-cta-orb hp-cta-orb-3" />
          <div className="hp-cta-inner">
            <p className="hp-cta-eyebrow">Ready to get started?</p>
            <h2 className="hp-cta-title">Run your next assessment today</h2>
            <p className="hp-cta-desc">
              Join 5,000+ students and hiring teams already using Innovatum for
              secure proctoring, instant results, and clear candidate insights.
            </p>
            <div className="hp-cta-actions">
              <Link to="/register" className="hp-cta-btn-white">
                🚀 Create Free Account
              </Link>
              <Link to="/login" className="hp-cta-btn-ghost">
                Sign In →
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
