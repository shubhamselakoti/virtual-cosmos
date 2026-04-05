import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuthStore } from "../store/authStore";
import { useSocket } from "../hooks/useSocket";
import TopBar from "../components/TopBar";
import CosmosCanvas from "../components/canvas/CosmosCanvas";
import ChatPanel from "../components/ChatPanel";
import NearbyIndicator from "../components/NearbyIndicator";
import MiniMap from "../components/MiniMap";

export default function CosmosPage() {
  const { user } = useAuthStore();
  const navigate = useNavigate();

  // Initialize socket connection
  useSocket();

  if (!user) {
    navigate("/login");
    return null;
  }

  return (
    <div className="w-screen h-screen overflow-hidden relative"
      style={{ background: "var(--cosmos-bg)" }}>
      <TopBar />
      <CosmosCanvas />
      <NearbyIndicator />
      <ChatPanel />
      <MiniMap />

      {/* Controls hint */}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 text-xs px-3 py-1.5 cosmos-panel"
        style={{ color: "var(--cosmos-muted)" }}>
        WASD / Arrow Keys to move · Approach others to chat
      </div>
    </div>
  );
}
