import { create } from "zustand";
import { persist } from "zustand/middleware";
import axios from "axios";

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:4000/api";

export const useAuthStore = create(
  persist(
    (set, get) => ({
      user: null,
      token: null,
      sessionToken: null,
      isGuest: false,
      isLoading: false,
      error: null,

      login: async (email, password) => {
        set({ isLoading: true, error: null });
        try {
          const { data } = await axios.post(`${API_BASE}/auth/login`, { email, password });
          set({
            user: data.user,
            token: data.token,
            sessionToken: data.sessionToken,
            isGuest: false,
            isLoading: false,
          });
          return { success: true };
        } catch (err) {
          const msg = err.response?.data?.message || "Login failed";
          set({ error: msg, isLoading: false });
          return { success: false, error: msg };
        }
      },

      register: async (username, email, password, avatar) => {
        set({ isLoading: true, error: null });
        try {
          const { data } = await axios.post(`${API_BASE}/auth/register`, {
            username,
            email,
            password,
            avatar,
          });
          set({
            user: data.user,
            token: data.token,
            sessionToken: data.sessionToken,
            isGuest: false,
            isLoading: false,
          });
          return { success: true };
        } catch (err) {
          const msg = err.response?.data?.message || "Registration failed";
          set({ error: msg, isLoading: false });
          return { success: false, error: msg };
        }
      },

      enterAsGuest: (username) => {
        const guestName = username?.trim() || `Stargazer_${Math.floor(Math.random() * 9999)}`;
        set({
          user: {
            username: guestName,
            avatar: `https://api.dicebear.com/7.x/bottts/svg?seed=${guestName}&backgroundColor=ffd5dc`,
            isGuest: true,
          },
          isGuest: true,
          token: null,
          sessionToken: null,
        });
      },

      logout: async () => {
        const { token } = get();
        if (token) {
          try {
            await axios.post(
              `${API_BASE}/auth/logout`,
              {},
              { headers: { Authorization: `Bearer ${token}` } }
            );
          } catch (_) {}
        }
        set({ user: null, token: null, sessionToken: null, isGuest: false, error: null });
      },

      clearError: () => set({ error: null }),
    }),
    {
      name: "cosmos-auth",
      partialize: (state) => ({
        user: state.isGuest ? null : state.user,
        token: state.isGuest ? null : state.token,
        sessionToken: state.isGuest ? null : state.sessionToken,
        isGuest: false,
      }),
    }
  )
);
