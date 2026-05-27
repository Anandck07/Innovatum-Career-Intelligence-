const supabase = require("../config/supabase");

/* ── Students ── */
const getStudents = async (req, res) => {
  try {
    const { search = "", program = "", page = 1, limit = 20 } = req.query;
    let query = supabase.from("profiles").select("*", { count: "exact" }).eq("role", "student");
    if (program) query = query.eq("program", program);
    if (search) query = query.or(`name.ilike.%${search}%,email.ilike.%${search}%,college.ilike.%${search}%`);
    const from = (Number(page) - 1) * Number(limit);
    query = query.range(from, from + Number(limit) - 1).order("created_at", { ascending: false });
    const { data: students, count, error } = await query;
    if (error) throw error;
    res.json({ students, total: count, page: Number(page), pages: Math.ceil(count / Number(limit)) });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const exportStudentsCSV = async (req, res) => {
  try {
    const { program = "" } = req.query;
    let query = supabase.from("profiles").select("*").eq("role", "student").order("created_at", { ascending: false });
    if (program) query = query.eq("program", program);
    const { data: students, error } = await query;
    if (error) throw error;
    const header = "Name,Email,Program,College,Phone,Joined\n";
    const rows = students.map((s) =>
      [`"${s.name}"`, `"${s.email}"`, `"${s.program || ""}"`, `"${s.college || ""}"`, `"${s.phone || ""}"`, `"${new Date(s.created_at).toLocaleDateString()}"`].join(",")
    ).join("\n");
    res.setHeader("Content-Type", "text/csv");
    res.setHeader("Content-Disposition", "attachment; filename=students.csv");
    res.send(header + rows);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const deleteStudent = async (req, res) => {
  try {
    const { data: profile, error: fetchErr } = await supabase.from("profiles").select("role").eq("id", req.params.id).single();
    if (fetchErr || profile?.role !== "student") return res.status(404).json({ message: "Student not found" });
    const { error } = await supabase.from("profiles").delete().eq("id", req.params.id);
    if (error) throw error;
    res.json({ message: "Student removed" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

/* ── Careers ── */
const getCareers = async (_req, res) => {
  try {
    const { data, error } = await supabase.from("careers").select("*").eq("active", true).order("created_at", { ascending: false });
    if (error) throw error;
    res.json(data);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const createCareer = async (req, res) => {
  try {
    const { title, company, location, type, field, salary, description, applyLink, deadline, openings } = req.body;
    const { data, error } = await supabase.from("careers").insert({
      title, company, location, type, field, salary, description,
      apply_link: applyLink || "",
      deadline: deadline || "",
      openings: Number(openings) || 1,
      active: true,
    }).select().single();
    if (error) throw error;
    res.status(201).json(data);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

const updateCareer = async (req, res) => {
  try {
    const { data, error } = await supabase.from("careers").update(req.body).eq("id", req.params.id).select().single();
    if (error) return res.status(404).json({ message: "Career not found" });
    res.json(data);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

const deleteCareer = async (req, res) => {
  try {
    const { error } = await supabase.from("careers").delete().eq("id", req.params.id);
    if (error) throw error;
    res.json({ message: "Career deleted" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

/* ── Interview Questions ── */
const getInterviewQuestions = async (req, res) => {
  try {
    const { courseId, category, difficulty } = req.query;
    let query = supabase.from("interview_questions").select("*, courses(title)").order("created_at", { ascending: false });
    if (courseId) query = query.eq("course_id", courseId);
    if (category) query = query.ilike("category", `%${category}%`);
    if (difficulty) query = query.eq("difficulty", difficulty);
    const { data, error } = await query;
    if (error) throw error;
    res.json(data);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const createInterviewQuestion = async (req, res) => {
  try {
    const { question, answer, difficulty, category, tags, courseId } = req.body;
    const { data, error } = await supabase.from("interview_questions").insert({
      question, answer, difficulty, category,
      tags: Array.isArray(tags) ? tags : [],
      course_id: courseId || null,
    }).select().single();
    if (error) throw error;
    res.status(201).json(data);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

const updateInterviewQuestion = async (req, res) => {
  try {
    const { question, answer, difficulty, category, tags, courseId } = req.body;
    const { data, error } = await supabase.from("interview_questions").update({
      question, answer, difficulty, category,
      tags: Array.isArray(tags) ? tags : [],
      course_id: courseId || null,
    }).eq("id", req.params.id).select().single();
    if (error) return res.status(404).json({ message: "Question not found" });
    res.json(data);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

const deleteInterviewQuestion = async (req, res) => {
  try {
    const { error } = await supabase.from("interview_questions").delete().eq("id", req.params.id);
    if (error) throw error;
    res.json({ message: "Question deleted" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

/* ── Quiz Questions ── */
const createQuizQuestion = async (req, res) => {
  try {
    const { courseId, question, options, correctAnswer } = req.body;
    if (!courseId || !question || !options || !correctAnswer)
      return res.status(400).json({ message: "courseId, question, options and correctAnswer are required" });
    const { data, error } = await supabase
      .from("quizzes")
      .insert({ course_id: courseId, question, options, correct_answer: correctAnswer })
      .select().single();
    if (error) throw error;
    res.status(201).json(data);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

const deleteQuizQuestion = async (req, res) => {
  try {
    const { error } = await supabase.from("quizzes").delete().eq("id", req.params.id);
    if (error) throw error;
    res.json({ message: "Deleted" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const getQuizByCourse = async (req, res) => {
  try {
    const { data, error } = await supabase.from("quizzes").select("*").eq("course_id", req.params.courseId);
    if (error) throw error;
    res.json(data);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

/* ── Dashboard stats ── */
const getAdminStats = async (_req, res) => {
  try {
    const [students, courses, enrollments, careers, interviewQs] = await Promise.all([
      supabase.from("profiles").select("*", { count: "exact", head: true }).eq("role", "student"),
      supabase.from("courses").select("*", { count: "exact", head: true }),
      supabase.from("enrollments").select("*", { count: "exact", head: true }),
      supabase.from("careers").select("*", { count: "exact", head: true }).eq("active", true),
      supabase.from("interview_questions").select("*", { count: "exact", head: true }),
    ]);
    res.json({
      students: students.count,
      courses: courses.count,
      enrollments: enrollments.count,
      careers: careers.count,
      interviewQs: interviewQs.count,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

module.exports = {
  getStudents, exportStudentsCSV, deleteStudent,
  getCareers, createCareer, updateCareer, deleteCareer,
  getInterviewQuestions, createInterviewQuestion, updateInterviewQuestion, deleteInterviewQuestion,
  createQuizQuestion, deleteQuizQuestion, getQuizByCourse,
  getAdminStats,
};
