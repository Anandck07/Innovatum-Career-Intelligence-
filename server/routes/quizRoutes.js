const express = require("express");
const { getQuizByCourse, submitQuiz } = require("../controllers/quizController");
const { protect } = require("../middleware/authMiddleware");

const router = express.Router();

router.get("/:courseId", protect, getQuizByCourse);
router.post("/submit", protect, submitQuiz);

module.exports = router;
