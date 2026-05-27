import { useEffect, useState } from "react";
import { fetchFaq } from "../services/mockApi";

const FaqItem = ({ q, a }) => {
  const [open, setOpen] = useState(false);
  return (
    <div className="border border-gray-200 dark:border-gray-800 rounded-xl overflow-hidden transition-shadow duration-200 hover:shadow-sm">
      <button
        type="button"
        onClick={() => setOpen((p) => !p)}
        className="w-full flex items-center justify-between gap-4 px-5 py-4 text-left text-sm font-medium text-gray-900 dark:text-white hover:bg-gray-50 dark:hover:bg-gray-800/60 transition-all duration-200"
        aria-expanded={open}
      >
        {q}
        <span
          className={`text-gray-400 text-lg transition-transform duration-300 ${
            open ? "rotate-45" : ""
          }`}
          aria-hidden="true"
        >
          +
        </span>
      </button>
      <div
        className={`overflow-hidden transition-all duration-300 ease-in-out ${
          open ? "max-h-60 opacity-100" : "max-h-0 opacity-0"
        }`}
      >
        <p className="px-5 pb-4 text-sm text-gray-500 dark:text-gray-400 leading-relaxed">
          {a}
        </p>
      </div>
    </div>
  );
};

const FAQ = () => {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchFaq()
      .then(setItems)
      .finally(() => setLoading(false));
  }, []);

  return (
    <section className="animate-fade-up max-w-2xl">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
          Frequently Asked Questions
        </h1>
        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
          Quick answers to common questions about Innoovatum LMS.
        </p>
      </div>

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-14 rounded-xl shimmer-loader" />
          ))}
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((item, i) => (
            <FaqItem key={i} q={item.q} a={item.a} />
          ))}
        </div>
      )}
    </section>
  );
};

export default FAQ;
