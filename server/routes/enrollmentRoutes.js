const express = require("express");
const { enrollInCourse, getMyCourses } = require("../controllers/enrollmentController");
const { protect, authorize } = require("../middleware/authMiddleware");

const router = express.Router();

router.post("/", protect, authorize("student", "admin"), enrollInCourse);
router.get("/mycourses", protect, authorize("student", "admin"), getMyCourses);

module.exports = router;
