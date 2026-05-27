const colorMap = {
  primary: "bg-primary/10 text-primary dark:bg-primary/20 dark:text-primary-light",
  green: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400",
  success: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400",
  yellow: "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400",
  warning: "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400",
  red: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400",
  danger: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400",
  blue: "bg-sky-100 text-sky-700 dark:bg-sky-900/30 dark:text-sky-400",
  secondary: "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400",
  gray: "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400",
};

const Badge = ({ children, color = "primary", className = "" }) => (
  <span
    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${colorMap[color] || colorMap.primary} ${className}`}
  >
    {children}
  </span>
);

export default Badge;
