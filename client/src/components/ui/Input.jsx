const Input = ({ label, error, className = "", ...props }) => {
  return (
    <label className="block">
      {label && (
        <span className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
          {label}
        </span>
      )}
      {props.rows ? (
        <textarea
          className={`input-base resize-none ${error ? "border-danger focus:ring-danger/40" : ""} ${className}`}
          {...props}
        />
      ) : props.options ? (
        <select
          className={`input-base ${error ? "border-danger focus:ring-danger/40" : ""} ${className}`}
          {...props}
        >
          {props.options.map((opt) => (
            <option key={typeof opt === "string" ? opt : opt.value} value={typeof opt === "string" ? opt : opt.value}>
              {typeof opt === "string" ? opt : opt.label}
            </option>
          ))}
        </select>
      ) : (
        <input
          className={`input-base ${error ? "border-danger focus:ring-danger/40" : ""} ${className}`}
          {...props}
        />
      )}
      {error && (
        <p className="mt-1 text-xs text-danger dark:text-danger-light">{error}</p>
      )}
    </label>
  );
};

export default Input;
