import { Link } from "react-router-dom";

const NotFound = () => (
  <section className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 animate-fade-up">
    <div className="text-center max-w-md space-y-6">
      <div className="inline-flex items-center justify-center w-24 h-24 rounded-full bg-primary/10 dark:bg-primary/20 mx-auto">
        <span className="text-4xl font-black text-primary dark:text-primary-light">404</span>
      </div>
      <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Page not found</h2>
      <p className="text-gray-600 dark:text-gray-400 leading-relaxed">
        The page you requested does not exist or may have been moved to a different route.
      </p>
      <Link
        to="/"
        className="inline-block px-6 py-3 text-sm font-semibold text-white bg-gradient-to-r from-primary to-primary-dark rounded-xl hover:shadow-lg hover:shadow-primary/25 transition-all"
      >
        Back to Home
      </Link>
    </div>
  </section>
);

export default NotFound;
