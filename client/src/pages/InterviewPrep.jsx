import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import api from "../services/api";
import Badge from "../components/ui/Badge";

const DIFFICULTIES = ["all", "easy", "medium", "hard"];

const prettyDifficulty = (d = "") => d.charAt(0).toUpperCase() + d.slice(1).toLowerCase();

const badgeColorForDifficulty = (difficulty = "") => {
  const normalized = difficulty.toLowerCase();
  if (normalized === "easy") return "green";
  if (normalized === "medium") return "yellow";
  if (normalized === "hard") return "red";
  return "gray";
};

const formatTime = (totalSeconds) => {
  const safe = Math.max(totalSeconds, 0);
  const mins = Math.floor(safe / 60)
    .toString()
    .padStart(2, "0");
  const secs = (safe % 60).toString().padStart(2, "0");
  return `${mins}:${secs}`;
};

const InterviewPrep = () => {
  const [search, setSearch] = useState("");
  const [difficulty, setDifficulty] = useState("all");

  const [quizData, setQuizData] = useState({ items: [], subjects: [] });
  const [quizSubject, setQuizSubject] = useState("all");
  const [selectedQuiz, setSelectedQuiz] = useState(null);
  const [quizAnswers, setQuizAnswers] = useState([]);
  const [quizResult, setQuizResult] = useState(null);
  const [timeLeftSec, setTimeLeftSec] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isQuizDetailLoading, setIsQuizDetailLoading] = useState(false);
  const [quizLoading, setQuizLoading] = useState(false);

  const [error, setError] = useState("");
  const quizDetailRef = useRef(null);

  const loadQuizzes = useCallback(async () => {
    setQuizLoading(true);
    setError("");
    try {
      const { data } = await api.get("/interview-prep/quizzes", {
        params: {
          search,
          difficulty,
          subject: quizSubject,
        },
      });
      setQuizData(data);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load interview quizzes.");
    } finally {
      setQuizLoading(false);
    }
  }, [search, difficulty, quizSubject]);

  useEffect(() => {
    loadQuizzes();
  }, [loadQuizzes]);

  const quizStats = useMemo(() => {
    const items = quizData.items || [];
    return {
      total: items.length,
      subjects: (quizData.subjects || []).length,
      easy: items.filter((q) => q.difficulty?.toLowerCase() === "easy").length,
      hard: items.filter((q) => q.difficulty?.toLowerCase() === "hard").length,
    };
  }, [quizData]);

  const openQuiz = async (id) => {
    setIsQuizDetailLoading(true);
    setError("");
    try {
      const { data } = await api.get(`/interview-prep/quizzes/${id}`);
      const questionCount = (data.questions || []).length;
      const computedTime = Math.max(questionCount * 45, 300);
      setSelectedQuiz(data);
      setQuizAnswers(new Array(questionCount).fill(-1));
      setQuizResult(null);
      setTimeLeftSec(computedTime);
      setIsSubmitting(false);

      setTimeout(() => {
        quizDetailRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 50);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load quiz details.");
    } finally {
      setIsQuizDetailLoading(false);
    }
  };

  const setAnswer = (questionIndex, optionIndex) => {
    setQuizAnswers((prev) => {
      const next = [...prev];
      next[questionIndex] = optionIndex;
      return next;
    });

  };

  const submitQuiz = useCallback(async () => {
    if (!selectedQuiz || isSubmitting || quizResult) return;
    setIsSubmitting(true);
    try {
      const { data } = await api.post(`/interview-prep/quizzes/${selectedQuiz.id}/submit`, {
        answers: quizAnswers,
      });
      setQuizResult(data);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to submit quiz.");
    } finally {
      setIsSubmitting(false);
    }
  }, [selectedQuiz, isSubmitting, quizResult, quizAnswers]);

  useEffect(() => {
    if (!selectedQuiz || quizResult || timeLeftSec <= 0) return;
    const timer = setInterval(() => {
      setTimeLeftSec((prev) => Math.max(prev - 1, 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [selectedQuiz, quizResult, timeLeftSec]);

  useEffect(() => {
    if (!selectedQuiz || quizResult || timeLeftSec > 0) return;
    submitQuiz();
  }, [selectedQuiz, quizResult, timeLeftSec, submitQuiz]);

  const totalQuestions = selectedQuiz?.questions?.length || 0;
  const answeredCount = quizAnswers.filter((a) => a !== -1).length;
  const progressPercent = totalQuestions ? Math.round((answeredCount / totalQuestions) * 100) : 0;

  return (
    <section className="animate-fade-up space-y-6">
      <div className="rounded-2xl border border-sky-200/70 dark:border-sky-900/50 bg-gradient-to-br from-sky-50 via-white to-cyan-50 dark:from-gray-900 dark:via-gray-900 dark:to-slate-900 p-6">
        <h1 className="text-3xl font-extrabold tracking-tight text-gray-900 dark:text-white">Interview Prep</h1>
        <p className="mt-2 text-base text-gray-600 dark:text-gray-300 max-w-2xl">
          Practice company-wise interview quizzes and track your score instantly.
        </p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { label: "Total Quizzes", value: quizStats.total, icon: "📝" },
          { label: "Subjects", value: quizStats.subjects, icon: "📚" },
          { label: "Easy", value: quizStats.easy, icon: "🟢" },
          { label: "Hard", value: quizStats.hard, icon: "🔴" },
        ].map((card) => (
          <div key={card.label} className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl p-4 shadow-sm">
            <p className="text-xl">{card.icon}</p>
            <p className="mt-1 text-3xl font-bold text-gray-900 dark:text-white">{card.value}</p>
            <p className="text-sm font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">{card.label}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl p-4">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by title, subject, or company"
          className="md:col-span-2 px-4 py-3 text-base rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-400/50"
        />

        <select
          value={difficulty}
          onChange={(e) => setDifficulty(e.target.value)}
          className="px-4 py-3 text-base rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-900 dark:text-white"
        >
          {DIFFICULTIES.map((d) => (
            <option key={d} value={d}>
              {d === "all" ? "All Difficulties" : prettyDifficulty(d)}
            </option>
          ))}
        </select>

        <select
          value={quizSubject}
          onChange={(e) => setQuizSubject(e.target.value)}
          className="px-4 py-3 text-base rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-900 dark:text-white"
        >
          <option value="all">All Subjects</option>
          {(quizData.subjects || []).map((subject) => (
            <option key={subject} value={subject}>
              {subject}
            </option>
          ))}
        </select>
      </div>

      {error && (
        <div className="text-base rounded-xl px-4 py-3 border border-red-300 bg-red-50 text-red-700 dark:bg-red-950/30 dark:text-red-300 dark:border-red-800">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-[360px,1fr] gap-4">
        <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl p-4 space-y-3 max-h-[74vh] overflow-auto">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Interview Quiz Sets</h2>
          {quizLoading ? (
            <p className="text-base text-gray-500 dark:text-gray-400">Loading quizzes...</p>
          ) : (quizData.items || []).length === 0 ? (
            <p className="text-base text-gray-500 dark:text-gray-400">No quizzes found for current filters.</p>
          ) : (
            (quizData.items || []).map((quiz) => (
              <button
                key={quiz.id}
                onClick={() => openQuiz(quiz.id)}
                className={`w-full text-left rounded-xl border p-3 transition-all ${
                  selectedQuiz?.id === quiz.id
                    ? "border-sky-400 bg-sky-50 dark:bg-sky-950/30 dark:border-sky-700"
                    : "border-gray-200 dark:border-gray-800 hover:border-sky-300 dark:hover:border-sky-700"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-base font-semibold text-gray-900 dark:text-white line-clamp-1">{quiz.title}</p>
                  <Badge color={badgeColorForDifficulty(quiz.difficulty)}>
                    {prettyDifficulty(quiz.difficulty || "")}
                  </Badge>
                </div>
                <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                  {quiz.subject} • {quiz.questionsCount} questions • {quiz.points} points
                </p>
              </button>
            ))
          )}
        </div>

        <div ref={quizDetailRef} className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl p-4 md:p-5 max-h-[74vh] overflow-auto">
          {isQuizDetailLoading ? (
            <div className="h-full min-h-[320px] grid place-items-center rounded-xl border border-dashed border-gray-300 dark:border-gray-700">
              <p className="text-base text-gray-500 dark:text-gray-400">Loading all questions for this quiz set...</p>
            </div>
          ) : !selectedQuiz ? (
            <div className="h-full min-h-[320px] grid place-items-center rounded-xl border border-dashed border-gray-300 dark:border-gray-700">
              <p className="text-base text-gray-500 dark:text-gray-400">Select a quiz set to start. All questions will be shown with timer.</p>
            </div>
          ) : (
            <div className="space-y-4">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <h3 className="text-2xl font-bold text-gray-900 dark:text-white">{selectedQuiz.title}</h3>
                  <Badge color={badgeColorForDifficulty(selectedQuiz.difficulty)}>
                    {prettyDifficulty(selectedQuiz.difficulty || "")}
                  </Badge>
                </div>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  Subject: {selectedQuiz.subject} • Questions: {selectedQuiz.questions?.length || 0}
                </p>
              </div>

              <div className="sticky top-0 z-10 rounded-xl border border-sky-200 dark:border-sky-900 p-3 bg-white/90 dark:bg-gray-900/90 backdrop-blur">
                <div className="flex items-center justify-between text-sm font-semibold text-gray-500 dark:text-gray-400 gap-2">
                  <span>Answered: {answeredCount}/{totalQuestions}</span>
                  <span className={`px-2 py-1 rounded-md ${timeLeftSec <= 60 ? "bg-red-100 text-red-700 dark:bg-red-950/40 dark:text-red-300" : "bg-sky-100 text-sky-700 dark:bg-sky-950/40 dark:text-sky-300"}`}>
                    Time Left: {formatTime(timeLeftSec)}
                  </span>
                </div>
                <div className="mt-2 h-2 rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-sky-500 to-cyan-500 transition-all duration-300"
                    style={{ width: `${progressPercent}%` }}
                  />
                </div>
              </div>

              <div className="space-y-3" dir="ltr">
                {(selectedQuiz.questions || []).map((question, qIndex) => (
                  <div key={question.id || qIndex} className="rounded-xl border border-gray-200 dark:border-gray-800 p-4 bg-gray-50/70 dark:bg-gray-950/40">
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <p className="text-base font-bold tracking-wide uppercase text-sky-600 dark:text-sky-400">
                        Question {qIndex + 1}
                      </p>
                      {quizAnswers[qIndex] !== -1 && (
                        <span className="text-xs font-semibold px-2 py-1 rounded-md bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">
                          Answered
                        </span>
                      )}
                    </div>

                    <p className="text-xl font-semibold text-gray-900 dark:text-white leading-relaxed text-left" dir="ltr">
                      {question.text}
                    </p>

                    <div className="mt-4 grid gap-2">
                      {(question.options || []).map((option, optionIndex) => {
                        const checked = quizAnswers[qIndex] === optionIndex;
                        return (
                          <label
                            key={`${question.id || qIndex}-${optionIndex}`}
                            className={`w-full grid grid-cols-[22px_minmax(0,1fr)] items-center justify-start gap-3 p-3 rounded-xl border cursor-pointer transition-all ${
                              checked
                                ? "border-sky-400 bg-sky-50 dark:bg-sky-950/30 dark:border-sky-700"
                                : "border-gray-200 dark:border-gray-700 hover:border-sky-300"
                            }`}
                            dir="ltr"
                          >
                            <input
                              type="radio"
                              name={`question-${qIndex}`}
                              checked={checked}
                              onChange={() => setAnswer(qIndex, optionIndex)}
                              className="h-4 w-4 shrink-0"
                            />
                            <span className="min-w-0 text-lg text-gray-800 dark:text-gray-200 leading-relaxed text-left break-words">
                              {option}
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  onClick={submitQuiz}
                  disabled={isSubmitting || !!quizResult}
                  className="px-5 py-3 rounded-lg bg-primary text-white text-base font-semibold hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isSubmitting ? "Submitting..." : "Submit Quiz"}
                </button>

                <button
                  onClick={() => {
                    setQuizAnswers(new Array((selectedQuiz.questions || []).length).fill(-1));
                    setQuizResult(null);
                    setTimeLeftSec(Math.max((selectedQuiz.questions || []).length * 45, 300));
                  }}
                  className="px-5 py-3 rounded-lg border border-gray-200 dark:border-gray-700 text-base font-semibold text-gray-600 dark:text-gray-300"
                >
                  Reset Answers
                </button>
              </div>

              {quizResult && (
                <div className="rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-3 dark:bg-emerald-950/30 dark:border-emerald-800">
                  <p className="text-base font-semibold text-emerald-700 dark:text-emerald-300">
                    Score: {quizResult.correctAnswers}/{quizResult.totalQuestions} ({quizResult.percentage}%)
                  </p>
                  <div className="mt-2 space-y-2">
                    {(quizResult.results || []).map((r, idx) => (
                      <div key={r.id || idx} className="text-sm text-gray-700 dark:text-gray-300">
                        <p className="font-medium">
                          Q{idx + 1}: {r.isCorrect ? "Correct" : "Incorrect"}
                        </p>
                        {!r.isCorrect && (
                          <p>
                            Correct Option Index: {r.correctIndex} • Your Option Index: {r.selectedIndex}
                          </p>
                        )}
                        {r.explanation && <p className="text-gray-600 dark:text-gray-400">{r.explanation}</p>}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};

export default InterviewPrep;
