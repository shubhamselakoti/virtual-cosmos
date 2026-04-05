import { useState, useEffect, useRef } from "react";
import { useCosmosStore } from "../store/cosmosStore";
import { useAuthStore } from "../store/authStore";
import { getSocket } from "../socket/socket";

function formatTime(iso) {
  return new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

export default function ChatPanel() {
  const { isChatOpen, chatRooms, activeRoomId, nearbyUsers, setActiveRoom } = useCosmosStore();
  const { user } = useAuthStore();
  const [input, setInput] = useState("");
  const messagesEndRef = useRef(null);

  const activeRoom = chatRooms[activeRoomId];
  const messages = activeRoom?.messages || [];
  const roomUsers = activeRoom?.users || [];
  const nearbyCount = Object.keys(nearbyUsers).length;

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  const sendMessage = () => {
    const text = input.trim();
    if (!text || !activeRoomId) return;

    const socket = getSocket();
    socket?.emit("chat:message", { roomId: activeRoomId, message: text });
    setInput("");
  };

  const handleKey = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  if (!isChatOpen) return null;

  return (
    <div className="chat-slide-in absolute right-4 bottom-16 z-20 w-72 flex flex-col cosmos-panel overflow-hidden"
      style={{ height: "360px", border: "1px solid var(--cosmos-accent)" }}>
      {/* Header */}
      <div className="px-3 py-2 flex items-center justify-between border-b"
        style={{ borderColor: "var(--cosmos-border)" }}>
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
          <span className="font-display text-xs font-bold tracking-wider"
            style={{ color: "var(--cosmos-text)" }}>
            PROXIMITY CHAT
          </span>
        </div>
        <span className="text-xs" style={{ color: "var(--cosmos-muted)" }}>
          {nearbyCount} connected
        </span>
      </div>

      {/* Room tabs (if multiple nearby) */}
      {Object.keys(chatRooms).length > 1 && (
        <div className="flex gap-1 p-1 overflow-x-auto border-b"
          style={{ borderColor: "var(--cosmos-border)" }}>
          {Object.keys(chatRooms).map((roomId, i) => (
            <button key={roomId}
              onClick={() => setActiveRoom(roomId)}
              className="flex-shrink-0 px-2 py-0.5 rounded text-xs transition-all"
              style={{
                background: activeRoomId === roomId ? "var(--cosmos-accent)" : "transparent",
                color: activeRoomId === roomId ? "#fff" : "var(--cosmos-muted)",
              }}>
              Room {i + 1}
            </button>
          ))}
        </div>
      )}

      {/* Who's in chat */}
      {roomUsers.length > 0 && (
        <div className="flex items-center gap-1 px-3 py-1.5 border-b"
          style={{ borderColor: "var(--cosmos-border)" }}>
          {roomUsers.map((u) => (
            <div key={u.socketId} className="flex items-center gap-1">
              <img src={u.avatar} alt={u.username}
                className="w-5 h-5 rounded-full"
                style={{ border: "1px solid var(--cosmos-accent)" }} />
              <span className="text-xs" style={{ color: "var(--cosmos-muted)" }}>
                {u.username}
              </span>
            </div>
          ))}
        </div>
      )}

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-3 py-2 space-y-2 scrollbar-cosmos">
        {messages.length === 0 ? (
          <div className="h-full flex items-center justify-center">
            <p className="text-xs text-center" style={{ color: "var(--cosmos-muted)" }}>
              You're in range! 👋<br />Say hello
            </p>
          </div>
        ) : (
          messages.map((msg) => {
            const isMe = msg.username === user?.username;
            return (
              <div key={msg.id}
                className={`flex flex-col ${isMe ? "items-end" : "items-start"}`}>
                {!isMe && (
                  <div className="flex items-center gap-1 mb-0.5">
                    <img src={msg.avatar} alt={msg.username}
                      className="w-4 h-4 rounded-full" />
                    <span className="text-xs font-medium" style={{ color: "var(--cosmos-accent)" }}>
                      {msg.username}
                    </span>
                    <span className="text-xs" style={{ color: "var(--cosmos-muted)", fontSize: "10px" }}>
                      {formatTime(msg.timestamp)}
                    </span>
                  </div>
                )}
                <div className="max-w-[85%] px-3 py-1.5 rounded-2xl text-xs"
                  style={{
                    background: isMe ? "var(--cosmos-accent)" : "rgba(255,255,255,0.07)",
                    color: "var(--cosmos-text)",
                    borderRadius: isMe ? "18px 18px 4px 18px" : "18px 18px 18px 4px",
                  }}>
                  {msg.message}
                </div>
                {isMe && (
                  <span className="text-xs mt-0.5" style={{ color: "var(--cosmos-muted)", fontSize: "10px" }}>
                    {formatTime(msg.timestamp)}
                  </span>
                )}
              </div>
            );
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="p-2 border-t flex gap-2" style={{ borderColor: "var(--cosmos-border)" }}>
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKey}
          placeholder={nearbyCount > 0 ? "Type a message..." : "No one nearby"}
          disabled={nearbyCount === 0}
          className="cosmos-input flex-1 text-xs py-1.5"
          maxLength={300}
        />
        <button onClick={sendMessage}
          disabled={!input.trim() || nearbyCount === 0}
          className="cosmos-btn px-3 py-1.5 text-xs"
          style={{ opacity: !input.trim() ? 0.5 : 1 }}>
          ↑
        </button>
      </div>
    </div>
  );
}
