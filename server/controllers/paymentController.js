const Stripe = require("stripe");
const Razorpay = require("razorpay");
const supabase = require("../config/supabase");

const createStripeIntent = async (req, res) => {
  try {
    const { courseId } = req.body;
    if (!courseId) return res.status(400).json({ message: "courseId is required" });

    const { data: course, error } = await supabase.from("courses").select("id, price").eq("id", courseId).single();
    if (error || !course) return res.status(404).json({ message: "Course not found" });

    if (!process.env.STRIPE_SECRET_KEY)
      return res.status(400).json({ message: "STRIPE_SECRET_KEY is not configured" });

    const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
    const amount = Math.max(100, Math.round(Number(course.price || 0) * 100));

    const intent = await stripe.paymentIntents.create({
      amount,
      currency: process.env.STRIPE_CURRENCY || "usd",
      metadata: { courseId: String(course.id), userId: String(req.user.id) },
      automatic_payment_methods: { enabled: true },
    });

    res.json({ provider: "stripe", clientSecret: intent.client_secret, paymentIntentId: intent.id, amount });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const createRazorpayOrder = async (req, res) => {
  try {
    const { courseId } = req.body;
    if (!courseId) return res.status(400).json({ message: "courseId is required" });

    const { data: course, error } = await supabase.from("courses").select("id, price").eq("id", courseId).single();
    if (error || !course) return res.status(404).json({ message: "Course not found" });

    if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET)
      return res.status(400).json({ message: "Razorpay keys are not configured" });

    const razorpay = new Razorpay({
      key_id: process.env.RAZORPAY_KEY_ID,
      key_secret: process.env.RAZORPAY_KEY_SECRET,
    });

    const amount = Math.max(100, Math.round(Number(course.price || 0) * 100));
    const order = await razorpay.orders.create({
      amount,
      currency: process.env.RAZORPAY_CURRENCY || "INR",
      receipt: `course_${course.id}_${Date.now()}`,
      notes: { courseId: String(course.id), userId: String(req.user.id) },
    });

    res.json({ provider: "razorpay", order });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  createStripeIntent,
  createRazorpayOrder,
};
