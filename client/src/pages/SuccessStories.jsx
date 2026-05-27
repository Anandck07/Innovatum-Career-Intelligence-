import { useEffect, useState } from "react";
import { fetchSuccessStories } from "../services/mockApi";

const Stars = ({ count }) => (
  <span className="text-amber-400 text-sm" aria-label={`${count} out of 5 stars`}>
    {"★".repeat(count)}
    {"☆".repeat(5 - count)}
  </span>
);

const SuccessStories = () => {
  const [stories, setStories] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchSuccessStories()
      .then(setStories)
      .finally(() => setLoading(false));
  }, []);

  return (
    <section className="animate-fade-up">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
          Success Stories
        </h1>
        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400 max-w-xl">
          Real results from real learners. Discover how Innoovatum helped
          thousands land their dream roles.
        </p>
      </div>

      {loading ? (
        <div className="grid gap-6 sm:grid-cols-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="h-48 rounded-xl shimmer-loader border border-gray-200 dark:border-gray-800"
            />
          ))}
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2">
          {stories.map((s) => (
            <div
              key={s.id}
              className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-6 flex flex-col"
            >
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary to-primary-dark flex items-center justify-center text-white font-bold text-sm">
                  {s.name.charAt(0)}
                </div>
                <div>
                  <p className="font-semibold text-gray-900 dark:text-white text-sm">
                    {s.name}
                  </p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    {s.role}
                  </p>
                </div>
              </div>
              <p className="flex-1 text-sm text-gray-600 dark:text-gray-300 leading-relaxed italic">
                &ldquo;{s.quote}&rdquo;
              </p>
              <div className="mt-4">
                <Stars count={s.rating} />
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
};

export default SuccessStories;
