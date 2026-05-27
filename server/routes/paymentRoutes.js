const express = require("express");
const { protect, authorize } = require("../middleware/authMiddleware");
const {
  createStripeIntent,
  createRazorpayOrder,
} = require("../controllers/paymentController");

const router = express.Router();

router.post("/stripe/create-intent", protect, authorize("student", "admin"), createStripeIntent);
router.post("/razorpay/create-order", protect, authorize("student", "admin"), createRazorpayOrder);

module.exports = router;
