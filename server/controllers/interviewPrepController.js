const fs = require("fs/promises");
const path = require("path");

const PROBLEMS_FILE = path.resolve(
  __dirname,
  "../../client/public/placement-prep-kit/data/problems.json"
);
const QUIZZES_FILE = path.resolve(
  __dirname,
  "../../client/public/placement-prep-kit/data/quizzes.json"
);

let cachedProblems = null;
let cachedQuizzes = null;

const readJsonSafe = async (filePath) => {
  try {
    const raw = await fs.readFile(filePath, "utf-8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const loadProblems = async () => {
  if (!cachedProblems) cachedProblems = await readJsonSafe(PROBLEMS_FILE);
  return cachedProblems;
};

const loadQuizzes = async () => {
  if (!cachedQuizzes) cachedQuizzes = await readJsonSafe(QUIZZES_FILE);
  return cachedQuizzes;
};

const normalizeDifficulty = (value = "") => value.toString().toLowerCase();

const getCodingProblems = async (req, res) => {
  try {
    const { search = "", difficulty = "all", category = "all" } = req.query;
    const problems = await loadProblems();

    const filtered = problems.filter((problem) => {
      const query = search.toLowerCase();
      const matchesSearch =
        !query ||
        problem.title?.toLowerCase().includes(query) ||
        problem.category?.toLowerCase().includes(query) ||
        (problem.tags || []).some((tag) => tag.toLowerCase().includes(query));

      const matchesDifficulty =
        difficulty === "all" ||
        normalizeDifficulty(problem.difficulty) === normalizeDifficulty(difficulty);

      const matchesCategory =
        category === "all" ||
        problem.category?.toLowerCase() === category.toLowerCase();

      return matchesSearch && matchesDifficulty && matchesCategory;
    });

    const summaries = filtered.map((problem) => ({
      id: problem.id,
      title: problem.title,
      difficulty: problem.difficulty,
      tags: problem.tags || [],
      category: problem.category,
      points: problem.points || 0,
      companies: problem.companies || [],
      examplesCount: Array.isArray(problem.examples) ? problem.examples.length : 0,
      testCasesCount: Array.isArray(problem.testCases) ? problem.testCases.length : 0,
    }));

    res.json({
      total: summaries.length,
      categories: [...new Set(problems.map((p) => p.category).filter(Boolean))].sort(),
      items: summaries,
    });
  } catch (err) {
    res.status(500).json({ message: err.message || "Unable to load coding problems" });
  }
};

const getCodingProblemById = async (req, res) => {
  try {
    const problems = await loadProblems();
    const problem = problems.find((item) => item.id === req.params.id);
    if (!problem) return res.status(404).json({ message: "Coding problem not found" });
    res.json(problem);
  } catch (err) {
    res.status(500).json({ message: err.message || "Unable to load coding problem" });
  }
};

const getInterviewQuizzes = async (req, res) => {
  try {
    const { search = "", difficulty = "all", subject = "all" } = req.query;
    const quizzes = await loadQuizzes();
    const query = search.toLowerCase();

    const filtered = quizzes.filter((quiz) => {
      const matchesSearch =
        !query ||
        quiz.title?.toLowerCase().includes(query) ||
        quiz.subject?.toLowerCase().includes(query) ||
        (quiz.companies || []).some((c) => c.toLowerCase().includes(query));

      const matchesDifficulty =
        difficulty === "all" ||
        normalizeDifficulty(quiz.difficulty) === normalizeDifficulty(difficulty);

      const matchesSubject =
        subject === "all" ||
        quiz.subject?.toLowerCase() === subject.toLowerCase();

      return matchesSearch && matchesDifficulty && matchesSubject;
    });

    const summaries = filtered.map((quiz) => ({
      id: quiz.id,
      title: quiz.title,
      subject: quiz.subject,
      difficulty: quiz.difficulty,
      companies: quiz.companies || [],
      points: quiz.points || 0,
      questionsCount: Array.isArray(quiz.questions) ? quiz.questions.length : 0,
    }));

    res.json({
      total: summaries.length,
      subjects: [...new Set(quizzes.map((q) => q.subject).filter(Boolean))].sort(),
      items: summaries,
    });
  } catch (err) {
    res.status(500).json({ message: err.message || "Unable to load interview quizzes" });
  }
};

const getInterviewQuizById = async (req, res) => {
  try {
    const quizzes = await loadQuizzes();
    const quiz = quizzes.find((item) => item.id === req.params.id);
    if (!quiz) return res.status(404).json({ message: "Interview quiz not found" });

    const safeQuestions = (quiz.questions || []).map((q) => ({
      id: q.id,
      text: q.text,
      options: q.options,
      explanation: q.explanation,
    }));

    res.json({
      id: quiz.id,
      title: quiz.title,
      subject: quiz.subject,
      difficulty: quiz.difficulty,
      companies: quiz.companies || [],
      points: quiz.points || 0,
      questions: safeQuestions,
    });
  } catch (err) {
    res.status(500).json({ message: err.message || "Unable to load interview quiz" });
  }
};

const submitInterviewQuiz = async (req, res) => {
  try {
    const { answers } = req.body;
    if (!Array.isArray(answers)) {
      return res.status(400).json({ message: "answers must be an array" });
    }

    const quizzes = await loadQuizzes();
    const quiz = quizzes.find((item) => item.id === req.params.id);
    if (!quiz) return res.status(404).json({ message: "Interview quiz not found" });

    const evaluated = (quiz.questions || []).map((question, index) => {
      const selectedIndex = Number.isInteger(answers[index]) ? answers[index] : -1;
      const correctIndex = Number.isInteger(question.correct) ? question.correct : -1;
      const isCorrect = selectedIndex === correctIndex;

      return {
        id: question.id,
        text: question.text,
        selectedIndex,
        correctIndex,
        isCorrect,
        explanation: question.explanation,
      };
    });

    const correctAnswers = evaluated.filter((item) => item.isCorrect).length;
    const totalQuestions = evaluated.length;
    const percentage = totalQuestions
      ? Number(((correctAnswers / totalQuestions) * 100).toFixed(2))
      : 0;

    res.json({
      quizId: quiz.id,
      title: quiz.title,
      correctAnswers,
      totalQuestions,
      percentage,
      score: correctAnswers,
      results: evaluated,
    });
  } catch (err) {
    res.status(500).json({ message: err.message || "Unable to submit interview quiz" });
  }
};

module.exports = {
  getCodingProblems,
  getCodingProblemById,
  getInterviewQuizzes,
  getInterviewQuizById,
  submitInterviewQuiz,
};
