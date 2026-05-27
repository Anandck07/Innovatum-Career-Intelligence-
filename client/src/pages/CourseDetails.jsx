import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import api from "../services/api";
import "./CourseDetails.css";

/* Extract YouTube video ID from any YouTube URL format */
const getYouTubeId = (url) => {
  if (!url) return null;
  try {
    const u = new URL(url);
    if (u.hostname.includes("youtu.be")) return u.pathname.slice(1).split("?")[0];
    if (u.hostname.includes("youtube.com")) {
      if (u.pathname.includes("/embed/")) return u.pathname.split("/embed/")[1].split("?")[0];
      return u.searchParams.get("v");
    }
  } catch {
    // fallback regex for malformed URLs
    const m = url.match(/(?:v=|youtu\.be\/|embed\/)([a-zA-Z0-9_-]{11})/);
    return m ? m[1] : null;
  }
  return null;
};

const CourseDetails = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const [course, setCourse] = useState(null);
  const [message, setMessage] = useState("");
  const [activeVideo, setActiveVideo] = useState(null); // { title, youtubeUrl }
  const [openModules, setOpenModules] = useState({});

  useEffect(() => {
    api.get(`/courses/${id}`)
      .then(({ data }) => {
        setCourse(data);
        // Auto-open first module and select first video
        if (data.modules?.length) {
          setOpenModules({ 0: true });
          if (data.modules[0].videos?.length) {
            setActiveVideo(data.modules[0].videos[0]);
          }
        }
      })
      .catch(() => setMessage("Course not found."));
  }, [id]);

  const handleEnroll = async () => {
    if (!user) { setMessage("Please login to enroll."); return; }
    try {
      await api.post("/enroll", { courseId: id });
      setMessage("Enrollment successful.");
    } catch (err) {
      setMessage(err.response?.data?.message || "Could not enroll.");
    }
  };

  const toggleModule = (idx) =>
    setOpenModules((prev) => ({ ...prev, [idx]: !prev[idx] }));

  const videoId = getYouTubeId(activeVideo?.youtubeUrl);

  if (!course) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="w-10 h-10 border-4 border-primary/30 border-t-primary rounded-full animate-spin" />
      </div>
    );
  }

  const totalVideos = course.modules?.reduce((a, m) => a + (m.videos?.length || 0), 0) || 0;

  return (
    <section className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 animate-fade-up">
      {/* Course title */}
      <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-1">{course.title}</h1>
      <p className="text-lg text-gray-500 dark:text-gray-400 mb-6">
        By <span className="text-primary dark:text-primary-light font-medium">{course.profiles?.name || "Innovatum"}</span>
      </p>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Left: Video Player */}
        <div className="lg:col-span-2 space-y-4">
          {/* YouTube embed */}
          <div
            className="relative w-full rounded-2xl overflow-hidden bg-black"
            style={{ aspectRatio: "16/9" }}
          >
            {videoId ? (
              <iframe
                key={videoId}
                src={`https://www.youtube.com/embed/${videoId}?modestbranding=1&rel=0&iv_load_policy=3`}
                title={activeVideo?.title}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                allowFullScreen
                className="absolute inset-0 w-full h-full"
                style={{ border: "none" }}
              />
            ) : (
              <div className="absolute inset-0 flex flex-col items-center justify-center text-gray-400">
                <span className="text-5xl mb-3">▶</span>
                <p className="text-sm">Select a video to start watching</p>
              </div>
            )}
          </div>

          {/* Active video title */}
          {activeVideo && (
            <div>
              <p className="text-xl font-semibold text-gray-900 dark:text-white">{activeVideo.title}</p>
              <p className="text-lg text-gray-500 dark:text-gray-400 mt-0.5">{course.title}</p>
            </div>
          )}

          {/* Description */}
          <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 p-5">
            <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">Course Description</h3>
            <p className="text-lg text-gray-600 dark:text-gray-400 leading-relaxed">{course.description}</p>
          </div>

          {/* Enroll */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleEnroll}
              className="px-6 py-2.5 text-lg font-semibold text-white bg-primary rounded-xl hover:bg-primary/90 transition-colors"
            >
              Enroll Now — {course.price > 0 ? `₹${course.price}` : "Free"}
            </button>
            {message && (
              <p className="text-sm text-blue-600 dark:text-blue-400">{message}</p>
            )}
          </div>
        </div>

        {/* Right: Course Content Sidebar */}
        <div className="lg:col-span-1">
          <div className="sticky top-20 bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 overflow-hidden">
            {/* Header */}
            <div className="px-5 py-4 border-b border-gray-100 dark:border-gray-800">
              <h3 className="text-xl font-bold text-gray-900 dark:text-white">Course Content</h3>
              <p className="text-lg text-gray-500 dark:text-gray-400 mt-0.5">
                {course.modules?.length || 0} modules · {totalVideos} videos
              </p>
            </div>

            {/* Modules list */}
            <div className="max-h-[70vh] overflow-y-auto divide-y divide-gray-100 dark:divide-gray-800">
              {course.modules?.length ? (
                course.modules.map((mod, mIdx) => (
                  <div key={mod.id || mIdx}>
                    {/* Module header */}
                    <button
                      type="button"
                      onClick={() => toggleModule(mIdx)}
                      className="w-full flex items-center justify-between px-5 py-3 bg-gray-50 dark:bg-gray-800/60 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors text-left"
                    >
                      <div>
                        <p className="text-lg font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">
                          Module {mIdx + 1}
                        </p>
                        <p className="text-xl font-semibold text-gray-900 dark:text-white">{mod.title}</p>
                        <p className="text-lg text-gray-400 dark:text-gray-500 mt-0.5">{mod.videos?.length || 0} lessons</p>
                      </div>
                      <span className="text-gray-400 text-lg ml-2">
                        {openModules[mIdx] ? "▲" : "▼"}
                      </span>
                    </button>

                    {/* Videos list */}
                    {openModules[mIdx] && (
                      <div className="divide-y divide-gray-50 dark:divide-gray-800/50">
                        {mod.videos?.length ? (
                          mod.videos.map((video, vIdx) => {
                            const isActive = activeVideo?.youtubeUrl === video.youtubeUrl;
                            return (
                              <button
                                key={video.id || vIdx}
                                type="button"
                                onClick={() => setActiveVideo(video)}
                                className={`w-full flex items-center gap-3 px-5 py-3 text-left transition-colors ${
                                  isActive
                                    ? "bg-primary/10 dark:bg-primary/20"
                                    : "hover:bg-gray-50 dark:hover:bg-gray-800/40"
                                }`}
                              >
                                <span className={`flex-shrink-0 w-7 h-7 rounded-full flex items-center justify-center text-xs ${
                                  isActive
                                    ? "bg-primary text-white"
                                    : "bg-gray-200 dark:bg-gray-700 text-gray-500 dark:text-gray-400"
                                }`}>
                                  {isActive ? "▶" : vIdx + 1}
                                </span>
                                <p className={`${isActive ? "text-xl" : "text-lg"} truncate ${
                                  isActive
                                    ? "font-semibold text-primary dark:text-primary-light"
                                    : "text-gray-700 dark:text-gray-300"
                                }`}>
                                  {video.title}
                                </p>
                              </button>
                            );
                          })
                        ) : (
                          <p className="px-5 py-3 text-lg text-gray-400 dark:text-gray-500">No videos yet.</p>
                        )}
                      </div>
                    )}
                  </div>
                ))
              ) : (
                <p className="px-5 py-6 text-lg text-gray-500 dark:text-gray-400 text-center">
                  No modules added yet.
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default CourseDetails;
