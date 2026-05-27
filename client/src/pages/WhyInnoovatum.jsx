import { whyInnoovatum } from "../data/mockData";

const WhyInnoovatum = () => (
  <section className="animate-fade-up">
    <div className="mb-8">
      <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
        Why Companies Choose Innoovatum
      </h1>
      <p className="mt-1 text-sm text-gray-500 dark:text-gray-400 max-w-xl">
        From startups to Fortune 500 — here&rsquo;s why leading organisations
        trust Innoovatum for hiring, training, and upskilling.
      </p>
    </div>

    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {whyInnoovatum.map((item) => (
        <div
          key={item.title}
          className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-6 hover:shadow-md transition-shadow"
        >
          <span className="text-3xl" aria-hidden="true">
            {item.icon}
          </span>
          <h3 className="mt-3 text-base font-semibold text-gray-900 dark:text-white">
            {item.title}
          </h3>
          <p className="mt-2 text-sm text-gray-500 dark:text-gray-400 leading-relaxed">
            {item.desc}
          </p>
        </div>
      ))}
    </div>

    {/* Highlights strip */}
    <div className="mt-10 grid grid-cols-2 md:grid-cols-4 gap-4">
      {[
        { value: "5,000+", label: "Active Learners" },
        { value: "120+", label: "Partner Companies" },
        { value: "98%", label: "Satisfaction Rate" },
        { value: "10K+", label: "Assessments Delivered" },
      ].map((s) => (
        <div
          key={s.label}
          className="rounded-xl bg-primary/5 dark:bg-primary/10 p-5 text-center"
        >
          <p className="text-2xl font-bold text-primary dark:text-primary-light">
            {s.value}
          </p>
          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
            {s.label}
          </p>
        </div>
      ))}
    </div>
  </section>
);

export default WhyInnoovatum;
