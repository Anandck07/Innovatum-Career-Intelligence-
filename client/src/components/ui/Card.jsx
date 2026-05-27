const Card = ({ children, hover = false, className = "", ...props }) => (
  <div
    className={`rounded-2xl border border-border bg-surface dark:border-border-dark dark:bg-surface-dark ${
      hover ? "card-hover" : ""
    } ${className}`}
    style={{ boxShadow: "var(--shadow-card)" }}
    {...props}
  >
    {children}
  </div>
);

const CardHeader = ({ children, className = "" }) => (
  <div className={`border-b border-border dark:border-border-dark px-6 py-4 ${className}`}>
    {children}
  </div>
);

const CardBody = ({ children, className = "" }) => (
  <div className={`px-6 py-5 ${className}`}>{children}</div>
);

Card.Header = CardHeader;
Card.Body = CardBody;

export default Card;
