const InfoGrid = ({ items, className = "" }) => {
  return (
    <section className={`grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 ${className}`}>
      {items.map((item) => (
        <article
          key={item.title}
          className="p-6 bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm hover:shadow-md transition-shadow"
        >
          <h3 className="text-base font-bold text-gray-900 dark:text-white mb-2">
            {item.title}
          </h3>
          <p className="text-sm text-gray-600 dark:text-gray-400 leading-relaxed">
            {item.text}
          </p>
        </article>
      ))}
    </section>
  );
};

export default InfoGrid;
