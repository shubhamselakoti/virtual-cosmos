# 🌌 Virtual Cosmos

A real-time 2D multiplayer virtual environment where users interact based on **proximity**. Built as a portfolio-grade MERN stack project with Socket.IO, PixiJS, and Zustand.

---

## ✨ Features

- **2D Real-Time World** rendered with PixiJS — grid-based cosmos with smooth camera follow
- **Proximity System** — chat auto-connects when users come within 150px, disconnects when they leave
- **Spatial Grid Optimization** — O(1) proximity lookup using grid partitioning
- **Full Auth** — JWT login/signup + single active session enforcement
- **Guest Mode** — no DB, no persistence, socket-only lifetime
- **3 Demo Accounts** — quick-login cards on the auth page
- **Group Chat** — multiple users in range form a group chat room
- **MiniMap** — canvas-based live minimap
- **Light/Dark Mode** — persisted in localStorage, smooth transitions
- **Proximity SFX** — Web Audio API tones on enter/leave
- **Movement throttling** — ~25 updates/sec via requestAnimationFrame + emit throttle
- **Smart Lerp** — avatar positions interpolate smoothly, no jitter

---

## 🏗 Architecture

```
virtual-cosmos/
├── client/                   # Vite + React frontend
│   └── src/
│       ├── pages/            # LoginPage, CosmosPage
│       ├── components/
│       │   ├── canvas/       # PixiJS CosmosCanvas
│       │   ├── ChatPanel     # Proximity-aware chat UI
│       │   ├── NearbyIndicator
│       │   ├── MiniMap
│       │   └── TopBar
│       ├── store/            # Zustand stores (auth, cosmos, theme)
│       ├── hooks/            # useSocket, useMovement
│       ├── socket/           # Socket singleton
│       └── utils/            # Sound effects
│
└── server/                   # Express + Socket.IO backend
    ├── models/User.js        # Mongoose schema
    ├── controllers/          # Auth REST endpoints
    ├── middlewares/          # JWT auth middleware
    ├── routes/               # Express routes
    ├── services/
    │   ├── userStore.js      # In-memory spatial grid
    │   └── proximityService.js
    ├── sockets/socketManager.js  # All real-time logic
    └── scripts/seed.js       # Demo account seeding
```

### Real-Time Flow

```
Client joins → socket "user:join"
           → server validates JWT / creates guest
           → broadcasts to all: "user:joined"
           → sends "world:state" with existing users

Client moves (WASD) → requestAnimationFrame loop
           → throttled "user:move" emit (40ms)
           → server: updatePosition → proximity scan (spatial grid)
           → "proximity:enter" / "proximity:leave" events
           → both users join/leave shared socket room
           → "chat:message" broadcasts only to room members
```

### Proximity Engine

The server uses a **spatial grid** (cell size 150px) for O(1) lookup instead of O(n²) distance checks:

1. On each `user:move`, the moved user is removed from its old grid cell and added to the new one
2. Neighbor cells (3×3 = 9 cells max) are scanned for candidates
3. Euclidean distance is checked only against candidates
4. Delta (entered/left) is computed against the user's previous nearby set

---

## 🚀 Setup

### Prerequisites
- Node.js 18+
- MongoDB (local or Atlas)

### 1. Clone & Install

```bash
git clone https://github.com/yourname/virtual-cosmos
cd virtual-cosmos
npm run install:all
```

### 2. Configure Environment

```bash
# Server
cp server/.env.example server/.env
# Edit: MONGO_URI, JWT_SECRET, CLIENT_URL

# Client
cp client/.env.example client/.env
# Edit: VITE_API_URL, VITE_SOCKET_URL
```

### 3. Seed Demo Accounts

```bash
npm run seed
```

Creates:
| Username | Email | Password |
|---|---|---|
| AstroNova | demo1@example.com | password123 |
| NebulaDrift | demo2@example.com | password123 |
| StarVoyager | demo3@example.com | password123 |

### 4. Run

```bash
npm run dev
```

- Frontend: http://localhost:5173
- Backend: http://localhost:4000
- Health: http://localhost:4000/api/health

---

## 🎮 Controls

| Key | Action |
|---|---|
| W / ↑ | Move up |
| S / ↓ | Move down |
| A / ← | Move left |
| D / → | Move right |

- **Approach** another user → chat activates automatically with a chime
- **Move away** → chat disconnects with a tone
- **Multiple users nearby** → group chat room is created

---

## 🔐 Security Notes

- Passwords hashed with bcrypt (12 rounds)
- JWT with 7-day expiry
- Session token rotated on every login (invalidates previous sessions)
- Guest users: zero DB writes, cleaned on disconnect
- Socket messages validated server-side (room membership, message length)

---

## 📡 Socket Events Reference

| Event | Direction | Payload |
|---|---|---|
| `user:join` | C→S | `{ token, sessionToken }` or `{ isGuest, username }` |
| `world:state` | S→C | `{ users[], yourSocketId, proximityRadius }` |
| `user:joined` | S→C | user object |
| `user:left` | S→C | `{ socketId }` |
| `user:move` | C→S | `{ x, y }` |
| `user:moved` | S→C | `{ socketId, x, y }` |
| `proximity:enter` | S→C | `{ user, roomId }` |
| `proximity:leave` | S→C | `{ socketId, roomId }` |
| `chat:message` | C→S | `{ roomId, message }` |
| `chat:message` | S→C | full message object |
| `session:invalidated` | S→C | `{ message }` |

---

## 🧩 Tech Stack

| Layer | Tech |
|---|---|
| Frontend rendering | PixiJS 7 |
| React state | Zustand (persist middleware) |
| Routing | React Router v6 |
| Styling | Tailwind CSS |
| Real-time | Socket.IO |
| Backend | Express 4 |
| Database | MongoDB + Mongoose |
| Auth | JWT + bcryptjs |
| Build | Vite 5 |
