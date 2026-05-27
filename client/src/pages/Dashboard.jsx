import { useEffect, useState } from "react";
import PageHeader from "../components/PageHeader";
import { useAuth } from "../context/AuthContext";
import api from "../services/api";
import Button from "../components/ui/Button";
import Badge from "../components/ui/Badge";
import "./Dashboard.css";

/* ── Mini SVG bar chart ─────────────────────────────── */
const ProgressChart = ({ courses }) => {
  if (!courses.length) return null;
  const bars = courses.slice(0, 6);
  const maxW = 200;
  return (
    <div className="db-chart">
      <p className="db-chart-title">Course Progress Overview</p>
      <div className="db-chart-bars">
        {bars.map((item, i) => (
          <div key={item._id} className="db-chart-row">
            <span className="db-chart-label">
              {item.courseId?.title?.slice(0, 18) || `Course ${i + 1}`}
            </span>
            <div className="db-chart-track">
              <div
                className="db-chart-fill"
                style={{
                  width: `${(item.progress / 100) * maxW}px`,
                  animationDelay: `${i * 80}ms`,
                }}
              />
            </div>
            <span className="db-chart-pct">{item.progress}%</span>
          </div>
        ))}
      </div>
    </div>
  );
};

/* ── Stat card ──────────────────────────────────────── */
const StatCard = ({ icon, label, value, sub, gradient }) => (
  <div className={`db-stat-card ${gradient}`}>
    <div className="db-stat-icon">{icon}</div>
    <div>
      <p className="db-stat-label">{label}</p>
      <p className="db-stat-value">{value}</p>
      {sub && <p className="db-stat-sub">{sub}</p>}
    </div>
  </div>
);

/* ── Main Dashboard ─────────────────────────────────── */
const Dashboard = () => {
  const { user } = useAuth();
  const [myCourses, setMyCourses] = useState([]);
  const [courseForm, setCourseForm] = useState({ title: "", description: "", price: 0, thumbnail: "" });
  const [status, setStatus] = useState("");

  const avgProgress = myCourses.length
    ? Math.round(myCourses.reduce((s, c) => s + (c.progress || 0), 0) / myCourses.length)
    : 0;

  const completed = myCourses.filter((c) => c.progress >= 100).length;

  useEffect(() => {
    if (user?.role !== "student") return;
    api.get("/enroll/mycourses")
      .then(({ data }) => setMyCourses(data))
      .catch(() => setStatus("Could not load your enrolled courses."));
  }, [user]);

  const handleCreateCourse = async (e) => {
    e.preventDefault();
    try {
      await api.post("/courses", {
        ...courseForm,
        lessons: [{ title: "Introduction", videoUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ", notes: "Add your lesson notes here" }],
      });
      setStatus("Course created successfully.");
      setCourseForm({ title: "", description: "", price: 0, thumbnail: "" });
    } catch (err) {
      setStatus(err.response?.data?.message || "Could not create course");
    }
  };

  const handleDownloadCertificate = async (courseId) => {
    try {
      const res = await api.get(`/certificates/${courseId}`, { responseType: "blob" });
      const url = URL.createObjectURL(new Blob([res.data], { type: "application/pdf" }));
      Object.assign(document.createElement("a"), { href: url, download: "certificate.pdf" }).click();
      URL.revokeObjectURL(url);
      setStatus("Certificate downloaded.");
    } catch {
      setStatus("Unable to generate certificate.");
    }
  };

  const currentLoginText = user?.lastLoginAt ? new Date(user.lastLoginAt).toLocaleString() : "Unavailable";

  return (
    <section className="db-page">
      <PageHeader
        eyebrow="Dashboard"
        title={user?.role === "instructor" ? "Instructor Workspace" : "Student Workspace"}
        description="Manage your learning, track progress, and stay productive."
      />

      {/* ── Profile hero ── */}
      <div className="db-profile-card">
        <div className="db-avatar overflow-hidden">
          {user?.avatar_url ? (
            <img src={user.avatar_url} alt={user.name} className="w-full h-full object-cover" />
          ) : (
            user?.name?.charAt(0)?.toUpperCase() || "U"
          )}
        </div>
        <div className="db-profile-info">
          <p className="db-profile-name">{user?.name}</p>
          <p className="db-profile-email">{user?.email}</p>
          <div className="db-profile-meta">
            <Badge color={user?.role === "instructor" ? "blue" : "green"} className="capitalize">
              {user?.role}
            </Badge>
            <span className="db-login-time">Last login: {currentLoginText}</span>
          </div>
        </div>
        <div className="db-profile-ai-badge">
          <span>🤖</span> AI Assistant Active
        </div>
      </div>

      {/* ── Stat cards ── */}
      <div className="db-stats-grid">
        <StatCard icon="📚" label="Enrolled Courses" value={myCourses.length || "—"} gradient="db-grad-teal" />
        <StatCard icon="📈" label="Avg Progress" value={`${avgProgress}%`} sub="across all courses" gradient="db-grad-blue" />
        <StatCard icon="🏆" label="Completed" value={completed} sub="courses finished" gradient="db-grad-purple" />
        <StatCard icon="⚡" label="Quick Access" value="Interview Prep" gradient="db-grad-amber"
          sub={<Button size="sm" to="/interview-prep" className="mt-1">Open →</Button>}
        />
      </div>

      {/* ── Student view ── */}
  {user?.role === "student" && (
        <>
          <ProgressChart courses={myCourses} />

          <div className="db-section-card">
            <h3 className="db-section-title">My Courses</h3>

            {myCourses.length ? (
              <div className="db-course-list">
                {myCourses.map((item) => (
                  <div key={item._id} className="db-course-row">
                    <div className="db-course-info">
                      <p className="db-course-title">{item.courseId?.title || "Course unavailable"}</p>
                      <div className="db-progress-row">
                        <div className="db-progress-track">
                          <div className="db-progress-fill" style={{ width: `${item.progress}%` }} />
                        </div>
                        <span className="db-progress-pct">{item.progress}%</span>
                        {item.progress >= 100 && <Badge color="success">✓ Done</Badge>}
                      </div>
                    </div>
                    <div className="db-course-actions">
                      <Button variant="outline" size="sm" to={`/courses/${item.courseId?._id}/quiz`}>Quiz</Button>
                      <Button size="sm" onClick={() => handleDownloadCertificate(item.courseId?._id)}>Certificate</Button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="db-empty">
                <span>📭</span>
                <p>No enrollments yet. Browse courses to get started.</p>
                <Button size="sm" to="/courses">Browse Courses</Button>
              </div>
            )}
          </div>
        </>
      )}

      {/* ── Instructor view ── */}
      {user?.role === "instructor" && (
        <div className="db-section-card">
          <h3 className="db-section-title">Create New Course</h3>
          <form className="db-form" onSubmit={handleCreateCourse}>
            {[
              { placeholder: "Course title", key: "title", type: "text", required: true },
              { placeholder: "Thumbnail URL", key: "thumbnail", type: "text" },
            ].map(({ placeholder, key, type, required }) => (
              <input
                key={key}
                type={type}
                placeholder={placeholder}
                className="input-base"
                value={courseForm[key]}
                onChange={(e) => setCourseForm({ ...courseForm, [key]: e.target.value })}
                required={required}
              />
            ))}
            <textarea
              placeholder="Course description"
              rows={4}
              className="input-base"
              value={courseForm.description}
              onChange={(e) => setCourseForm({ ...courseForm, description: e.target.value })}
              required
            />
            <input
              type="number" min="0" placeholder="Price (0 = free)"
              className="input-base"
              value={courseForm.price}
              onChange={(e) => setCourseForm({ ...courseForm, price: Number(e.target.value) })}
            />
            <Button type="submit" size="lg">Create Course</Button>
          </form>
        </div>
      )}

      {/* ── Status ── */}
      {status && (
        <div className="db-status">
          <span>ℹ️</span> {status}
        </div>
      )}
    </section>
  );
};

export default Dashboard;
