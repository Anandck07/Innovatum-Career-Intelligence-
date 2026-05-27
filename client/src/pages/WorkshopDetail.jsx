import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";

const getStatus = (date, time) => {
  if (!date || !time) return "upcoming";
  const start = new Date(`${date}T${time}`);
  const diff = start - new Date();
  if (diff > 0) return "upcoming";
  if (diff > -2 * 60 * 60 * 1000) return "live";
  return "ended";
};

const Countdown = ({ date, time }) => {
  const [label, setLabel] = useState("");
  useEffect(() => {
    const tick = () => {
      const diff = new Date(`${date}T${time}`) - new Date();
      if (diff <= 0) { setLabel(""); return; }
      const d = Math.floor(diff / 86400000);
      const h = Math.floor((diff % 86400000) / 3600000);
      const m = Math.floor((diff % 3600000) / 60000);
      const s = Math.floor((diff % 60000) / 1000);
      setLabel(d > 0 ? `${d}d ${h}h ${m}m` : `${h}h ${m}m ${s}s`);
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [date, time]);
  if (!label) return null;
  return (
    <div className="flex items-center gap-2 text-amber-500 font-mono font-bold text-lg">
      <span>⏱</span> {label}
    </div>
  );
};

const LINK_ICONS = {
  youtube: { icon: "▶", label: "YouTube Live", color: "bg-red-500 hover:bg-red-600" },
  zoom: { icon: "📹", label: "Join Zoom", color: "bg-blue-500 hover:bg-blue-600" },
  meet: { icon: "🎥", label: "Join Google Meet", color: "bg-green-500 hover:bg-green-600" },
  other: { icon: "🔗", label: "Join Session", color: "bg-primary hover:bg-primary/90" },
};

const WorkshopDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [workshop, setWorkshop] = useState(null);
  const [loading, setLoading] = useState(true);
  const [registered, setRegistered] = useState(false);
  const [registering, setRegistering] = useState(false);

  useEffect(() => {
    api.get(`/workshops/${id}`)
      .then(({ data }) => {
        setWorkshop(data);
        const regs = JSON.parse(localStorage.getItem("workshop_regs") || "[]");
        setRegistered(regs.includes(data.id));
      })
      .catch(() => navigate("/workshops"))
      .finally(() => setLoading(false));
  }, [id, navigate]);

  const handleRegister = async () => {
    if (!user) { navigate("/login"); return; }
    setRegistering(true);
    try {
      await api.post(`/workshops/${id}/register`);
      const regs = JSON.parse(localStorage.getItem("workshop_regs") || "[]");
      const updated = [...regs, id];
      localStorage.setItem("workshop_regs", JSON.stringify(updated));
      setRegistered(true);
    } catch (err) {
      const msg = err.response?.data?.message || "";
      if (msg === "Already registered") {
        setRegistered(true);
      } else {
        alert(msg || "Registration failed");
      }
    } finally {
      setRegistering(false);
    }
  };

  if (loading) return (
    <div className="max-w-4xl mx-auto space-y-4 animate-pulse">
      <div className="h-64 rounded-2xl shimmer-loader" />
      <div className="h-8 w-1/2 rounded-xl shimmer-loader" />
      <div className="h-4 w-full rounded shimmer-loader" />
    </div>
  );

  if (!workshop) return null;

  const status = getStatus(workshop.date, workshop.time);
  const linkMeta = LINK_ICONS[workshop.live_link_type] || LINK_ICONS.other;
  const topics = Array.isArray(workshop.topics) ? workshop.topics : [];
  const canJoin = (status === "live" || status === "upcoming") && registered && workshop.live_link;

  return (
    <section className="max-w-4xl mx-auto animate-fade-up">
      {/* Back */}
      <button
        onClick={() => navigate("/workshops")}
        className="flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400 hover:text-primary dark:hover:text-primary-light mb-6 transition-colors"
      >
        ← Back to Workshops
      </button>

      {/* Hero */}
      <div className="relative rounded-2xl overflow-hidden mb-8 bg-gradient-to-br from-gray-900 to-gray-800 h-64 sm:h-80">
        {workshop.thumbnail ? (
          <img src={workshop.thumbnail} alt={workshop.title} className="w-full h-full object-cover opacity-60" />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-7xl opacity-30">🎙</div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
        <div className="absolute bottom-0 left-0 right-0 p-6">
          {/* Status badge */}
          <div className="mb-3">
            {status === "live" && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-red-500 text-white text-xs font-bold rounded-full">
                <span className="w-1.5 h-1.5 bg-white rounded-full animate-pulse" /> LIVE NOW
              </span>
            )}
            {status === "upcoming" && (
              <span className="inline-flex px-3 py-1 bg-amber-500/90 text-white text-xs font-bold rounded-full">Upcoming</span>
            )}
            {status === "ended" && (
              <span className="inline-flex px-3 py-1 bg-gray-600 text-gray-200 text-xs font-bold rounded-full">Ended</span>
            )}
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white leading-tight">{workshop.title}</h1>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left — main info */}
        <div className="lg:col-span-2 space-y-6">
          {/* Description */}
          <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl p-6">
            <h2 className="text-sm font-bold text-gray-500 dark:text-gray-400 uppercase tracking-widest mb-3">About this Workshop</h2>
            <p className="text-gray-700 dark:text-gray-300 leading-relaxed text-sm">{workshop.description}</p>
          </div>

          {/* Topics Covered */}
          {topics.length > 0 && (
            <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl p-6">
              <h2 className="text-sm font-bold text-gray-500 dark:text-gray-400 uppercase tracking-widest mb-4">Topics Covered</h2>
              <ul className="space-y-2">
                {topics.map((topic, i) => (
                  <li key={i} className="flex items-start gap-3 text-sm text-gray-700 dark:text-gray-300">
                    <span className="mt-0.5 w-5 h-5 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xs font-bold shrink-0">{i + 1}</span>
                    {topic}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Mentor */}
          <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl p-6">
            <h2 className="text-sm font-bold text-gray-500 dark:text-gray-400 uppercase tracking-widest mb-4">Your Mentor</h2>
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xl font-bold shrink-0">
                {workshop.instructor?.charAt(0) || "?"}
              </div>
              <div>
                <p className="font-bold text-gray-900 dark:text-white">{workshop.instructor}</p>
                {workshop.mentor_bio && (
                  <p className="text-sm text-gray-500 dark:text-gray-400 mt-1 leading-relaxed">{workshop.mentor_bio}</p>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Right — sidebar */}
        <div className="space-y-4">
          {/* Session details card */}
          <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl p-5 space-y-4">
            <h2 className="text-sm font-bold text-gray-500 dark:text-gray-400 uppercase tracking-widest">Session Details</h2>

            <div className="space-y-3 text-sm">
              <div className="flex items-center gap-3 text-gray-700 dark:text-gray-300">
                <span className="text-base">📅</span>
                <span>{workshop.date ? new Date(workshop.date).toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric", year: "numeric" }) : "TBD"}</span>
              </div>
              <div className="flex items-center gap-3 text-gray-700 dark:text-gray-300">
                <span className="text-base">⏰</span>
                <span>{workshop.time || "TBD"} {workshop.duration ? `· ${workshop.duration}` : ""}</span>
              </div>
{workshop.max_participants && (
                <div className="flex items-center gap-3 text-gray-700 dark:text-gray-300">
                  <span className="text-base">🎯</span>
                  <span>Max {workshop.max_participants} seats</span>
                </div>
              )}
            </div>

            {/* Countdown */}
            {status === "upcoming" && (
              <div className="pt-2 border-t border-gray-100 dark:border-gray-800">
                <p className="text-xs text-gray-400 mb-1">Starts in</p>
                <Countdown date={workshop.date} time={workshop.time} />
              </div>
            )}

            {/* CTA */}
            <div className="pt-2 border-t border-gray-100 dark:border-gray-800 space-y-2">
              {status === "ended" ? (
                <div className="w-full py-2.5 text-center text-sm font-semibold text-gray-400 bg-gray-100 dark:bg-gray-800 rounded-xl">
                  Session Ended
                </div>
              ) : canJoin ? (
                <a
                  href={workshop.live_link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`w-full py-2.5 text-white text-sm font-bold rounded-xl transition-colors flex items-center justify-center gap-2 shadow-lg ${linkMeta.color}`}
                >
                  <span>{linkMeta.icon}</span> {linkMeta.label}
                </a>
              ) : registered ? (
                <div className="w-full py-2.5 text-center text-sm font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-900/20 rounded-xl border border-emerald-200 dark:border-emerald-800">
                  ✓ You're registered
                </div>
              ) : (
                <button
                  onClick={handleRegister}
                  disabled={registering}
                  className="w-full py-2.5 bg-primary hover:bg-primary/90 text-white text-sm font-bold rounded-xl transition-colors disabled:opacity-60"
                >
                  {registering ? "Registering…" : "Register for Free"}
                </button>
              )}

              {registered && !canJoin && status !== "ended" && workshop.live_link && (
                <p className="text-xs text-center text-gray-400">Live link will be active when session starts</p>
              )}
            </div>
          </div>

          {/* Tags */}
          {workshop.tags && (
            <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl p-5">
              <h2 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-3">Tags</h2>
              <div className="flex flex-wrap gap-2">
                {(Array.isArray(workshop.tags) ? workshop.tags : workshop.tags.split(","))
                  .filter(Boolean)
                  .map((tag, i) => (
                    <span key={i} className="px-2.5 py-1 bg-primary/10 text-primary dark:text-primary-light text-xs font-medium rounded-full">
                      {tag.trim()}
                    </span>
                  ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};

export default WorkshopDetail;
