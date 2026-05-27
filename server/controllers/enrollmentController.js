const supabase = require("../config/supabase");

const enrollInCourse = async (req, res) => {
  try {
    const { courseId } = req.body;
    if (!courseId) return res.status(400).json({ message: "courseId is required" });

    const { data, error } = await supabase
      .from("enrollments")
      .upsert({ student_id: req.user.id, course_id: courseId, progress: 0 }, { onConflict: "student_id,course_id", ignoreDuplicates: false })
      .select("*, courses(*)")
      .single();
    if (error) throw error;
    res.status(201).json(data);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getMyCourses = async (req, res) => {
  try {
    const { data, error } = await supabase
      .from("enrollments")
      .select("*, courses(*)")
      .eq("student_id", req.user.id)
      .order("created_at", { ascending: false });
    if (error) throw error;
    res.json(data);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = { enrollInCourse, getMyCourses };
