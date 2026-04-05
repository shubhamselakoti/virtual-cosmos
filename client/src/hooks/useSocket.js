import { useEffect, useRef } from "react";
import { connectSocket, disconnectSocket, getSocket } from "../socket/socket";
import { useAuthStore } from "../store/authStore";
import { useCosmosStore } from "../store/cosmosStore";
import { playProximityEnter, playProximityLeave } from "../utils/sounds";

export function useSocket() {
  const { user, token, sessionToken, isGuest, logout } = useAuthStore();
  const {
    initWorld,
    addUser,
    removeUser,
    updateUserPosition,
    addNearbyUser,
    removeNearbyUser,
    addChatMessage,
    setMySocketId,
    clearWorld,
  } = useCosmosStore();

  const joinedRef = useRef(false);

  useEffect(() => {
    if (!user) return;

    const socket = connectSocket();

    socket.on("connect", () => {
      if (joinedRef.current) return;
      joinedRef.current = true;

      const joinPayload = isGuest
        ? { isGuest: true, username: user.username }
        : { isGuest: false, token, sessionToken };

      socket.emit("user:join", joinPayload);
    });

    socket.on("world:state", ({ users, yourSocketId, proximityRadius }) => {
      setMySocketId(yourSocketId);
      initWorld(users, yourSocketId, proximityRadius);
    });

    socket.on("user:joined", (userData) => {
      addUser(userData);
    });

    socket.on("user:left", ({ socketId }) => {
      removeUser(socketId);
    });

    socket.on("user:moved", ({ socketId, x, y }) => {
      updateUserPosition(socketId, x, y);
    });

    socket.on("proximity:enter", ({ user: nearbyUser, roomId }) => {
      addNearbyUser(nearbyUser, roomId);
      playProximityEnter();
    });

    socket.on("proximity:leave", ({ socketId, roomId }) => {
      removeNearbyUser(socketId, roomId);
      playProximityLeave();
    });

    socket.on("chat:message", (message) => {
      addChatMessage(message.roomId, message);
    });

    socket.on("session:invalidated", ({ message }) => {
      console.warn("Session invalidated:", message);
      logout();
      clearWorld();
    });

    socket.on("error:auth", ({ message }) => {
      console.error("Auth error:", message);
      logout();
      clearWorld();
    });

    socket.on("disconnect", () => {
      joinedRef.current = false;
    });

    return () => {
      joinedRef.current = false;
      socket.off("connect");
      socket.off("world:state");
      socket.off("user:joined");
      socket.off("user:left");
      socket.off("user:moved");
      socket.off("proximity:enter");
      socket.off("proximity:leave");
      socket.off("chat:message");
      socket.off("session:invalidated");
      socket.off("error:auth");
      socket.off("disconnect");
      disconnectSocket();
      clearWorld();
    };
  }, [user]);

  return getSocket();
}
