import { Link } from "react-router-dom";

const footerLinks = [
  { label: "Dashboard", to: "/dashboard" },
  { label: "Courses", to: "/courses" },
  { label: "Careers", to: "/careers" },
  { label: "FAQ", to: "/faq" },
  { label: "Contact", to: "/contact" },
];

const Footer = () => (
  <footer className="border-t border-border dark:border-border-dark bg-surface/60 dark:bg-surface-dark/60 backdrop-blur-sm transition-colors">
    <div className="max-w-7xl mx-auto px-4 py-10 grid gap-8 sm:grid-cols-3">
      {/* Brand */}
      <div>
        <div className="flex items-center gap-2 mb-3">
          <div className="w-7 h-7 rounded-md bg-gradient-to-br from-primary to-primary-dark flex items-center justify-center text-white font-bold text-xs shadow-sm">
            I
          </div>
          <span className="text-base font-bold text-gray-900 dark:text-white">
            Innoovatum
          </span>
        </div>
        <p className="text-sm text-gray-500 dark:text-gray-400 leading-relaxed">
          Next-gen LMS powering learning and careers for 5,000+
          students worldwide.
        </p>
      </div>

      {/* Quick Links */}
      <div>
        <h4 className="text-sm font-semibold text-gray-900 dark:text-white mb-3">
          Quick Links
        </h4>
        <ul className="space-y-2">
          {footerLinks.map((l) => (
            <li key={l.to}>
              <Link
                to={l.to}
                className="text-sm text-gray-500 dark:text-gray-400 hover:text-primary dark:hover:text-primary-light transition-colors underline-offset-4 hover:underline"
              >
                {l.label}
              </Link>
            </li>
          ))}
        </ul>
      </div>

      {/* Contact */}
      <div>
        <h4 className="text-sm font-semibold text-gray-900 dark:text-white mb-3">
          Contact
        </h4>
        <ul className="space-y-2 text-sm text-gray-500 dark:text-gray-400">
          <li>✉️ support@innoovatum.dev</li>
          <li>📞 +91 7204099395</li>
          <li>📍 Bijapur, Karanatak, India</li>
        </ul>
      </div>
    </div>

    <div className="border-t border-gray-200 dark:border-gray-800 text-center py-4 text-xs text-gray-400 dark:text-gray-600">
      &copy; {new Date().getFullYear()} Innoovatum LMS &bull; Built with ❤️ for
      learners everywhere
    </div>
  </footer>
);

export default Footer;
