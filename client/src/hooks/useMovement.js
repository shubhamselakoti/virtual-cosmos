import { useEffect, useRef, useCallback } from "react";
import { getSocket } from "../socket/socket";
import { useCosmosStore } from "../store/cosmosStore";

const SPEED = 3.5;
const WORLD_W = 3000;
const WORLD_H = 3000;
const EMIT_INTERVAL = 40; // ms

export function useMovement(positionRef, onPositionChange) {
  const setMyPosition = useCosmosStore((s) => s.setMyPosition);
  const keysRef = useRef({});
  const lastEmitRef = useRef(0);
  const animFrameRef = useRef(null);

  const handleKeyDown = useCallback((e) => {
    // Don't intercept if typing in input/textarea
    if (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA") {
      return;
    }

    const key = e.key.toLowerCase();
    if (["w", "a", "s", "d", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(key)) {
      e.preventDefault();
      keysRef.current[key] = true;
    }
  }, []);

  const handleKeyUp = useCallback((e) => {
    keysRef.current[e.key.toLowerCase()] = false;
  }, []);

  useEffect(() => {
    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
    };
  }, []);

  useEffect(() => {
    const loop = () => {
      const keys = keysRef.current;
      let dx = 0, dy = 0;

      if (keys["w"] || keys["arrowup"]) dy -= SPEED;
      if (keys["s"] || keys["arrowdown"]) dy += SPEED;
      if (keys["a"] || keys["arrowleft"]) dx -= SPEED;
      if (keys["d"] || keys["arrowright"]) dx += SPEED;

      if (dx !== 0 || dy !== 0) {
        // Normalize diagonal
        if (dx !== 0 && dy !== 0) {
          const norm = Math.sqrt(2);
          dx /= norm;
          dy /= norm;
        }

        const pos = positionRef.current;
        const nx = Math.max(30, Math.min(WORLD_W - 30, pos.x + dx));
        const ny = Math.max(30, Math.min(WORLD_H - 30, pos.y + dy));

        positionRef.current = { x: nx, y: ny };
        onPositionChange(nx, ny);
        setMyPosition(nx, ny);

        // Throttled socket emit
        const now = Date.now();
        if (now - lastEmitRef.current >= EMIT_INTERVAL) {
          lastEmitRef.current = now;
          const socket = getSocket();
          if (socket?.connected) {
            socket.emit("user:move", { x: nx, y: ny });
          }
        }
      }

      animFrameRef.current = requestAnimationFrame(loop);
    };

    animFrameRef.current = requestAnimationFrame(loop);
    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, [onPositionChange]);
}
