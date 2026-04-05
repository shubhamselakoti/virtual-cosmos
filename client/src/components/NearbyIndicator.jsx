import { useCosmosStore } from "../store/cosmosStore";

export default function NearbyIndicator() {
  const { nearbyUsers, isChatOpen, setChatOpen } = useCosmosStore();
  const nearby = Object.values(nearbyUsers);

  if (nearby.length === 0) return null;

  return (
    <div className="absolute left-4 bottom-16 z-20 cosmos-panel p-3"
      style={{ border: "1px solid rgba(147, 51, 234, 0.4)", minWidth: "160px" }}>
      <div className="flex items-center gap-2 mb-2">
        <span className="text-purple-400 text-xs">⚡</span>
        <span className="font-display text-xs font-bold tracking-wider"
          style={{ color: "var(--cosmos-text)" }}>
          NEARBY
        </span>
      </div>

      <div className="space-y-1.5">
        {nearby.map((u) => (
          <div key={u.socketId} className="flex items-center gap-2">
            <div className="relative">
              <img src={u.avatar} alt={u.username}
                className="w-7 h-7 rounded-full"
                style={{ border: "2px solid #9333ea" }} />
              <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-green-400 border border-black" />
            </div>
            <span className="text-xs font-medium" style={{ color: "var(--cosmos-text)" }}>
              {u.username}
            </span>
          </div>
        ))}
      </div>

      <button onClick={() => setChatOpen(true)}
        className="mt-2 w-full text-xs py-1 rounded-lg transition-all"
        style={{
          background: "rgba(147, 51, 234, 0.2)",
          color: "#a855f7",
          border: "1px solid rgba(147, 51, 234, 0.3)",
        }}>
        💬 Open Chat
      </button>
    </div>
  );
}
