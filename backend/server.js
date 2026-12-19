const path = require("path");
require("dotenv").config({ path: path.join(__dirname, ".env") });
// A private per-process secret is used for localhost when .env is not configured.
if (!process.env.JWT_SECRET) process.env.JWT_SECRET = require("crypto").randomBytes(32).toString("hex");
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");

const authRoutes = require("./routes/auth");
const reportRoutes = require("./routes/reports");
const searchRoutes = require("./routes/searchRoutes");
const matchingRoutes = require("./routes/matchingRoutes");
const claimRoutes = require("./routes/claimRoutes");
const app = express();
const PORT = process.env.PORT || 5000;
const MONGO_URI =
process.env.MONGO_URI || "mongodb://127.0.0.1:27017/findme_db";

app.use(cors());
app.use(express.json({ limit: "2mb" }));

// تقديم ملفات الواجهة الأمامية من مجلد frontend
app.use(express.static(path.join(__dirname, "..", "frontend")));

// مسارات الـ API الخاصة بالحسابات والبلاغات
app.use("/api/auth", authRoutes);
app.use("/api/reports", reportRoutes);
app.use("/api/search", searchRoutes);
app.use("/api/matching", matchingRoutes);
app.use("/api/claims", claimRoutes);
mongoose
.connect(MONGO_URI)
.then(() => {
console.log("Connected to MongoDB");
app.listen(PORT, () => {
console.log(`Server running on http://localhost:${PORT}`);
});
})
.catch((err) => {
console.error("MongoDB connection error:", err.message);
process.exitCode = 1;
});