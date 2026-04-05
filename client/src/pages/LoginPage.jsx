import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuthStore } from "../store/authStore";
import { useThemeStore } from "../store/themeStore";

const DUMMY_ACCOUNTS = [
  {
    email: "demo1@example.com",
    password: "password123",
    username: "AstroNova",
    avatar: "https://api.dicebear.com/7.x/bottts/svg?seed=AstroNova&backgroundColor=b6e3f4",
    color: "#4361ee",
  },
  {
    email: "demo2@example.com",
    password: "password123",
    username: "NebulaDrift",
    avatar: "https://api.dicebear.com/7.x/bottts/svg?seed=NebulaDrift&backgroundColor=c0aede",
    color: "#9333ea",
  },
  {
    email: "demo3@example.com",
    password: "password123",
    username: "StarVoyager",
    avatar: "https://api.dicebear.com/7.x/bottts/svg?seed=StarVoyager&backgroundColor=d1f4e0",
    color: "#059669",
  },
];

// 12 preset avatars for signup picker
const AVATAR_PRESETS = [
  { seed: "Nova",      bg: "b6e3f4" },
  { seed: "Nebula",    bg: "c0aede" },
  { seed: "Orion",     bg: "d1f4e0" },
  { seed: "Pulsar",    bg: "ffd5dc" },
  { seed: "Quasar",    bg: "ffdfbf" },
  { seed: "Rigel",     bg: "bfefff" },
  { seed: "Sirius",    bg: "e8d5ff" },
  { seed: "Titan",     bg: "d5ffd8" },
  { seed: "Vega",      bg: "ffecd5" },
  { seed: "Wormhole",  bg: "ffd5e8" },
  { seed: "Xenon",     bg: "d5e8ff" },
  { seed: "Zenith",    bg: "fff3d5" },
].map((p) => ({
  url: `https://api.dicebear.com/7.x/bottts/svg?seed=${p.seed}&backgroundColor=${p.bg}`,
  seed: p.seed,
}));

function StarField() {
  const stars = Array.from({ length: 80 }, (_, i) => ({
    id: i,
    size: Math.random() * 2.5 + 0.5,
    x: Math.random() * 100,
    y: Math.random() * 100,
    duration: Math.random() * 4 + 2,
    delay: Math.random() * 4,
  }));

  return (
    <div className="star-field">
      {stars.map((s) => (
        <div
          key={s.id}
          className="star"
          style={{
            width: s.size,
            height: s.size,
            left: `${s.x}%`,
            top: `${s.y}%`,
            "--duration": `${s.duration}s`,
            "--delay": `${s.delay}s`,
          }}
        />
      ))}
    </div>
  );
}

export default function LoginPage() {
  const navigate = useNavigate();
  const { login, register, enterAsGuest, isLoading, error, clearError } = useAuthStore();
  const { isDark, toggle } = useThemeStore();

  const [mode, setMode] = useState("login"); // login | signup | guest
  const [form, setForm] = useState({ username: "", email: "", password: "" });
  const [guestName, setGuestName] = useState("");
  const [localError, setLocalError] = useState("");
  const [selectedAvatar, setSelectedAvatar] = useState(AVATAR_PRESETS[0].url);

  const handleChange = (e) => {
    clearError();
    setLocalError("");
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }));
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    if (!form.email || !form.password) {
      setLocalError("Please fill in all fields");
      return;
    }
    const res = await login(form.email, form.password);
    if (res.success) navigate("/cosmos");
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    if (!form.username || !form.email || !form.password) {
      setLocalError("Please fill in all fields");
      return;
    }
    if (form.password.length < 6) {
      setLocalError("Password must be at least 6 characters");
      return;
    }
    const res = await register(form.username, form.email, form.password, selectedAvatar);
    if (res.success) navigate("/cosmos");
  };

  const handleGuest = (e) => {
    e.preventDefault();
    enterAsGuest(guestName);
    navigate("/cosmos");
  };

  const handleDummyLogin = async (account) => {
    setForm({ email: account.email, password: account.password, username: "" });
    setMode("login");
    const res = await login(account.email, account.password);
    if (res.success) navigate("/cosmos");
  };

  const displayError = localError || error;

  return (
    <div className="relative w-screen h-screen flex items-center justify-center overflow-hidden"
      style={{ background: "var(--cosmos-bg)" }}>
      {isDark && <StarField />}

      {/* Nebula blobs */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 rounded-full opacity-10"
          style={{ background: "radial-gradient(circle, #4361ee 0%, transparent 70%)", filter: "blur(60px)" }} />
        <div className="absolute bottom-1/4 right-1/4 w-80 h-80 rounded-full opacity-10"
          style={{ background: "radial-gradient(circle, #9333ea 0%, transparent 70%)", filter: "blur(60px)" }} />
      </div>

      {/* Theme toggle */}
      <button onClick={toggle}
        className="absolute top-4 right-4 z-10 p-2 rounded-full cosmos-panel text-lg"
        style={{ border: "1px solid var(--cosmos-border)" }}>
        {isDark ? "☀️" : "🌙"}
      </button>

      <div className="relative z-10 w-full h-full overflow-y-auto max-w-md px-6 py-8">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="text-5xl mb-3">🌌</div>
          <h1 className="font-display text-3xl font-bold mb-1"
            style={{ color: "var(--cosmos-text)" }}>
            VIRTUAL COSMOS
          </h1>
          <p className="text-sm" style={{ color: "var(--cosmos-muted)" }}>
            Enter the infinite universe
          </p>
        </div>

        {/* Tab switcher */}
        <div className="flex gap-1 mb-6 cosmos-panel p-1">
          {["login", "signup", "guest"].map((m) => (
            <button
              key={m}
              onClick={() => { setMode(m); clearError(); setLocalError(""); }}
              className="flex-1 py-2 rounded-lg text-sm font-medium transition-all duration-200 capitalize"
              style={{
                background: mode === m ? "var(--cosmos-accent)" : "transparent",
                color: mode === m ? "#fff" : "var(--cosmos-muted)",
              }}>
              {m === "guest" ? "👻 Guest" : m === "login" ? "🔑 Login" : "✨ Sign Up"}
            </button>
          ))}
        </div>

        {/* Form */}
        <div className="cosmos-panel p-6">
          {displayError && (
            <div className="mb-4 px-3 py-2 rounded-lg text-sm text-red-400 bg-red-500/10 border border-red-500/20">
              {displayError}
            </div>
          )}

          {mode === "login" && (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-xs mb-1" style={{ color: "var(--cosmos-muted)" }}>EMAIL</label>
                <input name="email" type="email" value={form.email} onChange={handleChange}
                  placeholder="explorer@cosmos.io" className="cosmos-input" />
              </div>
              <div>
                <label className="block text-xs mb-1" style={{ color: "var(--cosmos-muted)" }}>PASSWORD</label>
                <input name="password" type="password" value={form.password} onChange={handleChange}
                  placeholder="••••••••" className="cosmos-input" />
              </div>
              <button type="submit" disabled={isLoading}
                className="cosmos-btn w-full py-2.5 font-display text-sm tracking-wider">
                {isLoading ? "ENTERING..." : "ENTER COSMOS"}
              </button>
            </form>
          )}

          {mode === "signup" && (
            <form onSubmit={handleRegister} className="space-y-4">
              {/* Avatar picker */}
              <div>
                <label className="block text-xs mb-2" style={{ color: "var(--cosmos-muted)" }}>
                  CHOOSE AVATAR
                </label>
                <div className="flex items-center gap-3 mb-2">
                  <img src={selectedAvatar} alt="selected"
                    className="w-14 h-14 rounded-full flex-shrink-0"
                    style={{ border: "2px solid var(--cosmos-accent)", background: "rgba(255,255,255,0.05)" }} />
                  <div className="grid grid-cols-6 gap-1.5 flex-1">
                    {AVATAR_PRESETS.map((av) => (
                      <button
                        key={av.seed}
                        type="button"
                        onClick={() => setSelectedAvatar(av.url)}
                        className="rounded-full transition-all duration-150 hover:scale-110"
                        style={{
                          padding: "2px",
                          border: selectedAvatar === av.url
                            ? "2px solid var(--cosmos-accent)"
                            : "2px solid transparent",
                          background: selectedAvatar === av.url ? "var(--cosmos-accent-glow)" : "transparent",
                        }}>
                        <img src={av.url} alt={av.seed}
                          className="w-full h-full rounded-full block"
                          style={{ width: 28, height: 28 }} />
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs mb-1" style={{ color: "var(--cosmos-muted)" }}>USERNAME</label>
                <input name="username" value={form.username} onChange={handleChange}
                  placeholder="CosmicExplorer" className="cosmos-input" />
              </div>
              <div>
                <label className="block text-xs mb-1" style={{ color: "var(--cosmos-muted)" }}>EMAIL</label>
                <input name="email" type="email" value={form.email} onChange={handleChange}
                  placeholder="explorer@cosmos.io" className="cosmos-input" />
              </div>
              <div>
                <label className="block text-xs mb-1" style={{ color: "var(--cosmos-muted)" }}>PASSWORD</label>
                <input name="password" type="password" value={form.password} onChange={handleChange}
                  placeholder="Min. 6 characters" className="cosmos-input" />
              </div>
              <button type="submit" disabled={isLoading}
                className="cosmos-btn w-full py-2.5 font-display text-sm tracking-wider">
                {isLoading ? "CREATING..." : "CREATE ACCOUNT"}
              </button>
            </form>
          )}

          {mode === "guest" && (
            <form onSubmit={handleGuest} className="space-y-4">
              <div className="text-center py-2">
                <div className="text-4xl mb-2">👻</div>
                <p className="text-sm" style={{ color: "var(--cosmos-muted)" }}>
                  Explore without an account. No data saved.
                </p>
              </div>
              <div>
                <label className="block text-xs mb-1" style={{ color: "var(--cosmos-muted)" }}>
                  YOUR ALIAS (optional)
                </label>
                <input value={guestName} onChange={(e) => setGuestName(e.target.value)}
                  placeholder="Anonymous Wanderer" className="cosmos-input" />
              </div>
              <button type="submit"
                className="w-full py-2.5 rounded-lg font-display text-sm tracking-wider transition-all duration-200"
                style={{
                  background: "transparent",
                  border: "1px solid var(--cosmos-border)",
                  color: "var(--cosmos-text)",
                }}>
                WANDER AS GUEST
              </button>
            </form>
          )}
        </div>

        {/* Quick-login demo accounts */}
        <div className="mt-6">
          <p className="text-center text-xs mb-3" style={{ color: "var(--cosmos-muted)" }}>
            — QUICK LOGIN WITH DEMO ACCOUNTS —
          </p>
          <div className="grid grid-cols-3 gap-2">
            {DUMMY_ACCOUNTS.map((acc) => (
              <button
                key={acc.email}
                onClick={() => handleDummyLogin(acc)}
                disabled={isLoading}
                className="cosmos-panel p-3 text-center transition-all duration-200 hover:scale-105 active:scale-95"
                style={{ border: `1px solid ${acc.color}30`, cursor: "pointer" }}>
                <img src={acc.avatar} alt={acc.username}
                  className="w-10 h-10 rounded-full mx-auto mb-1"
                  style={{ border: `2px solid ${acc.color}` }} />
                <div className="text-xs font-medium" style={{ color: "var(--cosmos-text)" }}>
                  {acc.username}
                </div>
                <div className="text-xs mt-0.5" style={{ color: acc.color, fontSize: "10px" }}>
                  Quick Login
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
