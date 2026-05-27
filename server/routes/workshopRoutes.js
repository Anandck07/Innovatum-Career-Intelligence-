const express = require("express");
const router = express.Router();
const supabase = require("../config/supabase");
const { protect, authorize } = require("../middleware/authMiddleware");

router.get("/", async (req, res) => {
  try {
    const { data, error } = await supabase
      .from("workshops")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) throw error;
    res.json(data);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.get("/:id", async (req, res) => {
  try {
    const { data, error } = await supabase
      .from("workshops")
      .select("*")
      .eq("id", req.params.id)
      .single();
    if (error) return res.status(404).json({ message: "Workshop not found" });
    res.json(data);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.post("/", protect, authorize("admin"), async (req, res) => {
  try {
    const { title, instructor, mentor_bio, description, date, time, live_link, live_link_type, duration, thumbnail, max_participants, tags, topics } = req.body;
    const { data, error } = await supabase
      .from("workshops")
      .insert({ title, instructor, mentor_bio, description, date, time, live_link, live_link_type, duration, thumbnail, max_participants, tags, topics })
      .select()
      .single();
    if (error) throw error;
    res.status(201).json(data);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

router.delete("/:id", protect, authorize("admin"), async (req, res) => {
  try {
    const { error } = await supabase.from("workshops").delete().eq("id", req.params.id);
    if (error) throw error;
    res.json({ message: "Workshop removed" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.post("/:id/register", protect, async (req, res) => {
  try {
    const workshopRes = await supabase.from("workshops").select("participants").eq("id", req.params.id).single();
    if (workshopRes.error || !workshopRes.data) return res.status(404).json({ message: "Workshop not found" });

    let profileRes = await supabase.from("profiles").select("name, email").eq("id", req.user.id).single();
    if (profileRes.error || !profileRes.data) {
      const { data: newProfile, error: profileErr } = await supabase
        .from("profiles")
        .upsert({ id: req.user.id, name: req.user.name || "Student", email: req.user.email })
        .select().single();
      if (profileErr) return res.status(500).json({ message: "Could not create user profile" });
      profileRes = { data: newProfile };
    }

    const participants = workshopRes.data.participants || [];
    if (participants.some((p) => p.id === req.user.id))
      return res.status(400).json({ message: "Already registered" });

    const newParticipant = { id: req.user.id, name: profileRes.data.name, email: profileRes.data.email, joinedAt: new Date() };
    const { error } = await supabase
      .from("workshops")
      .update({ participants: [...participants, newParticipant] })
      .eq("id", req.params.id);
    if (error) throw error;
    res.json({ message: "Successfully registered", participant: newParticipant });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
