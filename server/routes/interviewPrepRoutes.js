const express = require("express");
const { protect } = require("../middleware/authMiddleware");
const {
  getCodingProblems,
  getCodingProblemById,
  getInterviewQuizzes,
  getInterviewQuizById,
  submitInterviewQuiz,
} = require("../controllers/interviewPrepController");

const router = express.Router();

router.get("/coding-problems", protect, getCodingProblems);
router.get("/coding-problems/:id", protect, getCodingProblemById);
router.get("/quizzes", protect, getInterviewQuizzes);
router.get("/quizzes/:id", protect, getInterviewQuizById);
router.post("/quizzes/:id/submit", protect, submitInterviewQuiz);

module.exports = router;
