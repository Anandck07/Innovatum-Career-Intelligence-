import { useState } from "react";
import Button from "../components/ui/Button";

const Contact = () => {
  const [form, setForm] = useState({ name: "", email: "", message: "" });
  const [sent, setSent] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    // Mock: just show success
    setSent(true);
    setForm({ name: "", email: "", message: "" });
    setTimeout(() => setSent(false), 4000);
  };

  return (
    <section className="animate-fade-up max-w-2xl">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
          Contact Us
        </h1>
        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
          Have a question, suggestion, or partnership inquiry? We&rsquo;d love to
          hear from you.
        </p>
      </div>

      {/* Info cards */}
      <div className="grid gap-4 sm:grid-cols-3 mb-8">
        {[
          { icon: "✉️", label: "Email", value: "support@innoovatum.dev" },
          { icon: "📞", label: "Phone", value: "+917204099395" },
          { icon: "📍", label: "Location", value: "Bijapur, India" },
        ].map((c) => (
          <div
            key={c.label}
            className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4 text-center"
          >
            <span className="text-2xl" aria-hidden="true">{c.icon}</span>
            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
              {c.label}
            </p>
            <p className="text-sm font-medium text-gray-900 dark:text-white">
              {c.value}
            </p>
          </div>
        ))}
      </div>

      {/* Form */}
      <form
        onSubmit={handleSubmit}
        className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-6 space-y-4"
      >
        {sent && (
          <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-400 text-sm font-medium">
            Message sent! We&rsquo;ll get back to you soon.
          </div>
        )}
        <label className="block">
          <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
            Name
          </span>
          <input
            required
            type="text"
            value={form.name}
            onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
            className="input-base mt-1"
          />
        </label>
        <label className="block">
          <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
            Email
          </span>
          <input
            required
            type="email"
            value={form.email}
            onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
            className="input-base mt-1"
          />
        </label>
        <label className="block">
          <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
            Message
          </span>
          <textarea
            required
            rows={4}
            value={form.message}
            onChange={(e) => setForm((p) => ({ ...p, message: e.target.value }))}
            className="input-base mt-1 resize-none"
          />
        </label>
        <Button type="submit" size="lg" className="w-full">
          Send Message
        </Button>
      </form>
    </section>
  );
};

export default Contact;
