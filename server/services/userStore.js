// In-memory store for active cosmos users
// Key: socketId → UserState

const users = new Map();

// Spatial grid for efficient proximity detection
const GRID_CELL_SIZE = 150;
const grid = new Map();

function getCellKey(x, y) {
  const cx = Math.floor(x / GRID_CELL_SIZE);
  const cy = Math.floor(y / GRID_CELL_SIZE);
  return `${cx}:${cy}`;
}

function addToGrid(socketId, x, y) {
  const key = getCellKey(x, y);
  if (!grid.has(key)) grid.set(key, new Set());
  grid.get(key).add(socketId);
}

function removeFromGrid(socketId, x, y) {
  const key = getCellKey(x, y);
  if (grid.has(key)) {
    grid.get(key).delete(socketId);
    if (grid.get(key).size === 0) grid.delete(key);
  }
}

function getNeighborCells(x, y) {
  const cx = Math.floor(x / GRID_CELL_SIZE);
  const cy = Math.floor(y / GRID_CELL_SIZE);
  const neighbors = [];
  for (let dx = -1; dx <= 1; dx++) {
    for (let dy = -1; dy <= 1; dy++) {
      neighbors.push(`${cx + dx}:${cy + dy}`);
    }
  }
  return neighbors;
}

export function addUser(socketId, userData) {
  users.set(socketId, {
    socketId,
    ...userData,
    position: userData.position || { x: 400 + Math.random() * 400, y: 300 + Math.random() * 300 },
    nearbyUsers: new Set(),
    chatRooms: new Set(),
  });
  const user = users.get(socketId);
  addToGrid(socketId, user.position.x, user.position.y);
  return user;
}

export function removeUser(socketId) {
  const user = users.get(socketId);
  if (user) {
    removeFromGrid(socketId, user.position.x, user.position.y);
    users.delete(socketId);
  }
  return user;
}

export function updateUserPosition(socketId, x, y) {
  const user = users.get(socketId);
  if (!user) return null;
  removeFromGrid(socketId, user.position.x, user.position.y);
  user.position = { x, y };
  addToGrid(socketId, x, y);
  return user;
}

export function getUser(socketId) {
  return users.get(socketId);
}

export function getAllUsers() {
  return Array.from(users.values());
}

export function getNearbyUserIds(x, y, radius, excludeSocketId) {
  const cellKeys = getNeighborCells(x, y);
  const candidates = new Set();

  for (const key of cellKeys) {
    if (grid.has(key)) {
      for (const sid of grid.get(key)) {
        if (sid !== excludeSocketId) candidates.add(sid);
      }
    }
  }

  const nearby = [];
  for (const sid of candidates) {
    const u = users.get(sid);
    if (!u) continue;
    const dx = u.position.x - x;
    const dy = u.position.y - y;
    const dist = Math.sqrt(dx * dx + dy * dy);
    if (dist < radius) {
      nearby.push({ socketId: sid, distance: dist });
    }
  }

  return nearby;
}

export function getUserByUserId(userId) {
  for (const [, user] of users) {
    if (user.userId === userId) return user;
  }
  return null;
}

export function getPublicUser(socketId) {
  const u = users.get(socketId);
  if (!u) return null;
  return {
    socketId: u.socketId,
    userId: u.userId,
    username: u.username,
    avatar: u.avatar,
    isGuest: u.isGuest,
    position: u.position,
  };
}

export function getAllPublicUsers() {
  return Array.from(users.values()).map((u) => ({
    socketId: u.socketId,
    userId: u.userId,
    username: u.username,
    avatar: u.avatar,
    isGuest: u.isGuest,
    position: u.position,
  }));
}
