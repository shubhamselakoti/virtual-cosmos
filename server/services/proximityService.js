import {
  getUser,
  getNearbyUserIds,
  getAllUsers,
} from "./userStore.js";

export const PROXIMITY_RADIUS = 150;

// Returns { entered: [...socketIds], left: [...socketIds] }
export function computeProximityChanges(socketId, x, y) {
  const user = getUser(socketId);
  if (!user) return { entered: [], left: [] };

  const currentNearby = new Set(
    getNearbyUserIds(x, y, PROXIMITY_RADIUS, socketId).map((u) => u.socketId)
  );

  const previousNearby = user.nearbyUsers;

  const entered = [...currentNearby].filter((sid) => !previousNearby.has(sid));
  const left = [...previousNearby].filter((sid) => !currentNearby.has(sid));

  // Update user's nearby set
  user.nearbyUsers = currentNearby;

  return { entered, left };
}

// Get or create a room ID for a set of socket IDs
export function getRoomId(socketIds) {
  return [...socketIds].sort().join("__");
}

// Check if two users are still within proximity
export function areUsersInProximity(socketId1, socketId2) {
  const u1 = getUser(socketId1);
  const u2 = getUser(socketId2);
  if (!u1 || !u2) return false;

  const dx = u1.position.x - u2.position.x;
  const dy = u1.position.y - u2.position.y;
  return Math.sqrt(dx * dx + dy * dy) < PROXIMITY_RADIUS;
}
