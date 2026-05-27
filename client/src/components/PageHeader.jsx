const PageHeader = ({ eyebrow, title, description, actions, headingTag = "h2" }) => {
  const HeadingTag = headingTag;

  return (
    <header className="mb-8">
      {eyebrow && (
        <p className="text-xs font-semibold uppercase tracking-widest text-primary dark:text-primary-light mb-2">
          {eyebrow}
        </p>
      )}
      <HeadingTag className="text-3xl sm:text-4xl font-bold text-gray-900 dark:text-white">
        {title}
      </HeadingTag>
      {description && (
        <p className="mt-3 text-base text-gray-600 dark:text-gray-400 max-w-2xl leading-relaxed">
          {description}
        </p>
      )}
      {actions ? <div className="mt-5 flex flex-wrap gap-3">{actions}</div> : null}
    </header>
  );
};

export default PageHeader;
