const supabase = require("../config/supabase");

const getCourses = async (_req, res) => {
  try {
    const { data, error } = await supabase
      .from("courses")
      .select("*, profiles(name, email)")
      .order("created_at", { ascending: false });
    if (error) throw error;
    res.json(data);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getCourseById = async (req, res) => {
  try {
    const { data, error } = await supabase
      .from("courses")
      .select("*, profiles(name, email)")
      .eq("id", req.params.id)
      .single();
    if (error) return res.status(404).json({ message: "Course not found" });
    res.json(data);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const createCourse = async (req, res) => {
  try {
    const { title, description, price, thumbnail } = req.body;
    if (!title || !description)
      return res.status(400).json({ message: "Title and description are required" });
    const { data, error } = await supabase
      .from("courses")
      .insert({ title, description, price: Number(price) || 0, thumbnail: thumbnail || "", instructor_id: req.user.id, modules: [] })
      .select()
      .single();
    if (error) throw error;
    res.status(201).json(data);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const addModule = async (req, res) => {
  try {
    const { data: course, error: fetchError } = await supabase
      .from("courses").select("modules").eq("id", req.params.id).single();
    if (fetchError) return res.status(404).json({ message: "Course not found" });
    const { title } = req.body;
    if (!title) return res.status(400).json({ message: "Module title required" });
    const modules = [...(course.modules || []), { id: Date.now().toString(), title, videos: [] }];
    const { data, error } = await supabase.from("courses").update({ modules }).eq("id", req.params.id).select().single();
    if (error) throw error;
    res.json(data);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const addVideo = async (req, res) => {
  try {
    const { data: course, error: fetchError } = await supabase
      .from("courses").select("modules").eq("id", req.params.id).single();
    if (fetchError) return res.status(404).json({ message: "Course not found" });
    const { title, youtubeUrl } = req.body;
    if (!title || !youtubeUrl) return res.status(400).json({ message: "Title and YouTube URL required" });
    const modules = (course.modules || []).map((m) =>
      m.id === req.params.moduleId ? { ...m, videos: [...(m.videos || []), { id: Date.now().toString(), title, youtubeUrl }] } : m
    );
    const { data, error } = await supabase.from("courses").update({ modules }).eq("id", req.params.id).select().single();
    if (error) throw error;
    res.json(data);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const updateVideo = async (req, res) => {
  try {
    const { data: course, error: fetchError } = await supabase
      .from("courses").select("modules").eq("id", req.params.id).single();
    if (fetchError) return res.status(404).json({ message: "Course not found" });
    const modules = (course.modules || []).map((m) =>
      m.id === req.params.moduleId
        ? { ...m, videos: (m.videos || []).map((v) => v.id === req.params.videoId ? { ...v, ...req.body } : v) }
        : m
    );
    const { data, error } = await supabase.from("courses").update({ modules }).eq("id", req.params.id).select().single();
    if (error) throw error;
    res.json(data);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const deleteCourse = async (req, res) => {
  try {
    const { data: course, error: fetchError } = await supabase
      .from("courses").select("instructor_id").eq("id", req.params.id).single();
    if (fetchError) return res.status(404).json({ message: "Course not found" });
    if (course.instructor_id !== req.user.id && req.user.role !== "admin")
      return res.status(403).json({ message: "You are not allowed to delete this course" });
    const { error } = await supabase.from("courses").delete().eq("id", req.params.id);
    if (error) throw error;
    res.json({ message: "Course deleted" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = { getCourses, getCourseById, createCourse, addModule, addVideo, updateVideo, deleteCourse };
