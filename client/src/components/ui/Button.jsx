import { Link } from "react-router-dom";

const base =
  "inline-flex items-center justify-center gap-2 font-semibold transition-all duration-200 active:scale-[0.97] disabled:opacity-50 disabled:pointer-events-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary/60";

const sizes = {
  sm: "px-3 py-1.5 text-xs rounded-lg",
  md: "px-5 py-2.5 text-sm rounded-xl",
  lg: "px-6 py-3 text-sm rounded-xl",
};

const variants = {
  primary:
    "text-white bg-gradient-to-r from-primary to-primary-dark shadow-md shadow-primary/20 hover:shadow-lg hover:shadow-primary/25 hover:-translate-y-0.5",
  secondary:
    "border border-slate-300/80 bg-white/85 text-slate-700 backdrop-blur-sm hover:bg-white hover:border-slate-400 dark:border-slate-700 dark:bg-slate-900/70 dark:text-slate-100 dark:hover:bg-slate-800",
  outline:
    "border border-primary/30 text-primary dark:text-primary-light hover:bg-primary/5 dark:hover:bg-primary/10",
  ghost:
    "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-primary dark:hover:text-primary-light",
  danger:
    "text-white bg-gradient-to-r from-danger to-red-700 shadow-md shadow-danger/20 hover:shadow-lg hover:shadow-danger/25",
};

const Button = ({
  children,
  variant = "primary",
  size = "md",
  to,
  fullWidth = false,
  className = "",
  ...props
}) => {
  const classes = `${base} ${sizes[size]} ${variants[variant]} ${fullWidth ? "w-full" : ""} ${className}`;

  if (to) {
    return (
      <Link to={to} className={classes} {...props}>
        {children}
      </Link>
    );
  }

  return (
    <button type="button" className={classes} {...props}>
      {children}
    </button>
  );
};

export default Button;
