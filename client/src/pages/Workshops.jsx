import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../services/api";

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
    <span className="text-xs font-mono font-bold text-amber-500 bg-amber-500/10 px-2 py-0.5 rounded-md border border-amber-500/20">
      ⏱ {label}
    </span>
  );
};

const LINK_TYPE_LABEL = {
  youtube: { icon: "▶", label: "YouTube Live" },
  zoom: { icon: "📹", label: "Zoom" },
  meet: { icon: "🎥", label: "Google Meet" },
  other: { icon: "🔗", label: "Live Session" },
};

const Card = ({ w }) => {
  const navigate = useNavigate();
  const status = getStatus(w.date, w.time);
  const regs = JSON.parse(localStorage.getItem("workshop_regs") || "[]");
  const registered = regs.includes(w.id);
  const linkMeta = LINK_TYPE_LABEL[w.live_link_type] || LINK_TYPE_LABEL.other;

  return (
    <div
      onClick={() => navigate(`/workshops/${w.id}`)}
      className="group cursor-pointer bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl overflow-hidden hover:shadow-xl hover:shadow-black/5 dark:hover:shadow-black/30 transition-all hover:-translate-y-0.5"
    >
      {/* Thumbnail */}
      <div className="relative h-44 bg-gradient-to-br from-gray-100 to-gray-200 dark:from-gray-800 dark:to-gray-900 overflow-hidden">
        {w.thumbnail ? (
          <img src={w.thumbnail} alt={w.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-4xl">🎙</div>
        )}
        <div className="absolute top-3 left-3">
          {status === "live" && (
            <span className="flex items-center gap-1.5 px-2.5 py-1 bg-red-500 text-white text-[11px] font-bold rounded-full shadow-lg">
              <span className="w-1.5 h-1.5 bg-white rounded-full animate-pulse" /> LIVE NOW
            </span>
          )}
          {status === "upcoming" && (
            <span className="px-2.5 py-1 bg-black/60 backdrop-blur text-white text-[11px] font-semibold rounded-full">Upcoming</span>
          )}
          {status === "ended" && (
            <span className="px-2.5 py-1 bg-black/60 backdrop-blur text-gray-300 text-[11px] font-semibold rounded-full">Ended</span>
          )}
        </div>
        {registered && (
          <div className="absolute top-3 right-3 px-2 py-0.5 bg-emerald-500 text-white text-[10px] font-bold rounded-full">✓ Registered</div>
        )}
        {w.live_link && status !== "ended" && (
          <div className="absolute bottom-3 right-3 px-2 py-0.5 bg-black/70 text-white text-[10px] font-semibold rounded-full flex items-center gap-1">
            {linkMeta.icon} {linkMeta.label}
          </div>
        )}
      </div>

      {/* Content */}
      <div className="p-5">
        <h3 className="font-bold text-gray-900 dark:text-white text-base leading-snug mb-1 line-clamp-2 group-hover:text-primary transition-colors">
          {w.title}
        </h3>
        <p className="text-xs text-gray-500 dark:text-gray-400 line-clamp-2 mb-4">{w.description}</p>

        <div className="flex flex-wrap gap-x-4 gap-y-1.5 mb-4 text-xs text-gray-500 dark:text-gray-400">
          <span className="flex items-center gap-1.5">
            <svg className="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>
            {w.instructor}
          </span>
          <span className="flex items-center gap-1.5">
            <svg className="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
            {w.date ? new Date(w.date).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" }) : "TBD"}
          </span>
          <span className="flex items-center gap-1.5">
            <svg className="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
            {w.time} {w.duration ? `· ${w.duration}` : ""}
          </span>
        </div>

        {status === "upcoming" && <Countdown date={w.date} time={w.time} />}

        <div className="mt-4 flex items-center justify-between">
          <span className="text-xs font-semibold text-primary dark:text-primary-light group-hover:underline">
            View Details →
          </span>
          {status === "live" && (
            <span className="text-xs font-bold text-red-500 flex items-center gap-1">
              <span className="w-1.5 h-1.5 bg-red-500 rounded-full animate-pulse" /> Live Now
            </span>
          )}
        </div>
      </div>
    </div>
  );
};

const Section = ({ title, items, emptyMsg }) => (
  <div className="mb-10">
    <h2 className="text-sm font-bold text-gray-500 dark:text-gray-400 uppercase tracking-widest mb-4">{title}</h2>
    {items.length === 0 ? (
      <p className="text-sm text-gray-400 dark:text-gray-600">{emptyMsg}</p>
    ) : (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {items.map((w) => <Card key={w.id} w={w} />)}
      </div>
    )}
  </div>
);

const Workshops = () => {
  const [workshops, setWorkshops] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get("/workshops")
      .then(({ data }) => setWorkshops(data))
      .catch(() => setWorkshops([]))
      .finally(() => setLoading(false));
  }, []);

  const upcoming = workshops.filter((w) => getStatus(w.date, w.time) === "upcoming");
  const live = workshops.filter((w) => getStatus(w.date, w.time) === "live");
  const ended = workshops.filter((w) => getStatus(w.date, w.time) === "ended");

  return (
    <section className="animate-fade-up">
      <div className="mb-8">
        <p className="text-xs font-bold text-primary uppercase tracking-widest mb-1">Live Training</p>
        <h1 className="text-3xl font-extrabold text-gray-900 dark:text-white">Webinars & Workshops</h1>
        <p className="mt-2 text-sm text-gray-500 dark:text-gray-400 max-w-xl">
          Join live sessions with industry experts. Register for free and get notified when we go live.
        </p>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3].map((i) => <div key={i} className="h-72 rounded-2xl shimmer-loader border border-gray-200 dark:border-gray-800" />)}
        </div>
      ) : workshops.length === 0 ? (
        <div className="text-center py-24 border border-dashed border-gray-200 dark:border-gray-800 rounded-2xl">
          <span className="text-5xl block mb-3">📅</span>
          <p className="font-semibold text-gray-700 dark:text-gray-300">No webinars scheduled yet</p>
          <p className="text-sm text-gray-400 mt-1">Check back soon for upcoming live sessions.</p>
        </div>
      ) : (
        <>
          {live.length > 0 && <Section title="🔴 Live Now" items={live} emptyMsg="" />}
          <Section title="Upcoming" items={upcoming} emptyMsg="No upcoming webinars right now." />
          {ended.length > 0 && <Section title="Past Sessions" items={ended} emptyMsg="" />}
        </>
      )}
    </section>
  );
};

export default Workshops;
