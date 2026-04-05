import jwt from "jsonwebtoken";
import User from "../models/User.js";
import {
  addUser,
  removeUser,
  updateUserPosition,
  getUser,
  getAllPublicUsers,
  getPublicUser,
  getUserByUserId,
} from "../services/userStore.js";
import {
  computeProximityChanges,
  getRoomId,
  PROXIMITY_RADIUS,
} from "../services/proximityService.js";

let _io = null;

// Throttle: last move timestamp per socket
const lastMoveTime = new Map();
const MOVE_THROTTLE_MS = 40; // ~25 updates/sec

export function initSocket(io) {
  _io = io;

  io.on("connection", async (socket) => {
    console.log(`🔌 Socket connected: ${socket.id}`);

    // ─── AUTH / JOIN ───────────────────────────────────────────
    socket.on("user:join", async (data) => {
      try {
        let userData;

        if (data.isGuest) {
          // Guest user — no DB
          userData = {
            userId: `guest_${socket.id}`,
            username: data.username || `Guest_${socket.id.slice(0, 5)}`,
            avatar: `https://api.dicebear.com/7.x/bottts/svg?seed=${socket.id}&backgroundColor=ffd5dc,ffdfbf,c0aede`,
            isGuest: true,
          };
        } else {
          // Authenticated user — verify JWT + session token
          const decoded = jwt.verify(
            data.token,
            process.env.JWT_SECRET || "cosmos-secret-key"
          );
          const user = await User.findById(decoded.userId);

          if (!user) {
            socket.emit("error:auth", { message: "User not found" });
            return;
          }

          // Session guard: invalidate old socket if any
          const existingUser = getUserByUserId(user._id.toString());
          if (existingUser) {
            io.to(existingUser.socketId).emit("session:invalidated", {
              message: "Your session was opened in another tab.",
            });
            // Clean up old socket's proximity
            handleDisconnect(existingUser.socketId, io);
            io.sockets.sockets.get(existingUser.socketId)?.disconnect(true);
          }

          // Check session token matches
          if (
            data.sessionToken &&
            user.activeSessionToken !== data.sessionToken
          ) {
            socket.emit("session:invalidated", {
              message: "Session expired. Please log in again.",
            });
            return;
          }

          userData = {
            userId: user._id.toString(),
            username: user.username,
            avatar: user.avatar,
            isGuest: false,
          };
        }

        // Register user in store
        const startX = 600 + Math.random() * 600;
        const startY = 400 + Math.random() * 400;
        addUser(socket.id, { ...userData, position: { x: startX, y: startY } });

        // Send existing users to new user
        socket.emit("world:state", {
          users: getAllPublicUsers().filter((u) => u.socketId !== socket.id),
          yourSocketId: socket.id,
          proximityRadius: PROXIMITY_RADIUS,
        });

        // Broadcast new user to everyone else
        socket.broadcast.emit("user:joined", getPublicUser(socket.id));

        console.log(`✅ User joined: ${userData.username} (${socket.id})`);
      } catch (err) {
        console.error("user:join error:", err.message);
        socket.emit("error:auth", { message: "Authentication failed" });
      }
    });

    // ─── MOVEMENT ─────────────────────────────────────────────
    socket.on("user:move", (data) => {
      const now = Date.now();
      const last = lastMoveTime.get(socket.id) || 0;
      if (now - last < MOVE_THROTTLE_MS) return;
      lastMoveTime.set(socket.id, now);

      const { x, y } = data;
      if (typeof x !== "number" || typeof y !== "number") return;

      const clampedX = Math.max(0, Math.min(x, 3000));
      const clampedY = Math.max(0, Math.min(y, 3000));

      updateUserPosition(socket.id, clampedX, clampedY);

      // Broadcast position to all
      socket.broadcast.emit("user:moved", {
        socketId: socket.id,
        x: clampedX,
        y: clampedY,
      });

      // Proximity detection
      const { entered, left } = computeProximityChanges(socket.id, clampedX, clampedY);

      for (const otherSocketId of entered) {
        const otherUser = getUser(otherSocketId);
        if (!otherUser) continue;

        // Update the other user's nearby set too
        otherUser.nearbyUsers.add(socket.id);

        const roomId = getRoomId([socket.id, otherSocketId]);

        socket.join(roomId);
        io.sockets.sockets.get(otherSocketId)?.join(roomId);

        // Notify both parties
        socket.emit("proximity:enter", {
          user: getPublicUser(otherSocketId),
          roomId,
        });
        io.to(otherSocketId).emit("proximity:enter", {
          user: getPublicUser(socket.id),
          roomId,
        });
      }

      for (const otherSocketId of left) {
        const otherUser = getUser(otherSocketId);
        if (otherUser) {
          otherUser.nearbyUsers.delete(socket.id);
        }

        const roomId = getRoomId([socket.id, otherSocketId]);

        socket.leave(roomId);
        io.sockets.sockets.get(otherSocketId)?.leave(roomId);

        socket.emit("proximity:leave", {
          socketId: otherSocketId,
          roomId,
        });
        io.to(otherSocketId).emit("proximity:leave", {
          socketId: socket.id,
          roomId,
        });
      }
    });

    // ─── CHAT ─────────────────────────────────────────────────
    socket.on("chat:message", (data) => {
      const user = getUser(socket.id);
      if (!user) return;

      const { roomId, message } = data;
      if (!message?.trim() || !roomId) return;
      if (message.length > 500) return;

      // Ensure sender is in this room
      if (!socket.rooms.has(roomId)) return;

      const payload = {
        id: `${socket.id}_${Date.now()}`,
        socketId: socket.id,
        userId: user.userId,
        username: user.username,
        avatar: user.avatar,
        message: message.trim(),
        timestamp: new Date().toISOString(),
        roomId,
      };

      io.to(roomId).emit("chat:message", payload);
    });

    // ─── DISCONNECT ───────────────────────────────────────────
    socket.on("disconnect", () => {
      handleDisconnect(socket.id, io);
    });
  });
}

function handleDisconnect(socketId, io) {
  const user = removeUser(socketId);
  if (!user) return;

  // Notify nearby users
  for (const nearbyId of user.nearbyUsers) {
    const nearby = getUser(nearbyId);
    if (nearby) {
      nearby.nearbyUsers.delete(socketId);
      io.to(nearbyId).emit("proximity:leave", { socketId, roomId: null });
    }
  }

  lastMoveTime.delete(socketId);
  io.emit("user:left", { socketId });
  console.log(`👋 User disconnected: ${user.username} (${socketId})`);
}
