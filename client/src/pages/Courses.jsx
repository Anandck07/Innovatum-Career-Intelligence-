import { useEffect, useState } from "react";
import CourseCard from "../components/CourseCard";
import PageHeader from "../components/PageHeader";
import api from "../services/api";

const Courses = () => {
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadCourses = async () => {
      try {
        const { data } = await api.get("/courses");
        setCourses(data);
      } catch {
        setError("Could not load courses. Please check backend server.");
      } finally {
        setLoading(false);
      }
    };

    loadCourses();
  }, []);

  if (loading) {
    return (
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="shimmer-loader h-10 w-56 rounded-xl" />
        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div key={idx} className="shimmer-loader h-72 rounded-2xl" />
          ))}
        </div>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <PageHeader
        eyebrow="Course catalog"
        title="Find your next skill track"
        description="Choose practical courses designed for job-ready outcomes and consistent learning momentum."
      />

      <div className="mb-6 flex flex-wrap gap-2">
        <span className="rounded-full bg-primary/10 px-3 py-1.5 text-xs font-semibold text-primary dark:bg-primary/20 dark:text-primary-light">Hands-on</span>
        <span className="rounded-full bg-sky-100 px-3 py-1.5 text-xs font-semibold text-sky-700 dark:bg-sky-900/40 dark:text-sky-300">Beginner Friendly</span>
        <span className="rounded-full bg-emerald-100 px-3 py-1.5 text-xs font-semibold text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300">Quiz Included</span>
      </div>

      {error && (
        <p className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
          {error}
        </p>
      )}

      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {courses.length ? (
          courses.map((course) => <CourseCard key={course.id} course={course} />)
        ) : (
          <p className="rounded-2xl border border-slate-200 bg-white p-6 text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
            No courses yet. New learning paths are coming soon.
          </p>
        )}
      </div>

      <aside className="mt-8 rounded-2xl border border-primary/20 bg-gradient-to-r from-primary/5 to-accent/5 p-5">
        <h3 className="text-lg font-bold text-slate-900 dark:text-white">Need help choosing?</h3>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
          Start with a free course, complete the quiz, and then move to premium tracks once you build momentum.
        </p>
      </aside>
    </section>
  );
};

export default Courses;
