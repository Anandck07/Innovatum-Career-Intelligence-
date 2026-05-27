import { createContext, useContext, useEffect, useMemo, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import api from "../services/api";
import { supabase } from "../services/supabase";

const AuthContext = createContext(null);

const needsProfileCompletion = (user) =>
  user && (!user.college || !user.program || user.program === "Other") && !user._profileComplete;

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  const syncWithBackend = useCallback(async (session, { redirect = false } = {}) => {
    if (!session) return null;
    try {
      const { data } = await api.post("/auth/verify-supabase-session", {
        supabaseUserId: session.user.id,
        email: session.user.email,
        name: session.user.user_metadata?.full_name,
        avatarUrl: session.user.user_metadata?.avatar_url,
      });
      localStorage.setItem("innovatum_token", data.token);
      setUser(data.user);
      if (redirect) {
        if (needsProfileCompletion(data.user)) {
          navigate("/complete-profile");
        } else {
          navigate("/dashboard");
        }
      }
      return data.user;
    } catch (err) {
      console.error("Auth: Backend sync failed", err.message);
      return null;
    }
  }, [navigate]);

  useEffect(() => {
    let synced = false;

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (event === "SIGNED_IN" && session) {
        synced = true;
        const isOAuthCallback =
          window.location.search.includes("code=") ||
          window.location.hash.includes("access_token");
        await syncWithBackend(session, { redirect: isOAuthCallback });
        setLoading(false);
      } else if (event === "SIGNED_OUT") {
        localStorage.removeItem("innovatum_token");
        setUser(null);
      }
    });

    const initializeAuth = async () => {
      try {
        const isOAuthCallback =
          window.location.search.includes("code=") ||
          window.location.hash.includes("access_token");
        if (isOAuthCallback) return;

        const { data } = await supabase.auth.getSession();
        if (data.session && !synced) {
          synced = true;
          await syncWithBackend(data.session);
          setLoading(false);
          return;
        }

        const localToken = localStorage.getItem("innovatum_token");
        if (localToken) {
          try {
            const { data: me } = await api.get("/auth/me");
            setUser(me);
          } catch {
            localStorage.removeItem("innovatum_token");
          }
        }
        setLoading(false);
      } catch (err) {
        console.error("Critical Auth Init:", err);
        setLoading(false);
      }
    };

    initializeAuth();
    return () => { subscription?.unsubscribe(); };
  }, [syncWithBackend]);

  const login = async (email, password) => {
    const { data } = await api.post("/auth/login", { email, password });
    localStorage.setItem("innovatum_token", data.token);
    setUser(data.user);
    return data;
  };

  const loginWithOtp = async (email, otp) => {
    const { data } = await api.post("/auth/login-with-otp", { email, otp });
    localStorage.setItem("innovatum_token", data.token);
    setUser(data.user);
    return data;
  };

  const register = async (payload) => {
    const { data } = await api.post("/auth/register", payload);
    localStorage.setItem("innovatum_token", data.token);
    setUser(data.user);
    return data;
  };

  const logout = async () => {
    try { 
        await supabase.auth.signOut();
        await api.post("/auth/logout").catch(() => {}); 
    } catch (_) {}
    localStorage.removeItem("innovatum_token");
    setUser(null);
  };

  const value = useMemo(() => ({ user, setUser, loading, login, loginWithOtp, register, logout }), [user, loading]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within AuthProvider");
  return context;
};
