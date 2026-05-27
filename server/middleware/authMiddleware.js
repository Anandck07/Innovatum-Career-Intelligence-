const supabase = require("../config/supabase");

const COOKIE_NAME = "innovatum_token";

const protect = async (req, res, next) => {
  // Using the same singleton for consistency
  let token =
    req.cookies?.[COOKIE_NAME] ||
    (req.headers.authorization?.startsWith("Bearer ")
      ? req.headers.authorization.split(" ")[1]
      : null);

  if (!token) {
    return res.status(401).json({ message: "Not authorized, token missing" });
  }

  try {
    const jwt = require("jsonwebtoken");
    const decoded = jwt.decode(token);
    
    let user = null;

    // Supabase tokens have an `iss` pointing to the Supabase project URL
    const isSupabaseToken = decoded?.iss && decoded.iss.includes("supabase");

    if (isSupabaseToken) {
      if (authError || !data.user) {
        return res.status(401).json({ message: "Supabase session invalid" });
      }
      user = data.user;
    } else {
      // Internal JWT (email/OTP login)
      try {
        const verified = jwt.verify(token, process.env.JWT_SECRET);
        user = { id: verified.id };
      } catch (err) {
        return res.status(401).json({ message: "Internal session invalid" });
      }
    }

    // 2. Fetch the profile details from the database
    const { data: profile } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", user.id)
      .single();

    // Use profile if exists, otherwise fallback to basic data
    req.user = profile || { 
      id: user.id || user.sub, 
      email: user.email || "", 
      name: user.user_metadata?.full_name || "User",
      role: "student" 
    };
    
    // Force admin for the owner email
    if (req.user.email === "innoovatum@gmail.com") {
      req.user.role = "admin";
    }

    next();
  } catch (error) {
    console.error("AuthMiddleware Master Error:", error);
    return res.status(401).json({ message: "Authentication failed" });
  }
};

const authorize = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user.role)) {
    return res.status(403).json({ message: "Access denied" });
  }
  next();
};

module.exports = { protect, authorize };
