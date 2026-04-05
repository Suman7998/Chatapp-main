require("dotenv").config();
const mongoose = require("mongoose");
const dns = require("dns");

if (dns.setDefaultResultOrder) dns.setDefaultResultOrder("ipv4first");
try { dns.setServers(["8.8.8.8", "8.8.4.4"]); } catch (_) {}

const dropBadIndexes = async () => {
  await mongoose.connect(process.env.MONGODB_URI, {
    serverSelectionTimeoutMS: 30000,
    family: 4,
  });
  console.log("✅ Connected to MongoDB Atlas");

  const db = mongoose.connection.db;

  // Drop the broken inviteCode unique index from rooms collection
  try {
    await db.collection("rooms").dropIndex("inviteCode_1");
    console.log("✅ Dropped bad index: inviteCode_1 from rooms");
  } catch (e) {
    if (e.codeName === "IndexNotFound") {
      console.log("ℹ️  Index inviteCode_1 does not exist — nothing to drop");
    } else {
      console.error("⚠️  Could not drop index:", e.message);
    }
  }

  // Verify remaining indexes
  const indexes = await db.collection("rooms").indexes();
  console.log("📋 Current rooms indexes:", indexes.map(i => i.name));

  await mongoose.disconnect();
  console.log("🚀 Done! You can now run: node server.js");
  process.exit(0);
};

dropBadIndexes().catch((err) => {
  console.error("❌ Error:", err.message);
  process.exit(1);
});
