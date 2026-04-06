import express from "express";
import { createServer } from "http";
import { Server } from "socket.io";
import cors from "cors";
import dotenv from "dotenv";
import mongoose from "mongoose";
import authRoutes from "./routes/auth.js";
import { initSocket } from "./sockets/socketManager.js";

dotenv.config();

const app = express();
const httpServer = createServer(app);

const io = new Server(httpServer, {
  cors: {
    // origin: process.env.CLIENT_URL || "http://localhost:5173",
    origin: "*",
    methods: ["GET", "POST"],
    credentials: true,
  },
});

app.use(cors({
  //  origin: process.env.CLIENT_URL || "http://localhost:5173", 
  origin: "*",
  credentials: true 
}));
app.use(express.json());

// Routes
app.use("/api/auth", authRoutes);
app.get("/api/health", (req, res) => res.json({ status: "ok", timestamp: new Date() }));

// Socket setup
initSocket(io);

// MongoDB
mongoose
  .connect(process.env.MONGO_URI || "mongodb://localhost:27017/virtual-cosmos")
  .then(() => {
    console.log("✅ MongoDB connected");
    httpServer.listen(process.env.PORT || 4000, () => {
      console.log(`🚀 Server running on port ${process.env.PORT || 4000}`);
    });
  })
  .catch((err) => {
    console.error("❌ MongoDB connection error:", err);
    process.exit(1);
  });

export { io };
