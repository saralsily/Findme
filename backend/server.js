require("dotenv").config();
const path = require("path");
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");

const authRoutes = require("./routes/auth");
const reportRoutes = require("./routes/reports");

const app = express();
const PORT = process.env.PORT || 5000;
const MONGO_URI =
process.env.MONGO_URI || "mongodb://127.0.0.1:27017/findme_db";

app.use(cors());
app.use(express.json());

// تقديم ملفات الواجهة الأمامية من مجلد frontend
app.use(express.static(path.join(__dirname, "..", "frontend")));

// مسارات الـ API الخاصة بالحسابات والبلاغات
app.use("/api/auth", authRoutes);
app.use("/api/reports", reportRoutes);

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
});