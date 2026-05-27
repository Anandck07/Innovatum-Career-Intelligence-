const askAssistant = async (req, res) => {
  try {
    const { prompt, context } = req.body;

    if (!prompt) {
      return res.status(400).json({ message: "prompt is required" });
    }

    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      return res.status(400).json({
        message: "OPENAI_API_KEY is not configured on the server",
      });
    }

    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL || "gpt-4o-mini",
        messages: [
          {
            role: "system",
            content:
              "You are Innovatum's LMS study assistant. Explain concepts clearly, give examples, and keep answers practical.",
          },
          {
            role: "user",
            content: `Course context: ${context || "General learning"}\n\nQuestion: ${prompt}`,
          },
        ],
        temperature: 0.6,
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      const message = data?.error?.message || "AI provider error";
      return res.status(response.status).json({ message });
    }

    const answer = data?.choices?.[0]?.message?.content || "I could not generate a response.";
    return res.json({ answer });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

module.exports = { askAssistant };
