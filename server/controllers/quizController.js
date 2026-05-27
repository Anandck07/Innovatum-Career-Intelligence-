const supabase = require("../config/supabase");

const getQuizByCourse = async (req, res) => {
  try {
    const { data, error } = await supabase
      .from("quizzes")
      .select("id, question, options")
      .eq("course_id", req.params.courseId);
    if (error) throw error;
    res.json(data);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const submitQuiz = async (req, res) => {
  try {
    const { courseId, answers } = req.body;
    if (!courseId || !Array.isArray(answers))
      return res.status(400).json({ message: "courseId and answers are required" });

    const { data: quizzes, error } = await supabase
      .from("quizzes")
      .select("id, correct_answer")
      .eq("course_id", courseId);
    if (error) throw error;
    if (!quizzes.length) return res.status(404).json({ message: "No quiz found for this course" });

    const answerMap = new Map(answers.map((a) => [a.quizId, a.selectedOption]));
    const score = quizzes.filter((q) => answerMap.get(q.id) === q.correct_answer).length;
    const percentage = Math.round((score / quizzes.length) * 100);

    await supabase
      .from("enrollments")
      .update({ progress: percentage })
      .eq("student_id", req.user.id)
      .eq("course_id", courseId)
      .lt("progress", percentage);

    res.json({ total: quizzes.length, score, percentage });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = { getQuizByCourse, submitQuiz };
