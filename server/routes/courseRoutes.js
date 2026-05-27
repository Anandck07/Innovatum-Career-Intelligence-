const express = require("express");
const {
  getCourses,
  getCourseById,
  createCourse,
  addModule,
  addVideo,
  updateVideo,
  deleteCourse,
} = require("../controllers/courseController");
const { protect, authorize } = require("../middleware/authMiddleware");

const router = express.Router();

router.get("/", getCourses);
router.post("/", protect, authorize("instructor", "admin"), createCourse);
router.get("/:id", getCourseById);
router.delete("/:id", protect, authorize("instructor", "admin"), deleteCourse);
router.post("/:id/modules", protect, authorize("instructor", "admin"), addModule);
router.post("/:id/modules/:moduleId/videos", protect, authorize("instructor", "admin"), addVideo);
router.put("/:id/modules/:moduleId/videos/:videoId", protect, authorize("instructor", "admin"), updateVideo);

module.exports = router;
