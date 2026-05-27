import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.PROD 
    ? "/api" 
    : (import.meta.env.VITE_API_URL || "http://localhost:5000/api"),
  withCredentials: true,
});

api.interceptors.request.use((config) => {
  // Try to find the Supabase auth token in localStorage
  let token = localStorage.getItem("innovatum_token");
  
  if (!token) {
    // If not found, look for Supabase's default storage key
    const sbKey = Object.keys(localStorage).find(key => key.includes("-auth-token"));
    if (sbKey) {
      const sbData = JSON.parse(localStorage.getItem(sbKey));
      token = sbData?.access_token;
    }
  }

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export default api;
