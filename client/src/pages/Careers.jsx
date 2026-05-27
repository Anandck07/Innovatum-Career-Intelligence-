import { useEffect, useState } from "react";
import { fetchCareers, applyToJob, fetchMyApplications } from "../services/mockApi";
import { useAuth } from "../context/AuthContext";
import Badge from "../components/ui/Badge";
import Button from "../components/ui/Button";

/* ── constants ─────────────────────────────────────── */
const TYPE_COLOR = {
  "Full-time": "green",
  Internship: "primary",
  "Part-time": "yellow",
  Contract: "blue",
};

const STATUS_COLOR = {
  "Under Review": "yellow",
  Shortlisted: "green",
  Rejected: "red",
  Hired: "primary",
};

const ALL_TYPES = ["All", "Full-time", "Part-time", "Internship", "Contract"];

/* ── Apply Modal ───────────────────────────────────── */
const ApplyModal = ({ job, user, onClose, onSuccess }) => {
  const [form, setForm] = useState({ phone: "", resume: "", coverLetter: "" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (!form.resume) {
      setError("Resume / portfolio link is required.");
      return;
    }
    setLoading(true);
    try {
      const app = await applyToJob({
        jobId: job._id || job.id,
        userId: user._id ?? user.id ?? user.email,
        applicantName: user.name,
        email: user.email,
        ...form,
      });
      onSuccess(app);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const locked = "w-full px-3 py-2 text-sm rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-100 dark:bg-gray-800/60 text-gray-500 dark:text-gray-400 cursor-not-allowed select-none";
  const editable = "w-full px-3 py-2 text-sm rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/40";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-2xl w-full max-w-lg border border-gray-200 dark:border-gray-800 animate-fade-up">
        {/* Header */}
        <div className="flex items-start justify-between p-5 border-b border-gray-100 dark:border-gray-800">
          <div>
            <h2 className="text-base font-semibold text-gray-900 dark:text-white">
              Apply — {job.title}
            </h2>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">
              {job.company} · {job.location}
            </p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 text-xl leading-none ml-4">✕</button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {/* Locked identity — pulled from logged-in user */}
          <div className="bg-primary/5 dark:bg-primary/10 border border-primary/20 rounded-xl px-4 py-3 flex items-center gap-3">
            <span className="text-2xl">👤</span>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-gray-900 dark:text-white truncate">{user.name}</p>
              <p className="text-xs text-gray-500 dark:text-gray-400 truncate">{user.email}</p>
            </div>
            <span className="ml-auto shrink-0 text-xs text-primary dark:text-primary-light font-medium bg-primary/10 px-2 py-0.5 rounded-full">
              🔒 Verified
            </span>
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">Phone</label>
            <input
              value={form.phone}
              onChange={set("phone")}
              placeholder="+91 98765 43210"
              className={editable}
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
              Resume / Portfolio Link <span className="text-red-500">*</span>
            </label>
            <input
              value={form.resume}
              onChange={set("resume")}
              placeholder="https://drive.google.com/..."
              className={editable}
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
              Cover Letter <span className="text-gray-400">(optional)</span>
            </label>
            <textarea
              rows={3}
              value={form.coverLetter}
              onChange={set("coverLetter")}
              placeholder="Why are you a great fit for this role?"
              className={`${editable} resize-none`}
            />
          </div>

          {error && (
            <p className="text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 rounded-lg px-3 py-2">
              {error}
            </p>
          )}

          <div className="flex gap-3 pt-1">
            <Button variant="secondary" size="sm" onClick={onClose} type="button" className="flex-1">Cancel</Button>
            <Button variant="primary" size="sm" type="submit" className="flex-1" disabled={loading}>
              {loading ? "Submitting…" : "Submit Application"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};

/* ── Job Detail Drawer ─────────────────────────────── */
const JobDrawer = ({ job, applied, onApply, onClose }) => (
  <div className="fixed inset-0 z-40 flex justify-end">
    <div className="absolute inset-0 bg-black/30 backdrop-blur-sm" onClick={onClose} />
    <div className="relative w-full max-w-md bg-white dark:bg-gray-900 h-full overflow-y-auto shadow-2xl border-l border-gray-200 dark:border-gray-800 animate-slide-in-right flex flex-col">
      {/* Header */}
      <div className="sticky top-0 bg-white dark:bg-gray-900 border-b border-gray-100 dark:border-gray-800 px-5 py-4 flex items-start justify-between gap-3 z-10">
        <div className="flex items-center gap-3">
          <span className="text-3xl">{job.logo}</span>
          <div>
            <h2 className="font-semibold text-gray-900 dark:text-white text-base leading-tight">
              {job.title}
            </h2>
            <p className="text-sm text-gray-500 dark:text-gray-400">{job.company}</p>
          </div>
        </div>
        <button
          onClick={onClose}
          className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 text-xl leading-none shrink-0"
        >
          ✕
        </button>
      </div>

      <div className="p-5 flex-1 space-y-5">
        {/* Meta chips */}
        <div className="flex flex-wrap gap-2">
          <Badge color={TYPE_COLOR[job.type] || "gray"}>{job.type}</Badge>
          <span className="inline-flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400">
            📍 {job.location}
          </span>
          <span className="inline-flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400">
            💰 {job.salary}
          </span>
          <span className="inline-flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400">
            👥 {job.openings} opening{job.openings > 1 ? "s" : ""}
          </span>
        </div>

        {/* Deadline */}
        <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-lg px-3 py-2 text-xs text-amber-700 dark:text-amber-400">
          ⏰ Apply by <strong>{job.deadline}</strong>
        </div>

        {/* Description */}
        <div>
          <h3 className="text-sm font-semibold text-gray-800 dark:text-gray-200 mb-1.5">
            About the Role
          </h3>
          <p className="text-sm text-gray-600 dark:text-gray-400 leading-relaxed">
            {job.description}
          </p>
        </div>

        {/* Requirements */}
        <div>
          <h3 className="text-sm font-semibold text-gray-800 dark:text-gray-200 mb-2">
            Requirements
          </h3>
          <ul className="space-y-1.5">
            {job.requirements.map((r) => (
              <li key={r} className="flex items-start gap-2 text-sm text-gray-600 dark:text-gray-400">
                <span className="text-emerald-500 mt-0.5 shrink-0">✓</span>
                {r}
              </li>
            ))}
          </ul>
        </div>

        {/* Skills */}
        <div>
          <h3 className="text-sm font-semibold text-gray-800 dark:text-gray-200 mb-2">
            Skills
          </h3>
          <div className="flex flex-wrap gap-2">
            {job.tags.map((t) => (
              <span
                key={t}
                className="px-2.5 py-1 text-xs rounded-lg bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300"
              >
                {t}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* CTA */}
      <div className="sticky bottom-0 bg-white dark:bg-gray-900 border-t border-gray-100 dark:border-gray-800 p-4">
        {applied ? (
          <div className="flex items-center justify-center gap-2 py-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-400 text-sm font-medium">
            ✅ Application Submitted
          </div>
        ) : (
          <Button variant="primary" className="w-full" onClick={onApply}>
            Apply Now
          </Button>
        )}
      </div>
    </div>
  </div>
);

/* ── My Applications Tab ───────────────────────────── */
const MyApplications = ({ userId }) => {
  const [apps, setApps] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchMyApplications(userId)
      .then(setApps)
      .finally(() => setLoading(false));
  }, [userId]);

  if (loading) {
    return (
      <div className="space-y-3 mt-4">
        {[1, 2].map((i) => (
          <div key={i} className="h-20 rounded-xl shimmer-loader border border-gray-200 dark:border-gray-800" />
        ))}
      </div>
    );
  }

  if (!apps.length) {
    return (
      <div className="mt-12 text-center">
        <p className="text-4xl mb-3">📭</p>
        <p className="text-gray-500 dark:text-gray-400 text-sm">
          You haven't applied to any roles yet.
        </p>
        <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
          Browse open roles and hit Apply Now.
        </p>
      </div>
    );
  }

  return (
    <div className="mt-4 space-y-3">
      {apps.map((a) => (
        <div
          key={a.id}
          className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4 flex items-start justify-between gap-4"
        >
          <div className="flex items-center gap-3">
            <span className="text-2xl">{a.job?.logo ?? "💼"}</span>
            <div>
              <p className="text-sm font-semibold text-gray-900 dark:text-white">
                {a.job?.title ?? a.jobId}
              </p>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                {a.job?.company} · Applied {a.appliedAt}
              </p>
            </div>
          </div>
          <Badge color={STATUS_COLOR[a.status] || "gray"}>{a.status}</Badge>
        </div>
      ))}
    </div>
  );
};

/* ── Main Page ─────────────────────────────────────── */
const Careers = () => {
  const { user } = useAuth();
  const userId = user?._id ?? user?.id ?? user?.email ?? "";

  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState("browse");
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("All");
  const [selectedJob, setSelectedJob] = useState(null);
  const [applyingJob, setApplyingJob] = useState(null);
  const [appliedIds, setAppliedIds] = useState(new Set());
  const [toast, setToast] = useState(null);

  useEffect(() => {
    fetchCareers().then(setJobs).finally(() => setLoading(false));
    if (userId) {
      fetchMyApplications(userId).then((apps) =>
        setAppliedIds(new Set(apps.map((a) => a.jobId)))
      );
    }
  }, [userId]);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  const handleApplySuccess = (app) => {
    setAppliedIds((s) => new Set([...s, app.jobId]));
    setApplyingJob(null);
    setSelectedJob(null);
    showToast(`🎉 Application submitted for ${jobs.find((j) => jobId(j) === app.jobId)?.title}!`);
  };

  const filtered = jobs.filter((j) => {
    const matchSearch =
      j.title.toLowerCase().includes(search.toLowerCase()) ||
      j.company.toLowerCase().includes(search.toLowerCase()) ||
      (j.tags || []).some((t) => t.toLowerCase().includes(search.toLowerCase()));
    const matchType = typeFilter === "All" || j.type === typeFilter;
    return matchSearch && matchType;
  });

  const jobId = (j) => j._id || j.id;

  return (
    <section className="animate-fade-up">
      {/* Toast */}
      {toast && (
        <div className="fixed top-20 right-4 z-50 bg-emerald-600 text-white text-sm font-medium px-4 py-3 rounded-xl shadow-lg animate-fade-up">
          {toast}
        </div>
      )}

      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
          Innoovatum Career Intelligence
        </h1>
        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400 max-w-xl">
          AI-matched opportunities based on your skills and assessment performance.
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6 stagger-children">
        {[
          { label: "Open Roles", value: jobs.length, icon: "💼" },
          { label: "Companies Hiring", value: new Set(jobs.map((j) => j.company)).size, icon: "🏢" },
          { label: "Avg Match Score", value: "87%", icon: "🎯" },
          { label: "Placed This Month", value: 142, icon: "🚀" },
        ].map((s) => (
          <div
            key={s.label}
            className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4 text-center card-hover"
          >
            <span className="text-2xl">{s.icon}</span>
            <p className="mt-1 text-xl font-bold text-gray-900 dark:text-white">{s.value}</p>
            <p className="text-xs text-gray-500 dark:text-gray-400">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-gray-100 dark:bg-gray-800 rounded-xl p-1 w-fit mb-6">
        {["browse", "applications"].map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-4 py-1.5 text-sm font-medium rounded-lg transition-colors capitalize ${
              tab === t
                ? "bg-white dark:bg-gray-700 text-gray-900 dark:text-white shadow-sm"
                : "text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200"
            }`}
          >
            {t === "browse" ? "Browse Jobs" : `My Applications${appliedIds.size ? ` (${appliedIds.size})` : ""}`}
          </button>
        ))}
      </div>

      {tab === "applications" ? (
        <MyApplications userId={userId} />
      ) : (
        <>
          {/* Filters */}
          <div className="flex flex-col sm:flex-row gap-3 mb-5">
            <div className="relative flex-1">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">🔍</span>
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by role, company, or skill…"
                className="w-full pl-9 pr-4 py-2 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/40"
              />
            </div>
            <div className="flex gap-1.5 flex-wrap">
              {ALL_TYPES.map((t) => (
                <button
                  key={t}
                  onClick={() => setTypeFilter(t)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors ${
                    typeFilter === t
                      ? "bg-primary text-white border-primary"
                      : "border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:border-primary/50 hover:text-primary dark:hover:text-primary-light bg-white dark:bg-gray-900"
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          {/* Job grid */}
          {loading ? (
            <div className="grid gap-4 sm:grid-cols-2">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-44 rounded-xl shimmer-loader border border-gray-200 dark:border-gray-800" />
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="text-center py-16">
              <p className="text-3xl mb-2">🔍</p>
              <p className="text-gray-500 dark:text-gray-400 text-sm">No jobs match your filters.</p>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 stagger-children">
              {filtered.map((j) => (
                <div
                  key={jobId(j)}
                  onClick={() => setSelectedJob(j)}
                  className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 card-hover cursor-pointer group relative"
                >
                  {appliedIds.has(jobId(j)) && (
                    <span className="absolute top-3 right-3 text-xs font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 px-2 py-0.5 rounded-full">
                      ✓ Applied
                    </span>
                  )}

                  <div className="flex items-start gap-3">
                    <span className="text-3xl shrink-0">{j.logo}</span>
                    <div className="min-w-0">
                      <h3 className="font-semibold text-gray-900 dark:text-white truncate group-hover:text-primary dark:group-hover:text-primary-light transition-colors">
                        {j.title}
                      </h3>
                      <p className="text-sm text-gray-500 dark:text-gray-400">
                        {j.company} · {j.location}
                      </p>
                    </div>
                  </div>

                  <div className="mt-3 flex items-center gap-2 flex-wrap">
                    <Badge color={TYPE_COLOR[j.type] || "gray"}>{j.type}</Badge>
                    <span className="text-xs text-gray-500 dark:text-gray-400">💰 {j.salary}</span>
                    <span className="text-xs text-gray-500 dark:text-gray-400">👥 {j.openings} opening{j.openings > 1 ? "s" : ""}</span>
                  </div>

                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {j.tags.map((t) => (
                      <span key={t} className="px-2 py-0.5 text-xs rounded-md bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400">
                        {t}
                      </span>
                    ))}
                  </div>

                  <div className="mt-3 flex items-center justify-between">
                    <p className="text-xs text-gray-400 dark:text-gray-500">Posted {j.posted}</p>
                    <span className="text-xs text-amber-600 dark:text-amber-400">⏰ Closes {j.deadline}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {/* Job detail drawer */}
      {selectedJob && (
        <JobDrawer
          job={selectedJob}
          applied={appliedIds.has(jobId(selectedJob))}
          onApply={() => setApplyingJob(selectedJob)}
          onClose={() => setSelectedJob(null)}
        />
      )}

      {/* Apply modal */}
      {applyingJob && (
        <ApplyModal
          job={applyingJob}
          user={user}
          onClose={() => setApplyingJob(null)}
          onSuccess={handleApplySuccess}
        />
      )}
    </section>
  );
};

export default Careers;
