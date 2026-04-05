import { useRef, useEffect } from "react";
import { useCosmosStore } from "../store/cosmosStore";
import { useThemeStore } from "../store/themeStore";

const WORLD_W = 3000;
const WORLD_H = 3000;
const MAP_W = 150;
const MAP_H = 150;

export default function MiniMap() {
  const canvasRef = useRef(null);
  const { users, nearbyUsers, myPosition } = useCosmosStore();
  const { isDark } = useThemeStore();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");

    ctx.clearRect(0, 0, MAP_W, MAP_H);

    // Background
    ctx.fillStyle = isDark ? "rgba(6,13,23,0.95)" : "rgba(240,244,255,0.95)";
    ctx.fillRect(0, 0, MAP_W, MAP_H);

    // Grid lines
    ctx.strokeStyle = isDark ? "rgba(99,102,241,0.12)" : "rgba(67,97,238,0.12)";
    ctx.lineWidth = 0.5;
    const gridStep = MAP_W / 8;
    for (let x = 0; x <= MAP_W; x += gridStep) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, MAP_H); ctx.stroke();
    }
    for (let y = 0; y <= MAP_H; y += gridStep) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(MAP_W, y); ctx.stroke();
    }

    // World border
    ctx.strokeStyle = "rgba(67,97,238,0.5)";
    ctx.lineWidth = 1;
    ctx.strokeRect(0.5, 0.5, MAP_W - 1, MAP_H - 1);

    // ── Other users ──
    Object.values(users).forEach((u) => {
      if (!u.position) return;
      const mx = (u.position.x / WORLD_W) * MAP_W;
      const my = (u.position.y / WORLD_H) * MAP_H;
      const isNearby = !!nearbyUsers[u.socketId];

      // Glow for nearby
      if (isNearby) {
        ctx.beginPath();
        ctx.arc(mx, my, 6, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(147,51,234,0.2)";
        ctx.fill();
      }

      ctx.beginPath();
      ctx.arc(mx, my, isNearby ? 3.5 : 2.5, 0, Math.PI * 2);
      ctx.fillStyle = isNearby ? "#a855f7" : "#4361ee";
      ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.4)";
      ctx.lineWidth = 0.8;
      ctx.stroke();
    });

    // ── Me ──
    const mx = (myPosition.x / WORLD_W) * MAP_W;
    const my = (myPosition.y / WORLD_H) * MAP_H;

    // Pulse ring
    ctx.beginPath();
    ctx.arc(mx, my, 8, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(251,191,36,0.15)";
    ctx.fill();

    ctx.beginPath();
    ctx.arc(mx, my, 4.5, 0, Math.PI * 2);
    ctx.fillStyle = "#fbbf24";
    ctx.fill();
    ctx.strokeStyle = "#fff";
    ctx.lineWidth = 1.2;
    ctx.stroke();

  }, [users, nearbyUsers, myPosition, isDark]);

  const userCount = Object.keys(users).length;
  const nearbyCount = Object.keys(nearbyUsers).length;

  return (
    <div
      className="absolute top-16 right-4 z-10 cosmos-panel p-2"
      style={{ border: "1px solid var(--cosmos-border)" }}
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-1.5">
        <span className="font-display font-bold" style={{ color: "var(--cosmos-muted)", fontSize: "9px", letterSpacing: "0.1em" }}>
          MINIMAP
        </span>
        <div className="flex items-center gap-2" style={{ fontSize: "9px" }}>
          <span style={{ color: "#fbbf24" }}>● you</span>
          <span style={{ color: "#4361ee" }}>● {userCount}</span>
          {nearbyCount > 0 && <span style={{ color: "#a855f7" }}>⚡{nearbyCount}</span>}
        </div>
      </div>

      {/* Canvas */}
      <canvas
        ref={canvasRef}
        width={MAP_W}
        height={MAP_H}
        className="rounded block"
      />

      {/* Position readout */}
      <div className="mt-1 text-center" style={{ fontSize: "8px", color: "var(--cosmos-muted)", fontFamily: "monospace" }}>
        {Math.round(myPosition.x)}, {Math.round(myPosition.y)}
      </div>
    </div>
  );
}
