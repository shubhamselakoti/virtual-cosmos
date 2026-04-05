import { create } from "zustand";

export const useCosmosStore = create((set, get) => ({
  // All users in the world
  users: {},
  mySocketId: null,
  myPosition: { x: 800, y: 600 },
  proximityRadius: 150,

  // Nearby users & chat
  nearbyUsers: {}, // socketId -> user
  chatRooms: {}, // roomId -> { users, messages[] }
  activeRoomId: null,

  // UI
  isChatOpen: false,

  setMySocketId: (id) => set({ mySocketId: id }),
  setMyPosition: (x, y) => set({ myPosition: { x, y } }),
  setProximityRadius: (r) => set({ proximityRadius: r }),

  // World state from server
  initWorld: (users, mySocketId, proximityRadius) => {
    const usersMap = {};
    users.forEach((u) => { usersMap[u.socketId] = u; });
    set({ users: usersMap, mySocketId, proximityRadius });
  },

  addUser: (user) =>
    set((s) => ({ users: { ...s.users, [user.socketId]: user } })),

  removeUser: (socketId) =>
    set((s) => {
      const users = { ...s.users };
      delete users[socketId];
      const nearbyUsers = { ...s.nearbyUsers };
      delete nearbyUsers[socketId];
      return { users, nearbyUsers };
    }),

  updateUserPosition: (socketId, x, y) =>
    set((s) => {
      if (!s.users[socketId]) return {};
      return {
        users: {
          ...s.users,
          [socketId]: { ...s.users[socketId], position: { x, y } },
        },
      };
    }),

  // Proximity
  addNearbyUser: (user, roomId) =>
    set((s) => {
      const nearbyUsers = { ...s.nearbyUsers, [user.socketId]: user };
      const chatRooms = { ...s.chatRooms };
      if (!chatRooms[roomId]) {
        chatRooms[roomId] = { users: [user], messages: [] };
      } else if (!chatRooms[roomId].users.find((u) => u.socketId === user.socketId)) {
        chatRooms[roomId] = {
          ...chatRooms[roomId],
          users: [...chatRooms[roomId].users, user],
        };
      }
      return {
        nearbyUsers,
        chatRooms,
        activeRoomId: roomId,
        isChatOpen: true,
      };
    }),

  removeNearbyUser: (socketId, roomId) =>
    set((s) => {
      const nearbyUsers = { ...s.nearbyUsers };
      delete nearbyUsers[socketId];

      const chatRooms = { ...s.chatRooms };
      if (roomId && chatRooms[roomId]) {
        const users = chatRooms[roomId].users.filter((u) => u.socketId !== socketId);
        if (users.length === 0) {
          delete chatRooms[roomId];
        } else {
          chatRooms[roomId] = { ...chatRooms[roomId], users };
        }
      }

      const nearbyCount = Object.keys(nearbyUsers).length;
      const newActiveRoom = nearbyCount > 0 ? (chatRooms[s.activeRoomId] ? s.activeRoomId : Object.keys(chatRooms)[0]) : null;

      return {
        nearbyUsers,
        chatRooms,
        activeRoomId: newActiveRoom,
        isChatOpen: nearbyCount > 0,
      };
    }),

  addChatMessage: (roomId, message) =>
    set((s) => {
      if (!s.chatRooms[roomId]) return {};
      return {
        chatRooms: {
          ...s.chatRooms,
          [roomId]: {
            ...s.chatRooms[roomId],
            messages: [...s.chatRooms[roomId].messages, message],
          },
        },
      };
    }),

  setActiveRoom: (roomId) => set({ activeRoomId: roomId }),
  toggleChat: () => set((s) => ({ isChatOpen: !s.isChatOpen })),
  setChatOpen: (val) => set({ isChatOpen: val }),

  clearWorld: () =>
    set({
      users: {},
      mySocketId: null,
      myPosition: { x: 800, y: 600 },
      nearbyUsers: {},
      chatRooms: {},
      activeRoomId: null,
      isChatOpen: false,
    }),
}));
