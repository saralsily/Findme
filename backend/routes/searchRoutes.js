
const express = require("express");
const Report = require("../models/Report");
const { requireAuth } = require("../middleware/auth");

const router = express.Router();

// GET /api/search?q=phone
router.get("/", requireAuth, async (req, res) => {
  try {
    const q = typeof req.query.q === "string"
      ? req.query.q.trim()
      : "";

    if (!q) {
      return res.status(400).json({
        message: "يرجى إدخال اسم الغرض للبحث."
      });
    }

    if (q.length > 120) {
      return res.status(400).json({
        message: "عبارة البحث طويلة جدًا."
      });
    }

    const reports = await Report.find({
      status: "open",
      ...(req.query.type === "found" ? { type: "found" } : {}),
      userId: { $ne: req.user.id },
     title: {
  $regex: q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
  $options: "i"
}    })
      .select("-image")
      .sort({ createdAt: -1 })
      .limit(50);

    return res.status(200).json({
      query: q,
      count: reports.length,
      reports
    });

  } catch (err) {
    console.error("Search error:", err);
    return res.status(500).json({
      message: "حدث خطأ أثناء البحث."
    });
  }
});

module.exports = router;
