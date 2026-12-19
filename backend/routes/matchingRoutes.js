
const express = require("express");
const mongoose = require("mongoose");
const Report = require("../models/Report");
const { requireAuth } = require("../middleware/auth");

const router = express.Router();

function normalize(value) {
  return String(value || "").trim().toLowerCase();
}

function calculateMatch(lost, found) {
  let score = 0;
  const reasons = [];

  if (
    normalize(lost.category) &&
    normalize(lost.category) === normalize(found.category)
  ) {
    score += 40;
    reasons.push("Same category");
  }

  if (
    normalize(lost.location) &&
    normalize(lost.location) === normalize(found.location)
  ) {
    score += 35;
    reasons.push("Same location");
  }

  if (lost.eventTime && found.eventTime) {
    const days = Math.abs(
      new Date(lost.eventTime) - new Date(found.eventTime)
    ) / 86400000;

    if (days <= 7) {
      score += 25;
      reasons.push("Within 7 days");
    }
  }

  return { score, reasons };
}

router.get("/:reportId", requireAuth, async (req, res) => {
  try {
    const { reportId } = req.params;

    if (!mongoose.isValidObjectId(reportId)) {
      return res.status(400).json({
        message: "Invalid report ID"
      });
    }

    const lost = await Report.findById(reportId);

    if (!lost) {
      return res.status(404).json({
        message: "Report not found"
      });
    }

    if (lost.type !== "lost" || lost.status !== "open") {
      return res.status(400).json({
        message: "An open lost report is required"
      });
    }

    if (String(lost.userId) !== String(req.user.id)) {
      return res.status(403).json({
        message: "You can only match your own lost reports"
      });
    }

    const foundReports = await Report.find({
      type: "found",
      status: "open",
      userId: { $ne: lost.userId }
    });

    const matches = foundReports
      .map(found => {
        const result = calculateMatch(lost, found);

        return {
          reportId: found._id,
          title: found.title,
          category: found.category,
          location: found.location,
          score: result.score,
          reasons: result.reasons
        };
      })
      .filter(match => match.score >= 40)
      .sort((a, b) => b.score - a.score);

    return res.json({
      lostReportId: lost._id,
      totalMatches: matches.length,
      matches
    });
  } catch (error) {
    console.error("Matching error:", error);
    return res.status(500).json({
      message: "Matching failed"
    });
  }
});

module.exports = router;
