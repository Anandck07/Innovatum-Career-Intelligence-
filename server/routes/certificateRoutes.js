const express = require("express");
const { generateCertificate } = require("../controllers/certificateController");
const { protect, authorize } = require("../middleware/authMiddleware");

const router = express.Router();

router.get("/:courseId", protect, authorize("student", "admin"), generateCertificate);

module.exports = router;
