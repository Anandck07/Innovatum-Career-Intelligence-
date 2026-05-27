import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import PageHeader from "../components/PageHeader";
import api from "../services/api";

const QuizPage = () => {
  const { id: courseId } = useParams();
  const navigate = useNavigate();
  const [quiz, setQuiz] = useState([]);
  const [answers, setAnswers] = useState({});
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadQuiz = async () => {
      try {
        const { data } = await api.get(`/quiz/${courseId}`);
        setQuiz(data);
      } catch {
        setError("Could not load quiz for this course.");
      }
    };

    loadQuiz();
  }, [courseId]);

  const answeredCount = useMemo(
    () => Object.values(answers).filter((value) => value && value.length > 0).length,
    [answers]
  );

  const submitQuiz = async (event) => {
    event.preventDefault();
    try {
      const payload = {
        courseId,
        answers: Object.entries(answers).map(([quizId, selectedOption]) => ({ quizId, selectedOption })),
      };
      const { data } = await api.post("/quiz/submit", payload);
      setResult(data);
    } catch (err) {
      setError(err.response?.data?.message || "Could not submit quiz.");
    }
  };

  if (result) {
    const pct = result.percentage;
    const isPass = pct >= 50;

    return (
      <section className="mx-auto max-w-2xl px-4 py-16 sm:px-6 animate-fade-up">
        <PageHeader
          eyebrow="Quiz result"
          title="Your score is ready"
          description="Review your performance and return to dashboard to continue learning."
        />
        <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-lg dark:shadow-gray-950/30 p-8 text-center space-y-6">
          <div className={`inline-flex items-center justify-center w-24 h-24 rounded-full text-3xl font-black ${isPass ? "bg-green-100 text-green-600 dark:bg-green-900/30 dark:text-green-400" : "bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-400"}`}>
            {pct}%
          </div>
          <div className="space-y-1">
            <p className="text-lg font-bold text-gray-900 dark:text-white">
              {result.score}/{result.total} correct
            </p>
            <p className={`text-sm font-semibold ${isPass ? "text-green-600 dark:text-green-400" : "text-red-600 dark:text-red-400"}`}>
              {isPass ? "Great job!" : "Keep practicing!"}
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate("/dashboard")}
            className="px-6 py-3 text-sm font-semibold text-white bg-gradient-to-r from-primary to-primary-dark rounded-xl hover:shadow-lg hover:shadow-primary/25 transition-all"
          >
            Go to Dashboard
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-3xl px-4 py-10 sm:px-6 animate-fade-up">
      <PageHeader
        eyebrow="Assessment"
        title="Course quiz"
        description="Answer each question carefully. Submit once all required answers are selected."
      />

      <div className="mb-6 flex items-start gap-3 p-4 bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900 rounded-xl">
        <span className="text-blue-500 text-lg flex-shrink-0">💡</span>
        <p className="text-sm text-blue-700 dark:text-blue-300">
          Tip: complete all questions first, then review before submitting for best results.
        </p>
      </div>

      {error && (
        <p className="mb-4 text-sm text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 rounded-xl px-4 py-3">
          {error}
        </p>
      )}
      {!quiz.length && !error && (
        <p className="text-sm text-gray-500 dark:text-gray-400 bg-gray-50 dark:bg-gray-800/50 rounded-xl p-4">
          No quiz questions available yet.
        </p>
      )}

      {!!quiz.length && (
        <form onSubmit={submitQuiz} className="space-y-6">
          <div className="flex items-center justify-between bg-white dark:bg-gray-900 rounded-xl border border-gray-100 dark:border-gray-800 px-4 py-3">
            <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Progress</p>
            <div className="flex items-center gap-3">
              <div className="w-32 h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-primary to-primary-light rounded-full transition-all"
                  style={{ width: `${quiz.length ? (answeredCount / quiz.length) * 100 : 0}%` }}
                />
              </div>
              <span className="text-sm font-semibold text-primary dark:text-primary-light">
                {answeredCount}/{quiz.length}
              </span>
            </div>
          </div>

          <div className="space-y-4">
            {quiz.map((q, index) => (
              <div
                key={q._id}
                className={`bg-white dark:bg-gray-900 rounded-2xl border p-6 transition-colors ${
                  answers[q._id]
                    ? "border-primary/30 dark:border-primary/30"
                    : "border-gray-100 dark:border-gray-800"
                }`}
              >
                <p className="text-sm font-bold text-gray-900 dark:text-white mb-4">
                  <span className="text-primary dark:text-primary-light mr-2">{index + 1}.</span>
                  {q.question}
                </p>
                <div className="space-y-2">
                  {q.options.map((option) => (
                    <label
                      key={`${q._id}-${option}`}
                      className={`flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition-all ${
                        answers[q._id] === option
                          ? "border-primary bg-primary/5 dark:bg-primary/10 dark:border-primary/50"
                          : "border-gray-100 dark:border-gray-800 hover:border-gray-200 dark:hover:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800/50"
                      }`}
                    >
                      <input
                        type="radio"
                        name={q._id}
                        value={option}
                        checked={answers[q._id] === option}
                        onChange={() => setAnswers((prev) => ({ ...prev, [q._id]: option }))}
                        className="w-4 h-4 text-primary accent-primary"
                      />
                      <span className="text-sm text-gray-700 dark:text-gray-300">{option}</span>
                    </label>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <button
            type="submit"
            className="w-full px-6 py-3.5 text-sm font-semibold text-white bg-gradient-to-r from-primary to-primary-dark rounded-xl hover:shadow-lg hover:shadow-primary/25 transition-all"
          >
            Submit Quiz
          </button>
        </form>
      )}
    </section>
  );
};

export default QuizPage;
