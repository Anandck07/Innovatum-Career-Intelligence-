const express = require("express");
const router = express.Router();
const { protect, authorize } = require("../middleware/authMiddleware");
const jwt = require("jsonwebtoken");
const {
  getStudents, exportStudentsCSV, deleteStudent,
  getCareers, createCareer, updateCareer, deleteCareer,
  getInterviewQuestions, createInterviewQuestion, updateInterviewQuestion, deleteInterviewQuestion,
  createQuizQuestion, deleteQuizQuestion, getQuizByCourse,
  getAdminStats,
} = require("../controllers/adminController");

const adminOnly = [protect, authorize("admin")];
const authAny = [protect];

// Allow token via query string for CSV download (window.open)
const protectQuery = async (req, res, next) => {
  if (req.query.token) req.headers.authorization = `Bearer ${req.query.token}`;
  return protect(req, res, next);
};

// Stats
router.get("/stats", ...adminOnly, getAdminStats);

// Students
router.get("/students", ...adminOnly, getStudents);
router.get("/students/export", protectQuery, authorize("admin"), exportStudentsCSV);
router.delete("/students/:id", ...adminOnly, deleteStudent);

// Careers (read: any auth; write: admin only)
router.get("/careers", ...authAny, getCareers);
router.post("/careers", ...adminOnly, createCareer);
router.put("/careers/:id", ...adminOnly, updateCareer);
router.delete("/careers/:id", ...adminOnly, deleteCareer);

// Interview Questions (read: any auth; write: admin/instructor)
router.get("/interview", ...authAny, getInterviewQuestions);
router.post("/interview", protect, authorize("admin", "instructor"), createInterviewQuestion);
router.put("/interview/:id", protect, authorize("admin", "instructor"), updateInterviewQuestion);
router.delete("/interview/:id", protect, authorize("admin", "instructor"), deleteInterviewQuestion);

// Quiz questions (admin/instructor)
router.get("/quiz/:courseId", protect, authorize("admin", "instructor"), getQuizByCourse);
router.post("/quiz", protect, authorize("admin", "instructor"), createQuizQuestion);
router.delete("/quiz/:id", protect, authorize("admin", "instructor"), deleteQuizQuestion);

module.exports = router;
