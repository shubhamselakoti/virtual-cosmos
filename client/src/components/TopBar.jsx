import { useNavigate } from "react-router-dom";
import { useAuthStore } from "../store/authStore";
import { useThemeStore } from "../store/themeStore";
import { useCosmosStore } from "../store/cosmosStore";

export default function TopBar() {
  const { user, logout, isGuest } = useAuthStore();
  const { isDark, toggle } = useThemeStore();
  const { users, nearbyUsers } = useCosmosStore();
  const navigate = useNavigate();

  const totalUsers = Object.keys(users).length;
  const nearbyCount = Object.keys(nearbyUsers).length;

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  return (
    <div className="absolute top-0 left-0 right-0 z-20 flex items-center justify-between px-4 py-3">
      {/* Logo */}
      <div className="flex items-center gap-2 cosmos-panel px-3 py-1.5">
        <span className="text-lg">🌌</span>
        <span className="font-display text-xs font-bold tracking-widest"
          style={{ color: "var(--cosmos-text)" }}>
          COSMOS
        </span>
      </div>

      {/* Center stats */}
      <div className="flex items-center gap-2">
        <div className="cosmos-panel px-3 py-1.5 flex items-center gap-2 text-xs"
          style={{ color: "var(--cosmos-muted)" }}>
          <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
          {totalUsers + 1} online
        </div>
        {nearbyCount > 0 && (
          <div className="cosmos-panel px-3 py-1.5 flex items-center gap-2 text-xs animate-pulse"
            style={{ color: "var(--cosmos-accent)", border: "1px solid var(--cosmos-accent)" }}>
            <span>⚡</span>
            {nearbyCount} nearby
          </div>
        )}
      </div>

      {/* Right side */}
      <div className="flex items-center gap-2">
        {/* Theme toggle */}
        <button onClick={toggle}
          className="cosmos-panel px-2 py-1.5 text-base transition-all hover:scale-105"
          style={{ border: "1px solid var(--cosmos-border)" }}
          title="Toggle theme">
          {isDark ? "☀️" : "🌙"}
        </button>

        {/* User info */}
        <div className="cosmos-panel px-3 py-1.5 flex items-center gap-2">
          <img src={user?.avatar} alt={user?.username}
            className="w-6 h-6 rounded-full" />
          <span className="text-xs font-medium" style={{ color: "var(--cosmos-text)" }}>
            {user?.username}
            {isGuest && (
              <span className="ml-1 text-xs" style={{ color: "var(--cosmos-muted)" }}>
                (guest)
              </span>
            )}
          </span>
        </div>

        {/* Logout */}
        <button onClick={handleLogout}
          className="cosmos-panel px-3 py-1.5 text-xs transition-all hover:text-red-400"
          style={{ color: "var(--cosmos-muted)" }}>
          Exit
        </button>
      </div>
    </div>
  );
}
