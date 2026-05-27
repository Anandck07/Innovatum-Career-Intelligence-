import { Link } from "react-router-dom";
import { quickLaunchItems } from "../data/mockData";

const QuickLaunch = () => (
  <section className="animate-fade-up">
    <div className="mb-8">
      <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
        Quick Launch Pad
      </h1>
      <p className="mt-1 text-sm text-gray-500 dark:text-gray-400 max-w-xl">
        Jump into practice tests, coding challenges, and learning games — all in
        one place.
      </p>
    </div>

    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 stagger-children">
      {quickLaunchItems.map((item) => (
        <div
          key={item.id}
          className="relative bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl overflow-hidden card-hover group"
        >
          {/* Gradient header */}
          <div
            className={`h-28 bg-gradient-to-br ${item.color} flex items-center justify-center`}
          >
            <span className="text-5xl group-hover:scale-110 transition-transform">
              {item.icon}
            </span>
          </div>

          <div className="p-5">
            <h3 className="text-base font-semibold text-gray-900 dark:text-white">
              {item.title}
            </h3>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400 leading-relaxed">
              {item.desc}
            </p>

            <div className="mt-4">
              {item.status === "coming-soon" ? (
                <span className="inline-block px-3 py-1.5 text-xs font-semibold rounded-lg bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400">
                  Coming Soon
                </span>
              ) : (
                <Link
                  to={item.path}
                  className="inline-block px-4 py-2 text-sm font-medium rounded-lg bg-gradient-to-r from-primary to-primary-dark text-white hover:shadow-md transition-all"
                >
                  Launch
                </Link>
              )}
            </div>
          </div>
        </div>
      ))}
    </div>

    {/* Feature highlights */}
    <div className="mt-10 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-6">
      <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
        Top LMS Features
      </h2>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { icon: "🤖", title: "AI Proctoring", desc: "Cheat-proof assessments with real-time monitoring" },
          { icon: "📈", title: "Live Leaderboards", desc: "Compete and track your rank in real time" },
          { icon: "🎓", title: "Certificates", desc: "Shareable digital certificates on completion" },
          { icon: "🧩", title: "Adaptive Tests", desc: "Difficulty adjusts to your skill level" },
        ].map((f) => (
          <div key={f.title} className="flex gap-3">
            <span className="text-xl shrink-0" aria-hidden="true">{f.icon}</span>
            <div>
              <p className="text-sm font-medium text-gray-900 dark:text-white">
                {f.title}
              </p>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                {f.desc}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  </section>
);

export default QuickLaunch;
