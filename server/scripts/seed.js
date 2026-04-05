import mongoose from "mongoose";
import dotenv from "dotenv";
import User from "../models/User.js";

dotenv.config();

const dummyUsers = [
  {
    username: "AstroNova",
    email: "demo1@example.com",
    password: "password123",
    avatar: "https://api.dicebear.com/7.x/bottts/svg?seed=AstroNova&backgroundColor=b6e3f4",
  },
  {
    username: "NebulaDrift",
    email: "demo2@example.com",
    password: "password123",
    avatar: "https://api.dicebear.com/7.x/bottts/svg?seed=NebulaDrift&backgroundColor=c0aede",
  },
  {
    username: "StarVoyager",
    email: "demo3@example.com",
    password: "password123",
    avatar: "https://api.dicebear.com/7.x/bottts/svg?seed=StarVoyager&backgroundColor=d1f4e0",
  },
];

async function seed() {
  try {
    await mongoose.connect(process.env.MONGO_URI || "mongodb://localhost:27017/virtual-cosmos");
    console.log("✅ Connected to MongoDB");

    for (const userData of dummyUsers) {
      const existing = await User.findOne({ email: userData.email });
      if (existing) {
        console.log(`⚠️  User ${userData.email} already exists — skipping`);
        continue;
      }
      await User.create(userData);
      console.log(`✅ Created: ${userData.email}`);
    }

    console.log("\n🌌 Seed complete! Demo accounts ready:");
    dummyUsers.forEach((u) =>
      console.log(`   ${u.username}: ${u.email} / ${u.password}`)
    );
  } catch (err) {
    console.error("❌ Seed error:", err);
  } finally {
    await mongoose.disconnect();
    process.exit(0);
  }
}

seed();
