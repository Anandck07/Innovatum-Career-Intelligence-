import { useEffect, useState } from "react";
import {
  fetchAssessments,
  createAssessment,
  inviteCandidate,
  simulateTest,
} from "../services/mockApi";
import Badge from "../components/ui/Badge";
import Button from "../components/ui/Button";

const statusColor = (s) =>
  s === "completed" ? "green" : s === "invited" ? "yellow" : "primary";
/* ── Main page ───────────────────────────────────────── */

const Assessments = () => {
  const [assessments, setAssessments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);
  const [tab, setTab] = useState("list"); // list | create | detail
  const [busy, setBusy] = useState(false);

  // create form
  const empty = { title: "", category: "Frontend", difficulty: "Beginner", questions: 20, duration: 30 };
  const [form, setForm] = useState(empty);

  // invite form
  const [invite, setInvite] = useState({ name: "", email: "" });

  const load = async () => {
    setLoading(true);
    try {
      setAssessments(await fetchAssessments());
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  /* handlers */
  const handleCreate = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const a = await createAssessment(form);
      setAssessments((p) => [a, ...p]);
      setForm(empty);
      setTab("list");
    } finally {
      setBusy(false);
    }
  };

  const handleInvite = async (e) => {
    e.preventDefault();
    if (!selected) return;
    setBusy(true);
    try {
      const c = await inviteCandidate(selected.id, invite);
      setSelected((p) => ({ ...p, candidates: [...p.candidates, c] }));
      setAssessments((prev) =>
        prev.map((a) =>
          a.id === selected.id
            ? { ...a, candidates: [...a.candidates, c] }
            : a
        )
      );
      setInvite({ name: "", email: "" });
    } finally {
      setBusy(false);
    }
  };

  const handleSimulate = async (candidateId) => {
    if (!selected) return;
    setBusy(true);
    try {
      const updated = await simulateTest(selected.id, candidateId);
      const patch = (list) =>
        list.map((c) => (c.id === candidateId ? updated : c));
      setSelected((p) => ({ ...p, candidates: patch(p.candidates) }));
      setAssessments((prev) =>
        prev.map((a) =>
          a.id === selected.id ? { ...a, candidates: patch(a.candidates) } : a
        )
      );
    } finally {
      setBusy(false);
    }
  };

  /* ── Render ──────────────────────────────────────── */

  const card =
    "bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl";

  return (
    <section className="animate-fade-up">
      {/* Page header */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            Assessments
          </h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Complete assessment journey — create, invite, test, results
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => { setTab("list"); setSelected(null); }}
            className={`px-4 py-2 text-sm rounded-lg font-medium transition-colors ${
              tab === "list"
                ? "bg-primary text-white"
                : "bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300"
            }`}
          >
            All Tests
          </button>
          <button
            onClick={() => setTab("create")}
            className={`px-4 py-2 text-sm rounded-lg font-medium transition-colors ${
              tab === "create"
                ? "bg-primary text-white"
                : "bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300"
            }`}
          >
            + Create
          </button>
        </div>
      </div>

      {/* ── Create tab ──────────────────────────────── */}
      {tab === "create" && (
        <form onSubmit={handleCreate} className={`${card} p-6 max-w-lg space-y-4`}>
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
            New Assessment
          </h2>
          {[
            { label: "Title", key: "title", type: "text", placeholder: "e.g. Node.js Basics" },
            { label: "Category", key: "category", type: "text", placeholder: "e.g. Backend" },
          ].map(({ label, key, type, placeholder }) => (
            <label key={key} className="block">
              <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                {label}
              </span>
              <input
                required
                type={type}
                value={form[key]}
                onChange={(e) => setForm((p) => ({ ...p, [key]: e.target.value }))}
                placeholder={placeholder}
                className="input-base mt-1"
              />
            </label>
          ))}

          <div className="grid grid-cols-2 gap-4">
            <label className="block">
              <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Difficulty</span>
              <select
                value={form.difficulty}
                onChange={(e) => setForm((p) => ({ ...p, difficulty: e.target.value }))}
                className="input-base mt-1"
              >
                <option>Beginner</option>
                <option>Intermediate</option>
                <option>Advanced</option>
              </select>
            </label>
            <label className="block">
              <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Duration (min)</span>
              <input
                required
                type="number"
                min={5}
                value={form.duration}
                onChange={(e) => setForm((p) => ({ ...p, duration: e.target.value }))}
                className="input-base mt-1"
              />
            </label>
          </div>

          <Button type="submit" size="lg" className="w-full" disabled={busy}>
            {busy ? "Creating…" : "Create Assessment"}
          </Button>
        </form>
      )}

      {/* ── List tab ────────────────────────────────── */}
      {tab === "list" && !selected && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 stagger-children">
          {loading
            ? Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className={`${card} h-40 shimmer-loader`} />
              ))
            : assessments.map((a) => (
                <button
                  key={a.id}
                  type="button"
                  onClick={() => { setSelected(a); setTab("list"); }}
                  className={`${card} p-5 text-left card-hover`}
                >
                  <h3 className="font-semibold text-gray-900 dark:text-white">
                    {a.title}
                  </h3>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <Badge>{a.category}</Badge>
                    <Badge color={a.difficulty === "Advanced" ? "red" : a.difficulty === "Intermediate" ? "yellow" : "green"}>
                      {a.difficulty}
                    </Badge>
                  </div>
                  <p className="mt-3 text-xs text-gray-500 dark:text-gray-400">
                    {a.questions} Qs &bull; {a.duration} min &bull;{" "}
                    {a.candidates.length} candidate{a.candidates.length !== 1 && "s"}
                  </p>
                </button>
              ))}
        </div>
      )}

      {/* ── Detail / results tab ─────────────────────── */}
      {tab === "list" && selected && (
        <div className="space-y-6">
          <button
            onClick={() => setSelected(null)}
            className="text-sm text-primary hover:underline"
          >
            ← Back to all assessments
          </button>

          <div className={`${card} p-6`}>
            <h2 className="text-xl font-bold text-gray-900 dark:text-white">
              {selected.title}
            </h2>
            <div className="mt-2 flex flex-wrap gap-2">
              <Badge>{selected.category}</Badge>
              <Badge color={selected.difficulty === "Advanced" ? "red" : selected.difficulty === "Intermediate" ? "yellow" : "green"}>
                {selected.difficulty}
              </Badge>
              <Badge>
                {selected.questions} Qs &bull; {selected.duration} min
              </Badge>
            </div>
          </div>

          {/* Invite form */}
          <div className={`${card} p-6`}>
            <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-3">
              Invite Candidate
            </h3>
            <form onSubmit={handleInvite} className="flex flex-wrap gap-3">
              <input
                required
                type="text"
                placeholder="Name"
                value={invite.name}
                onChange={(e) => setInvite((p) => ({ ...p, name: e.target.value }))}
                className="input-base flex-1 min-w-[140px]"
              />
              <input
                required
                type="email"
                placeholder="Email"
                value={invite.email}
                onChange={(e) => setInvite((p) => ({ ...p, email: e.target.value }))}
                className="input-base flex-1 min-w-[180px]"
              />
              <Button type="submit" size="sm" disabled={busy}>
                Invite
              </Button>
            </form>
          </div>

          {/* Candidates / results table */}
          <div className={`${card} overflow-hidden`}>
            <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-800">
              <h3 className="text-sm font-semibold text-gray-900 dark:text-white">
                Candidates &amp; Results
              </h3>
            </div>

            {selected.candidates.length === 0 ? (
              <p className="p-6 text-sm text-gray-500 dark:text-gray-400">
                No candidates yet — invite someone above.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 dark:bg-gray-800/60 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">
                    <tr>
                      <th className="px-6 py-3">Name</th>
                      <th className="px-6 py-3">Email</th>
                      <th className="px-6 py-3">Status</th>
                      <th className="px-6 py-3">Score</th>
                      <th className="px-6 py-3">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                    {selected.candidates.map((c) => (
                      <tr key={c.id}>
                        <td className="px-6 py-3 font-medium text-gray-900 dark:text-white">
                          {c.name}
                        </td>
                        <td className="px-6 py-3 text-gray-500 dark:text-gray-400">
                          {c.email}
                        </td>
                        <td className="px-6 py-3">
                          <Badge color={statusColor(c.status)}>
                            {c.status}
                          </Badge>
                        </td>
                        <td className="px-6 py-3">
                          {c.score !== null ? (
                            <span className="font-semibold text-gray-900 dark:text-white">
                              {c.score}%
                            </span>
                          ) : (
                            "—"
                          )}
                        </td>
                        <td className="px-6 py-3">
                          {c.status === "invited" && (
                            <button
                              onClick={() => handleSimulate(c.id)}
                              disabled={busy}
                              className="px-3 py-1 text-xs font-medium rounded-md bg-accent/10 text-accent hover:bg-accent/20 transition-colors disabled:opacity-50"
                            >
                              Simulate Test
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
};

export default Assessments;
