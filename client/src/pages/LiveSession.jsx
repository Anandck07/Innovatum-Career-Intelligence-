import { useEffect, useRef, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { createClient } from "@supabase/supabase-js";
import api from "../services/api";

const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_ANON_KEY
);

const getYouTubeEmbedUrl = (url) => {
  if (!url) return null;
  // Handle youtu.be/ID and youtube.com/watch?v=ID and youtube.com/live/ID
  const match = url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|live\/|embed\/))([a-zA-Z0-9_-]{11})/);
  if (match) return `https://www.youtube.com/embed/${match[1]}?autoplay=1&rel=0`;
  // If already an embed URL or other, return as-is
  return url;
};

const LiveSession = () => {
  const { workshopId } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [workshop, setWorkshop] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(true);
  const [participants, setParticipants] = useState(0);
  const chatEndRef = useRef(null);
  const channelRef = useRef(null);

  useEffect(() => {
    if (!user) { navigate("/login"); return; }

    api.get(`/workshops/${workshopId}`)
      .then(({ data }) => { setWorkshop(data); setParticipants(data.participants?.length || 0); })
      .catch(() => navigate("/workshops"))
      .finally(() => setLoading(false));
  }, [workshopId, user, navigate]);

  // Supabase Realtime chat
  useEffect(() => {
    if (!user || !workshopId) return;

    const channel = supabase.channel(`webinar:${workshopId}`, {
      config: { presence: { key: user.id } },
    });

    channel
      .on("broadcast", { event: "chat" }, ({ payload }) => {
        setMessages((prev) => [...prev, payload]);
      })
      .on("presence", { event: "sync" }, () => {
        setParticipants(Object.keys(channel.presenceState()).length);
      })
      .subscribe(async (status) => {
        if (status === "SUBSCRIBED") {
          await channel.track({ user_id: user.id, name: user.name });
        }
      });

    channelRef.current = channel;
    return () => { supabase.removeChannel(channel); };
  }, [user, workshopId]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const sendMessage = async (e) => {
    e.preventDefault();
    const text = input.trim();
    if (!text || !channelRef.current) return;
    setInput("");
    await channelRef.current.send({
      type: "broadcast",
      event: "chat",
      payload: { id: Date.now(), name: user.name, text, time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) },
    });
  };

  if (loading) return (
    <div className="h-screen flex items-center justify-center bg-gray-950">
      <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
    </div>
  );

  const embedUrl = getYouTubeEmbedUrl(workshop?.zoom_link);

  return (
    <div className="h-screen flex flex-col bg-gray-950 overflow-hidden">
      {/* Top Bar */}
      <div className="flex items-center justify-between px-4 py-3 bg-gray-900 border-b border-white/5 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <span className="flex items-center gap-1.5 px-2.5 py-1 bg-red-500/15 text-red-400 text-xs font-bold rounded-full border border-red-500/20">
            <span className="w-1.5 h-1.5 bg-red-500 rounded-full animate-pulse" />
            LIVE
          </span>
          <h1 className="text-sm font-semibold text-white truncate">{workshop?.title}</h1>
          <span className="hidden sm:block text-xs text-gray-500">by {workshop?.instructor}</span>
        </div>
        <div className="flex items-center gap-4 shrink-0">
          <span className="text-xs text-gray-400 flex items-center gap-1">
            <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 20 20"><path d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z"/></svg>
            {participants} watching
          </span>
          <button
            onClick={() => { if (window.confirm("Leave the live session?")) navigate("/workshops"); }}
            className="px-3 py-1.5 text-xs font-semibold text-red-400 hover:text-white hover:bg-red-500 border border-red-500/30 rounded-lg transition-all"
          >
            Leave
          </button>
        </div>
      </div>

      {/* Body */}
      <div className="flex flex-1 overflow-hidden">
        {/* Video */}
        <div className="flex-1 bg-black flex items-center justify-center">
          {embedUrl ? (
            <iframe
              src={embedUrl}
              allow="autoplay; encrypted-media; fullscreen"
              allowFullScreen
              className="w-full h-full"
              title={workshop?.title}
            />
          ) : (
            <div className="text-center text-gray-500 p-8">
              <div className="text-5xl mb-4">📡</div>
              <p className="text-sm font-medium text-gray-400">Stream not started yet</p>
              <p className="text-xs text-gray-600 mt-1">The host will begin broadcasting shortly</p>
            </div>
          )}
        </div>

        {/* Chat Sidebar */}
        <div className="w-80 hidden md:flex flex-col bg-gray-900 border-l border-white/5">
          {/* Chat Header */}
          <div className="px-4 py-3 border-b border-white/5">
            <p className="text-xs font-bold text-white uppercase tracking-wider">Live Chat</p>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto px-3 py-3 space-y-3 scrollbar-thin scrollbar-thumb-gray-700">
            {messages.length === 0 && (
              <p className="text-xs text-gray-600 text-center pt-6">Be the first to say something 👋</p>
            )}
            {messages.map((msg) => (
              <div key={msg.id} className="flex gap-2">
                <div className="w-6 h-6 rounded-full bg-primary/20 text-primary text-[10px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                  {msg.name?.charAt(0)?.toUpperCase()}
                </div>
                <div className="min-w-0">
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-[11px] font-semibold text-white truncate">{msg.name}</span>
                    <span className="text-[10px] text-gray-600 shrink-0">{msg.time}</span>
                  </div>
                  <p className="text-xs text-gray-300 break-words leading-relaxed">{msg.text}</p>
                </div>
              </div>
            ))}
            <div ref={chatEndRef} />
          </div>

          {/* Input */}
          <form onSubmit={sendMessage} className="p-3 border-t border-white/5 flex gap-2">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Say something…"
              maxLength={200}
              className="flex-1 bg-gray-800 text-white text-xs px-3 py-2 rounded-lg border border-white/10 focus:outline-none focus:border-primary/50 placeholder-gray-600"
            />
            <button
              type="submit"
              disabled={!input.trim()}
              className="px-3 py-2 bg-primary text-white text-xs font-bold rounded-lg disabled:opacity-40 hover:bg-primary/90 transition-colors"
            >
              Send
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default LiveSession;
