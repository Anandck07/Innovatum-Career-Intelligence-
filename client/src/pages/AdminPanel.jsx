import { useEffect, useState, useCallback } from "react";
import { useAuth } from "../context/AuthContext";
import { useNavigate } from "react-router-dom";
import api from "../services/api";
import Badge from "../components/ui/Badge";
import Button from "../components/ui/Button";

const PROGRAMS = ["All", "BCA", "Engineering", "PUC", "MBA", "MCA", "Diploma", "Other"];
const DIFF_COLOR = { Easy: "green", Medium: "yellow", Hard: "red" };

/* ── Reusable confirm dialog ── */
const useConfirm = () => {
  const [pending, setPending] = useState(null);
  const confirm = (msg) => new Promise((res) => setPending({ msg, res }));
  const Dialog = pending ? (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
      <div className="bg-white dark:bg-gray-900 rounded-2xl p-6 max-w-sm w-full mx-4 border border-gray-200 dark:border-gray-800 shadow-2xl">
        <p className="text-sm text-gray-700 dark:text-gray-300 mb-5">{pending.msg}</p>
        <div className="flex gap-3">
          <Button variant="secondary" size="sm" className="flex-1" onClick={() => { pending.res(false); setPending(null); }}>Cancel</Button>
          <Button variant="primary" size="sm" className="flex-1 !bg-red-600 hover:!bg-red-700" onClick={() => { pending.res(true); setPending(null); }}>Delete</Button>
        </div>
      </div>
    </div>
  ) : null;
  return { confirm, Dialog };
};

/* ── Students Tab ── */
const StudentsTab = () => {
  const [students, setStudents] = useState([]);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState("");
  const [program, setProgram] = useState("All");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const { confirm, Dialog } = useConfirm();

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = { page, limit: 15 };
      if (search) params.search = search;
      if (program !== "All") params.program = program;
      const { data } = await api.get("/admin/students", { params });
      setStudents(data.students);
      setTotal(data.total);
    } catch {
      setStudents([]);
    } finally {
      setLoading(false);
    }
  }, [search, program, page]);

  useEffect(() => { load(); }, [load]);

  const handleDelete = async (id, name) => {
    const ok = await confirm(`Remove student "${name}"? This cannot be undone.`);
    if (!ok) return;
    try {
      await api.delete(`/admin/students/${id}`);
      setStudents((s) => s.filter((u) => u.id !== id));
      setTotal((t) => t - 1);
    } catch (err) {
      alert(err.response?.data?.message || "Failed to delete");
    }
  };

  const handleExport = () => {
    const params = new URLSearchParams();
    if (program !== "All") params.set("program", program);
    const token = localStorage.getItem("innovatum_token");
    const base = import.meta.env.VITE_API_URL || "http://localhost:5000/api";
    window.open(`${base}/admin/students/export?${params}&token=${token}`, "_blank");
  };

  return (
    <div>
      {Dialog}
      <div className="flex flex-col sm:flex-row gap-3 mb-4">
        <div className="relative flex-1">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">🔍</span>
          <input
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            placeholder="Search by name, email, college…"
            className="w-full pl-9 pr-4 py-2 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/40"
          />
        </div>
        <select
          value={program}
          onChange={(e) => { setProgram(e.target.value); setPage(1); }}
          className="px-3 py-2 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-white focus:outline-none"
        >
          {PROGRAMS.map((p) => <option key={p}>{p}</option>)}
        </select>
        <Button size="sm" onClick={handleExport}>⬇ Export CSV</Button>
      </div>

      <p className="text-xs text-gray-500 dark:text-gray-400 mb-3">{total} student{total !== 1 ? "s" : ""} found</p>

      <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl overflow-hidden">
        {loading ? (
          <div className="p-6 space-y-3">
            {[1, 2, 3].map((i) => <div key={i} className="h-10 rounded-lg shimmer-loader" />)}
          </div>
        ) : students.length === 0 ? (
          <p className="p-6 text-sm text-gray-500 dark:text-gray-400 text-center">No students found.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 dark:bg-gray-800/60 text-xs font-medium text-gray-500 dark:text-gray-400 uppercase text-left">
                <tr>
                  <th className="px-4 py-3">Name</th>
                  <th className="px-4 py-3">Email</th>
                  <th className="px-4 py-3">Program</th>
                  <th className="px-4 py-3">College</th>
                  <th className="px-4 py-3">Joined</th>
                  <th className="px-4 py-3"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                {students.map((s) => (
                  <tr key={s.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/40 transition-colors">
                    <td className="px-4 py-3 font-medium text-gray-900 dark:text-white">{s.name}</td>
                    <td className="px-4 py-3 text-gray-500 dark:text-gray-400">{s.email}</td>
                    <td className="px-4 py-3"><Badge>{s.program || "Other"}</Badge></td>
                    <td className="px-4 py-3 text-gray-500 dark:text-gray-400">{s.college || "—"}</td>
                    <td className="px-4 py-3 text-gray-500 dark:text-gray-400">{new Date(s.created_at).toLocaleDateString()}</td>
                    <td className="px-4 py-3">
                      <button
                        onClick={() => handleDelete(s.id, s.name)}
                        className="text-xs text-red-500 hover:text-red-700 dark:hover:text-red-400 font-medium"
                      >
                        Remove
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Pagination */}
      {total > 15 && (
        <div className="flex items-center justify-center gap-3 mt-4">
          <Button size="sm" variant="secondary" disabled={page === 1} onClick={() => setPage((p) => p - 1)}>← Prev</Button>
          <span className="text-sm text-gray-500 dark:text-gray-400">Page {page}</span>
          <Button size="sm" variant="secondary" disabled={students.length < 15} onClick={() => setPage((p) => p + 1)}>Next →</Button>
        </div>
      )}
    </div>
  );
};

/* ── Quiz Questions sub-panel ── */
const QuizPanel = ({ course, onClose }) => {
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ question: "", options: ["", "", "", ""], correctAnswer: "" });
  const { confirm, Dialog } = useConfirm();

  useEffect(() => {
    api.get(`/admin/quiz/${course.id}`)
      .then(({ data }) => setQuestions(data))
      .finally(() => setLoading(false));
  }, [course.id]);

  const setOpt = (i, val) =>
    setForm((f) => { const opts = [...f.options]; opts[i] = val; return { ...f, options: opts }; });

  const handleCreate = async (e) => {
    e.preventDefault();
    const opts = form.options.filter(Boolean);
    if (opts.length < 2) return alert("At least 2 options required");
    if (!opts.includes(form.correctAnswer)) return alert("Correct answer must match one of the options");
    try {
      const { data } = await api.post("/admin/quiz", { courseId: course.id, question: form.question, options: opts, correctAnswer: form.correctAnswer });
      setQuestions((q) => [data, ...q]);
      setForm({ question: "", options: ["", "", "", ""], correctAnswer: "" });
      setShowForm(false);
    } catch (err) {
      alert(err.response?.data?.message || "Failed");
    }
  };

  const handleDelete = async (id) => {
    const ok = await confirm("Delete this quiz question?");
    if (!ok) return;
    try {
      await api.delete(`/admin/quiz/${id}`);
      setQuestions((q) => q.filter((x) => x.id !== id));
    } catch (err) {
      alert(err.response?.data?.message || "Failed");
    }
  };

  const inp = "w-full px-3 py-2 text-sm rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/40";

  return (
    <div className="mt-4 bg-gray-50 dark:bg-gray-800/40 border border-gray-200 dark:border-gray-700 rounded-xl p-4">
      {Dialog}
      <div className="flex items-center justify-between mb-3">
        <p className="text-sm font-semibold text-gray-900 dark:text-white">📝 Quiz — {course.title}</p>
        <div className="flex gap-2">
          <Button size="sm" onClick={() => setShowForm((v) => !v)}>{showForm ? "Cancel" : "+ Add Q"}</Button>
          <button onClick={onClose} className="text-xs text-gray-400 hover:text-gray-600 dark:hover:text-gray-200">✕ Close</button>
        </div>
      </div>

      {showForm && (
        <form onSubmit={handleCreate} className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4 mb-4 space-y-3">
          <textarea required placeholder="Question *" value={form.question} onChange={(e) => setForm((f) => ({ ...f, question: e.target.value }))} rows={2} className={`${inp} resize-none`} />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {form.options.map((opt, i) => (
              <input key={i} placeholder={`Option ${i + 1}${i < 2 ? " *" : ""}`} value={opt} onChange={(e) => setOpt(i, e.target.value)} className={inp} />
            ))}
          </div>
          <input required placeholder="Correct answer (must match an option exactly) *" value={form.correctAnswer} onChange={(e) => setForm((f) => ({ ...f, correctAnswer: e.target.value }))} className={inp} />
          <div className="flex justify-end">
            <Button type="submit" size="sm">Save Question</Button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="space-y-2">{[1, 2].map((i) => <div key={i} className="h-10 rounded-lg shimmer-loader" />)}</div>
      ) : questions.length === 0 ? (
        <p className="text-xs text-gray-500 dark:text-gray-400 text-center py-4">No quiz questions yet.</p>
      ) : (
        <div className="space-y-2">
          {questions.map((q, i) => (
            <div key={q.id} className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-lg px-4 py-3 flex items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <p className="text-sm text-gray-900 dark:text-white">{i + 1}. {q.question}</p>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                  Options: {q.options.join(" · ")} · <span className="text-green-600 dark:text-green-400">✓ {q.correct_answer}</span>
                </p>
              </div>
              <button onClick={() => handleDelete(q.id)} className="text-xs text-red-500 hover:text-red-700 font-medium shrink-0">Delete</button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

/* ── Modules Panel ── */
const ModulesPanel = ({ course, onClose, onUpdate }) => {
  const [modTitle, setModTitle] = useState("");
  const [videoForms, setVideoForms] = useState({});
  const [editVideo, setEditVideo] = useState(null); // { moduleId, videoId, title, youtubeUrl }
  const [openMod, setOpenMod] = useState(null);
  const inp = "w-full px-3 py-2 text-sm rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/40";

  const handleAddModule = async (e) => {
    e.preventDefault();
    if (!modTitle.trim()) return;
    try {
      const { data } = await api.post(`/courses/${course.id}/modules`, { title: modTitle });
      onUpdate(data);
      setModTitle("");
    } catch (err) { alert(err.response?.data?.message || "Failed"); }
  };

  const handleAddVideo = async (e, moduleId) => {
    e.preventDefault();
    const vf = videoForms[moduleId] || {};
    if (!vf.title || !vf.youtubeUrl) return;
    try {
      const { data } = await api.post(`/courses/${course.id}/modules/${moduleId}/videos`, vf);
      onUpdate(data);
      setVideoForms((prev) => ({ ...prev, [moduleId]: { title: "", youtubeUrl: "" } }));
    } catch (err) { alert(err.response?.data?.message || "Failed"); }
  };

  const handleUpdateVideo = async (e) => {
    e.preventDefault();
    if (!editVideo) return;
    try {
      const { data } = await api.put(
        `/courses/${course.id}/modules/${editVideo.moduleId}/videos/${editVideo.videoId}`,
        { title: editVideo.title, youtubeUrl: editVideo.youtubeUrl }
      );
      onUpdate(data);
      setEditVideo(null);
    } catch (err) { alert(err.response?.data?.message || "Failed"); }
  };

  const setVF = (moduleId, key, val) =>
    setVideoForms((prev) => ({ ...prev, [moduleId]: { ...(prev[moduleId] || {}), [key]: val } }));

  return (
    <div className="mt-4 bg-gray-50 dark:bg-gray-800/40 border border-gray-200 dark:border-gray-700 rounded-xl p-4">
      <div className="flex items-center justify-between mb-3">
        <p className="text-sm font-semibold text-gray-900 dark:text-white">📦 Modules — {course.title}</p>
        <button onClick={onClose} className="text-xs text-gray-400 hover:text-gray-600 dark:hover:text-gray-200">✕ Close</button>
      </div>

      {/* Add Module */}
      <form onSubmit={handleAddModule} className="flex gap-2 mb-4">
        <input
          placeholder="New module title *"
          value={modTitle}
          onChange={(e) => setModTitle(e.target.value)}
          className={`${inp} flex-1`}
        />
        <Button type="submit" size="sm">+ Module</Button>
      </form>

      {course.modules?.length === 0 && (
        <p className="text-xs text-gray-400 dark:text-gray-500 text-center py-3">No modules yet.</p>
      )}
      <div className="space-y-2">
        {course.modules?.map((mod) => (
          <div key={mod.id} className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl overflow-hidden">
            <button
              type="button"
              onClick={() => setOpenMod((p) => p === mod.id ? null : mod.id)}
              className="w-full flex items-center justify-between px-4 py-3 text-left"
            >
              <div>
                <p className="text-sm font-semibold text-gray-900 dark:text-white">{mod.title}</p>
                <p className="text-xs text-gray-400">{mod.videos?.length || 0} videos</p>
              </div>
              <span className="text-gray-400 text-xs">{openMod === mod.id ? "▲" : "▼"}</span>
            </button>

            {openMod === mod.id && (
              <div className="border-t border-gray-100 dark:border-gray-800 px-4 pb-4 pt-3 space-y-3">
                {/* Existing videos */}
                {mod.videos?.map((v, i) => (
                  <div key={v.id || i}>
                    {editVideo?.videoId === v.id ? (
                      /* Inline edit form */
                      <form onSubmit={handleUpdateVideo} className="space-y-2 bg-primary/5 dark:bg-primary/10 rounded-lg p-3">
                        <p className="text-xs font-semibold text-primary dark:text-primary-light">Editing video {i + 1}</p>
                        <input
                          value={editVideo.title}
                          onChange={(e) => setEditVideo((ev) => ({ ...ev, title: e.target.value }))}
                          placeholder="Video title *"
                          className={inp}
                        />
                        <input
                          value={editVideo.youtubeUrl}
                          onChange={(e) => setEditVideo((ev) => ({ ...ev, youtubeUrl: e.target.value }))}
                          placeholder="YouTube URL *"
                          className={inp}
                        />
                        <div className="flex gap-2 justify-end">
                          <button type="button" onClick={() => setEditVideo(null)} className="text-xs text-gray-500 hover:text-gray-700 dark:hover:text-gray-300">Cancel</button>
                          <Button type="submit" size="sm">Save</Button>
                        </div>
                      </form>
                    ) : (
                      /* Normal video row */
                      <div className="flex items-center gap-2">
                        <span className="w-5 h-5 rounded-full bg-primary/10 text-primary text-xs flex items-center justify-center flex-shrink-0">{i + 1}</span>
                        <span className="text-sm text-gray-700 dark:text-gray-300 truncate flex-1">{v.title}</span>
                        <button
                          type="button"
                          onClick={() => setEditVideo({ moduleId: mod.id, videoId: v.id, title: v.title, youtubeUrl: v.youtubeUrl })}
                          className="text-xs text-primary hover:text-primary/80 font-medium shrink-0"
                        >
                          Edit
                        </button>
                      </div>
                    )}
                  </div>
                ))}

                {/* Add video form */}
                <form onSubmit={(e) => handleAddVideo(e, mod.id)} className="space-y-2 pt-2 border-t border-gray-100 dark:border-gray-800">
                  <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase">Add Video</p>
                  <input
                    placeholder="Video title *"
                    value={videoForms[mod.id]?.title || ""}
                    onChange={(e) => setVF(mod.id, "title", e.target.value)}
                    className={inp}
                  />
                  <input
                    placeholder="YouTube URL * (e.g. https://youtu.be/xxxxx)"
                    value={videoForms[mod.id]?.youtubeUrl || ""}
                    onChange={(e) => setVF(mod.id, "youtubeUrl", e.target.value)}
                    className={inp}
                  />
                  <div className="flex justify-end">
                    <Button type="submit" size="sm">+ Add Video</Button>
                  </div>
                </form>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

/* ── Courses Tab ── */
const CoursesTab = () => {
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [quizCourse, setQuizCourse] = useState(null);
  const [moduleCourse, setModuleCourse] = useState(null);
  const [form, setForm] = useState({ title: "", description: "", price: "", thumbnail: "" });
  const { confirm, Dialog } = useConfirm();

  useEffect(() => {
    api.get("/courses").then(({ data }) => setCourses(data)).finally(() => setLoading(false));
  }, []);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.post("/courses", { ...form, price: Number(form.price) || 0 });
      setCourses((c) => [data, ...c]);
      setForm({ title: "", description: "", price: "", thumbnail: "" });
      setShowForm(false);
    } catch (err) {
      alert(err.response?.data?.message || "Failed");
    }
  };

  const handleDelete = async (id, title) => {
    const ok = await confirm(`Delete course "${title}"?`);
    if (!ok) return;
    try {
      await api.delete(`/courses/${id}`);
      setCourses((c) => c.filter((x) => x.id !== id));
      if (quizCourse?.id === id) setQuizCourse(null);
    } catch (err) {
      alert(err.response?.data?.message || "Failed");
    }
  };

  const inp = "w-full px-3 py-2 text-sm rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/40";

  return (
    <div>
      {Dialog}
      <div className="flex justify-end mb-4">
        <Button size="sm" onClick={() => setShowForm((v) => !v)}>{showForm ? "Cancel" : "+ Add Course"}</Button>
      </div>

      {showForm && (
        <form onSubmit={handleCreate} className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 mb-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input required placeholder="Title *" value={form.title} onChange={set("title")} className={inp} />
          <input type="number" min="0" placeholder="Price (₹)" value={form.price} onChange={set("price")} className={inp} />
          <input placeholder="Thumbnail URL" value={form.thumbnail} onChange={set("thumbnail")} className={inp} />
          <textarea required placeholder="Description *" value={form.description} onChange={set("description")} rows={2} className={`${inp} sm:col-span-2 resize-none`} />
          <div className="sm:col-span-2 flex justify-end">
            <Button type="submit" size="sm">Save Course</Button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="space-y-3">{[1, 2].map((i) => <div key={i} className="h-16 rounded-xl shimmer-loader border border-gray-200 dark:border-gray-800" />)}</div>
      ) : courses.length === 0 ? (
        <p className="text-sm text-gray-500 dark:text-gray-400 text-center py-8">No courses yet.</p>
      ) : (
        <div className="space-y-3">
          {courses.map((c) => (
            <div key={c.id}>
              <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl px-5 py-4 flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <p className="font-medium text-gray-900 dark:text-white truncate">{c.title}</p>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                    By {c.profiles?.name || "Unknown"} · {c.modules?.length || 0} modules · ₹{c.price || 0}
                  </p>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <button
                    onClick={() => setModuleCourse((prev) => prev?.id === c.id ? null : c)}
                    className="text-xs text-emerald-600 hover:text-emerald-700 dark:text-emerald-400 font-medium"
                  >
                    {moduleCourse?.id === c.id ? "Hide Modules" : "Manage Modules"}
                  </button>
                  <button
                    onClick={() => setQuizCourse((prev) => prev?.id === c.id ? null : c)}
                    className="text-xs text-primary hover:text-primary/80 font-medium"
                  >
                    {quizCourse?.id === c.id ? "Hide Quiz" : "Manage Quiz"}
                  </button>
                  <button
                    onClick={() => handleDelete(c.id, c.title)}
                    className="text-xs text-red-500 hover:text-red-700 font-medium"
                  >
                    Delete
                  </button>
                </div>
              </div>
              {moduleCourse?.id === c.id && (
                <ModulesPanel
                  course={moduleCourse}
                  onClose={() => setModuleCourse(null)}
                  onUpdate={(updated) => {
                    setCourses((prev) => prev.map((x) => x.id === updated.id ? updated : x));
                    setModuleCourse(updated);
                  }}
                />
              )}
              {quizCourse?.id === c.id && (
                <QuizPanel course={c} onClose={() => setQuizCourse(null)} />
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

/* ── Careers Tab ── */
const CareersTab = () => {
  const [careers, setCareers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ title: "", company: "", location: "Remote", type: "Full-time", field: "", salary: "", description: "", applyLink: "", deadline: "", openings: 1 });
  const { confirm, Dialog } = useConfirm();

  const load = () => api.get("/admin/careers").then(({ data }) => setCareers(data)).finally(() => setLoading(false));
  useEffect(() => { load(); }, []);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.post("/admin/careers", { ...form, openings: Number(form.openings) });
      setCareers((c) => [data, ...c]);
      setForm({ title: "", company: "", location: "Remote", type: "Full-time", field: "", salary: "", description: "", applyLink: "", deadline: "", openings: 1 });
      setShowForm(false);
    } catch (err) {
      alert(err.response?.data?.message || "Failed");
    }
  };

  const handleDelete = async (id, title) => {
    const ok = await confirm(`Delete career "${title}"?`);
    if (!ok) return;
    try {
      await api.delete(`/admin/careers/${id}`);
      setCareers((c) => c.filter((x) => x.id !== id));
    } catch (err) {
      alert(err.response?.data?.message || "Failed");
    }
  };

  const inp = "w-full px-3 py-2 text-sm rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/40";

  return (
    <div>
      {Dialog}
      <div className="flex justify-end mb-4">
        <Button size="sm" onClick={() => setShowForm((v) => !v)}>{showForm ? "Cancel" : "+ Add Career"}</Button>
      </div>

      {showForm && (
        <form onSubmit={handleCreate} className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 mb-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input required placeholder="Job Title *" value={form.title} onChange={set("title")} className={inp} />
          <input required placeholder="Company *" value={form.company} onChange={set("company")} className={inp} />
          <input required placeholder="Field (e.g. Engineering, BCA) *" value={form.field} onChange={set("field")} className={inp} />
          <input placeholder="Location" value={form.location} onChange={set("location")} className={inp} />
          <select value={form.type} onChange={set("type")} className={inp}>
            {["Full-time", "Part-time", "Internship", "Contract"].map((t) => <option key={t}>{t}</option>)}
          </select>
          <input placeholder="Salary (e.g. ₹10–15 LPA)" value={form.salary} onChange={set("salary")} className={inp} />
          <input placeholder="Apply Link" value={form.applyLink} onChange={set("applyLink")} className={inp} />
          <input placeholder="Deadline (e.g. 2025-06-30)" value={form.deadline} onChange={set("deadline")} className={inp} />
          <input type="number" min="1" placeholder="Openings" value={form.openings} onChange={set("openings")} className={inp} />
          <textarea placeholder="Description" value={form.description} onChange={set("description")} rows={2} className={`${inp} sm:col-span-2 resize-none`} />
          <div className="sm:col-span-2 flex justify-end">
            <Button type="submit" size="sm">Save Career</Button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="space-y-3">{[1, 2].map((i) => <div key={i} className="h-16 rounded-xl shimmer-loader border border-gray-200 dark:border-gray-800" />)}</div>
      ) : careers.length === 0 ? (
        <p className="text-sm text-gray-500 dark:text-gray-400 text-center py-8">No careers yet. Add one above.</p>
      ) : (
        <div className="space-y-3">
          {careers.map((c) => (
            <div key={c.id} className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl px-5 py-4 flex items-center justify-between gap-4">
              <div className="min-w-0">
                <p className="font-medium text-gray-900 dark:text-white truncate">{c.title}</p>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                  {c.company} · {c.type} · {c.field} · {c.location}
                </p>
              </div>
              <button onClick={() => handleDelete(c.id, c.title)} className="text-xs text-red-500 hover:text-red-700 font-medium shrink-0">Delete</button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

/* ── Workshops Tab ── */
const EMPTY_WORKSHOP = { title: "", instructor: "", date: "", time: "", duration: "", live_link_type: "youtube", live_link: "", description: "", thumbnail: "", topics: "" };

const LINK_TYPES = [
  { value: "youtube", label: "YouTube Live" },
  { value: "zoom", label: "Zoom Meeting" },
  { value: "meet", label: "Google Meet" },
  { value: "other", label: "Other Link" },
];

const WorkshopsTab = () => {
  const [workshops, setWorkshops] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [activeTab, setActiveTab] = useState("upcoming");
  const [expandedId, setExpandedId] = useState(null);
  const [form, setForm] = useState(EMPTY_WORKSHOP);
  const { confirm, Dialog } = useConfirm();

  const loadWorkshops = () => api.get("/workshops").then(({ data }) => setWorkshops(data)).catch(() => setWorkshops([])).finally(() => setLoading(false));
  useEffect(() => { loadWorkshops(); }, []);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        ...form,
        topics: form.topics ? form.topics.split("\n").map(t => t.trim()).filter(Boolean) : [],
      };
      const { data } = await api.post("/workshops", payload);
      setWorkshops((prev) => [data, ...prev]);
      await loadWorkshops();
      setForm(EMPTY_WORKSHOP);
      setShowForm(false);
    } catch (err) {
      alert(err.response?.data?.message || "Server error");
    }
  };

  const handleDelete = async (id, title) => {
    const ok = await confirm(`Delete "${title}"?`);
    if (!ok) return;
    try {
      await api.delete(`/workshops/${id}`);
      setWorkshops((prev) => prev.filter((x) => x.id !== id));
    } catch { alert("Failed to delete"); }
  };

  const inp = "w-full px-3 py-2.5 text-sm rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/40";

  const now = new Date();
  const upcoming = workshops.filter(w => {
    if (!w.date) return true;
    const d = new Date(`${w.date}T${w.time || "23:59"}`);
    return d >= now;
  });
  const completed = workshops.filter(w => {
    if (!w.date) return false;
    const d = new Date(`${w.date}T${w.time || "23:59"}`);
    return d < now;
  });
  const list = activeTab === "upcoming" ? upcoming : completed;

  return (
    <div>
      {Dialog}

      {/* Header row */}
      <div className="flex items-center justify-between mb-5">
        <div className="flex gap-0 border-b border-gray-200 dark:border-gray-700">
          {["upcoming", "completed"].map(t => (
            <button
              key={t}
              onClick={() => setActiveTab(t)}
              className={`px-4 py-2 text-sm font-semibold capitalize border-b-2 transition-colors ${
                activeTab === t
                  ? "border-primary text-primary"
                  : "border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200"
              }`}
            >
              {t}
            </button>
          ))}
        </div>
        <button
          onClick={() => setShowForm(true)}
          className="px-4 py-2 bg-gray-900 dark:bg-white text-white dark:text-gray-900 text-sm font-semibold rounded-lg hover:opacity-90 transition-opacity"
        >
          Schedule a workshop
        </button>
      </div>

      {/* Slide-in form overlay */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-sm" onClick={() => setShowForm(false)}>
          <div
            className="relative w-full max-w-lg h-full bg-white dark:bg-gray-900 shadow-2xl overflow-y-auto"
            onClick={e => e.stopPropagation()}
          >
            {/* Form header */}
            <div className="sticky top-0 bg-white dark:bg-gray-900 border-b border-gray-100 dark:border-gray-800 px-6 py-4 flex items-center justify-between z-10">
              <h2 className="text-base font-bold text-gray-900 dark:text-white">Create Workshop</h2>
              <button onClick={() => setShowForm(false)} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 text-xl leading-none">✕</button>
            </div>

            <form onSubmit={handleCreate} className="px-6 py-5 space-y-4">
              {/* Title */}
              <div>
                <input
                  required
                  placeholder="Add title *"
                  maxLength={100}
                  value={form.title}
                  onChange={set("title")}
                  className={`${inp} text-base font-medium`}
                />
                <p className="text-right text-[10px] text-gray-400 mt-0.5">{form.title.length} / 100</p>
              </div>

              {/* Thumbnail */}
              <div>
                <label className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide block mb-1">Thumbnail URL</label>
                <input placeholder="https://... (1280×720 recommended)" value={form.thumbnail} onChange={set("thumbnail")} className={inp} />
                {form.thumbnail && (
                  <img src={form.thumbnail} alt="preview" className="mt-2 w-full h-32 object-cover rounded-lg border border-gray-200 dark:border-gray-700" />
                )}
              </div>

              {/* Platform */}
              <div>
                <label className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide block mb-1">Meeting Platform</label>
                <select value={form.live_link_type} onChange={set("live_link_type")} className={inp}>
                  {LINK_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
                </select>
              </div>

              {/* Date & Time */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide block mb-1">Date *</label>
                  <input required type="date" value={form.date} onChange={set("date")} className={inp} />
                </div>
                <div>
                  <label className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide block mb-1">Start Time *</label>
                  <input required type="time" value={form.time} onChange={set("time")} className={inp} />
                </div>
              </div>

              {/* Duration */}
              <div>
                <label className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide block mb-1">Duration</label>
                <input placeholder="e.g. 1 hr 30 mins" value={form.duration} onChange={set("duration")} className={inp} />
              </div>

              {/* Meeting link */}
              <div>
                <label className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide block mb-1">Meeting Link</label>
                <input placeholder="Enter external meeting link" value={form.live_link} onChange={set("live_link")} className={inp} />
                <p className="text-[11px] text-gray-400 mt-1">Shown to registered students when session is live.</p>
              </div>

              {/* Instructor */}
              <div>
                <label className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide block mb-1">Instructor / Host *</label>
                <input required placeholder="Instructor name" value={form.instructor} onChange={set("instructor")} className={inp} />
              </div>

              {/* Description */}
              <div>
                <label className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide block mb-1">Description</label>
                <textarea placeholder="Add description (optional)" value={form.description} onChange={set("description")} rows={3} className={`${inp} resize-none`} />
              </div>

              {/* Topics */}
              <div>
                <label className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide block mb-1">Topics Covered (one per line)</label>
                <textarea
                  placeholder={"React Hooks\nState Management\nAPI Integration"}
                  value={form.topics}
                  onChange={set("topics")}
                  rows={3}
                  className={`${inp} resize-none`}
                />
              </div>

              <div className="pt-2">
                <button type="submit" className="w-full py-2.5 bg-primary hover:bg-primary/90 text-white font-semibold rounded-lg transition-colors">
                  Schedule Workshop
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* List */}
      {loading ? (
        <div className="space-y-3">{[1, 2].map(i => <div key={i} className="h-16 rounded-xl shimmer-loader border border-gray-200 dark:border-gray-800" />)}</div>
      ) : list.length === 0 ? (
        <div className="text-center py-20 border border-dashed border-gray-200 dark:border-gray-700 rounded-2xl">
          <div className="text-5xl mb-3">📅</div>
          <p className="font-semibold text-gray-700 dark:text-gray-300">You do not have any {activeTab} workshops yet...</p>
          {activeTab === "upcoming" && (
            <p className="text-sm text-gray-400 mt-1">
              To schedule a workshop, simply click{" "}
              <button onClick={() => setShowForm(true)} className="text-primary hover:underline font-medium">schedule a workshop</button>
            </p>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {list.map(w => (
            <div key={w.id} className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl overflow-hidden">
              <div className="px-5 py-4 flex items-center gap-4">
                {w.thumbnail && (
                  <img src={w.thumbnail} alt={w.title} className="w-14 h-14 rounded-lg object-cover shrink-0 border border-gray-100 dark:border-gray-800" />
                )}
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-gray-900 dark:text-white truncate">{w.title}</p>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                    {w.instructor} · {w.date ? new Date(w.date).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" }) : ""} · {w.time} {w.duration ? `· ${w.duration}` : ""}
                  </p>
                  <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                    <span className="text-[11px] text-gray-400">{w.participants?.length || 0} registered</span>
                    {w.live_link && (
                      <a href={w.live_link} target="_blank" rel="noopener noreferrer"
                        className="text-[11px] text-primary hover:underline font-medium"
                        onClick={e => e.stopPropagation()}
                      >
                        🔗 {LINK_TYPES.find(t => t.value === w.live_link_type)?.label || "Link"}
                      </a>
                    )}
                    <button
                      onClick={() => setExpandedId(p => p === w.id ? null : w.id)}
                      className="text-[11px] text-gray-400 hover:text-primary"
                    >
                      {expandedId === w.id ? "Hide registrations" : "View registrations"}
                    </button>
                  </div>
                </div>
                <button onClick={() => handleDelete(w.id, w.title)} className="text-xs text-red-500 hover:text-red-700 font-medium shrink-0">Delete</button>
              </div>

              {expandedId === w.id && (
                <div className="border-t border-gray-100 dark:border-gray-800 bg-gray-50 dark:bg-gray-950/30 px-5 py-4">
                  {!w.participants?.length ? (
                    <p className="text-xs text-gray-400 text-center py-2">No registrations yet.</p>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                      {w.participants.map(p => (
                        <div key={p.id} className="flex items-center gap-2 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-lg px-3 py-2">
                          <div className="w-7 h-7 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xs font-bold shrink-0">{p.name?.charAt(0)}</div>
                          <div className="min-w-0">
                            <p className="text-xs font-medium text-gray-900 dark:text-white truncate">{p.name}</p>
                            <p className="text-[10px] text-gray-400 truncate">{p.email}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

/* ── Interview Questions Tab ── */
const InterviewTab = () => {
  const [questions, setQuestions] = useState([]);
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ question: "", answer: "", difficulty: "Medium", category: "", tags: "", courseId: "" });
  const { confirm, Dialog } = useConfirm();

  useEffect(() => {
    Promise.all([api.get("/admin/interview"), api.get("/courses")])
      .then(([qRes, cRes]) => { setQuestions(qRes.data); setCourses(cRes.data); })
      .finally(() => setLoading(false));
  }, []);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        ...form,
        tags: form.tags.split(",").map((t) => t.trim()).filter(Boolean),
        courseId: form.courseId || null,
      };
      const { data } = await api.post("/admin/interview", payload);
      setQuestions((q) => [data, ...q]);
      setForm({ question: "", answer: "", difficulty: "Medium", category: "", tags: "", courseId: "" });
      setShowForm(false);
    } catch (err) {
      alert(err.response?.data?.message || "Failed");
    }
  };

  const handleDelete = async (id) => {
    const ok = await confirm("Delete this interview question?");
    if (!ok) return;
    try {
      await api.delete(`/admin/interview/${id}`);
      setQuestions((q) => q.filter((x) => x.id !== id));
    } catch (err) {
      alert(err.response?.data?.message || "Failed");
    }
  };

  const inp = "w-full px-3 py-2 text-sm rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/40";

  return (
    <div>
      {Dialog}
      <div className="flex justify-end mb-4">
        <Button size="sm" onClick={() => setShowForm((v) => !v)}>{showForm ? "Cancel" : "+ Add Question"}</Button>
      </div>

      {showForm && (
        <form onSubmit={handleCreate} className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 mb-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
          <textarea required placeholder="Question *" value={form.question} onChange={set("question")} rows={2} className={`${inp} sm:col-span-2 resize-none`} />
          <textarea required placeholder="Answer *" value={form.answer} onChange={set("answer")} rows={3} className={`${inp} sm:col-span-2 resize-none`} />
          <input required placeholder="Category (e.g. React, OS, DBMS) *" value={form.category} onChange={set("category")} className={inp} />
          <select value={form.difficulty} onChange={set("difficulty")} className={inp}>
            {["Easy", "Medium", "Hard"].map((d) => <option key={d}>{d}</option>)}
          </select>
          <input placeholder="Tags (comma-separated)" value={form.tags} onChange={set("tags")} className={inp} />
          <select value={form.courseId} onChange={set("courseId")} className={inp}>
            <option value="">General (no course)</option>
            {courses.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
          </select>
          <div className="sm:col-span-2 flex justify-end">
            <Button type="submit" size="sm">Save Question</Button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="space-y-3">{[1, 2, 3].map((i) => <div key={i} className="h-16 rounded-xl shimmer-loader border border-gray-200 dark:border-gray-800" />)}</div>
      ) : questions.length === 0 ? (
        <p className="text-sm text-gray-500 dark:text-gray-400 text-center py-8">No questions yet. Add one above.</p>
      ) : (
        <div className="space-y-3">
          {questions.map((q) => (
            <div key={q.id} className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl px-5 py-4 flex items-start justify-between gap-4">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap gap-2 mb-1">
                  <Badge color={DIFF_COLOR[q.difficulty]}>{q.difficulty}</Badge>
                  <span className="text-xs bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 px-2 py-0.5 rounded-md">{q.category}</span>
                  {q.course_id && <span className="text-xs text-primary dark:text-primary-light bg-primary/10 px-2 py-0.5 rounded-md">📚 {q.courses?.title}</span>}
                </div>
                <p className="text-sm text-gray-900 dark:text-white line-clamp-2">{q.question}</p>
              </div>
              <button onClick={() => handleDelete(q.id)} className="text-xs text-red-500 hover:text-red-700 font-medium shrink-0 mt-1">Delete</button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

/* ── Main AdminPanel ── */
const TABS = [
  { id: "students", label: "👥 Students" },
  { id: "courses", label: "📚 Courses" },
  { id: "workshops", label: "🏢 Workshops" },
  { id: "careers", label: "💼 Careers" },
  { id: "interview", label: "🎯 Interview Qs" },
];

const AdminPanel = () => {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [tab, setTab] = useState("students");
  const [stats, setStats] = useState(null);

  useEffect(() => {
    if (!loading && user && user.role !== "admin") navigate("/dashboard");
  }, [user, loading, navigate]);

  useEffect(() => {
    if (user?.role === "admin") {
      api.get("/admin/stats").then(({ data }) => setStats(data)).catch(() => {});
    }
  }, [user]);

  if (loading || !user) return null;

  return (
    <section className="animate-fade-up">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Admin Panel</h1>
        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">Manage students, courses, careers, and interview questions.</p>
      </div>

      {/* Stats */}
      {stats && (
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mb-6">
          {[
            { label: "Students", value: stats.students, icon: "👥" },
            { label: "Courses", value: stats.courses, icon: "📚" },
            { label: "Enrollments", value: stats.enrollments, icon: "📋" },
            { label: "Careers", value: stats.careers, icon: "💼" },
            { label: "Interview Qs", value: stats.interviewQs, icon: "🎯" },
          ].map((s) => (
            <div key={s.label} className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4 text-center">
              <span className="text-xl">{s.icon}</span>
              <p className="mt-1 text-xl font-bold text-gray-900 dark:text-white">{s.value}</p>
              <p className="text-xs text-gray-500 dark:text-gray-400">{s.label}</p>
            </div>
          ))}
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-1 bg-gray-100 dark:bg-gray-800 rounded-xl p-1 w-fit mb-6 flex-wrap">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`px-4 py-1.5 text-sm font-medium rounded-lg transition-colors ${
              tab === t.id
                ? "bg-white dark:bg-gray-700 text-gray-900 dark:text-white shadow-sm"
                : "text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "students" && <StudentsTab />}
      {tab === "courses" && <CoursesTab />}
      {tab === "workshops" && <WorkshopsTab />}
      {tab === "careers" && <CareersTab />}
      {tab === "interview" && <InterviewTab />}
    </section>
  );
};

export default AdminPanel;
