
const express = require("express");
const mongoose = require("mongoose");
const Claim = require("../models/Claim");
const Report = require("../models/Report");
const { requireAuth } = require("../middleware/auth");

const router = express.Router();

function validId(id) {
  return mongoose.isValidObjectId(id);
}

// Create pickup request
router.post("/", requireAuth, async (req, res) => {
  try {
    const { foundReportId, verificationAnswer } = req.body;

    if (!validId(foundReportId)) {
      return res.status(400).json({
        message: "Invalid report ID"
      });
    }

    if (
      typeof verificationAnswer !== "string" ||
      !verificationAnswer.trim() ||
      verificationAnswer.length > 1000
    ) {
      return res.status(400).json({
        message: "A valid verification answer is required"
      });
    }

    const report = await Report.findById(foundReportId);

    if (!report || report.type !== "found" || report.status !== "open" || report.custody !== "held" || !report.verificationQuestion) {
      return res.status(404).json({
        message: "Open found report not found"
      });
    }

    if (String(report.userId) === String(req.user.id)) {
      return res.status(403).json({
        message: "You cannot claim your own report"
      });
    }

    const existing = await Claim.findOne({
      foundReportId,
      requesterId: req.user.id
    });

    if (existing) {
      return res.status(409).json({
        message: "You already submitted a request"
      });
    }

    const claim = await Claim.create({
      foundReportId,
      requesterId: req.user.id,
      verificationAnswer: verificationAnswer.trim()
    });

    return res.status(201).json({
      message: "Pickup request created",
      claim
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        message: "You already submitted a request"
      });
    }

    console.error("Create claim error:", error);
    return res.status(500).json({
      message: "Failed to create pickup request"
    });
  }
});

// My submitted requests
router.get("/my", requireAuth, async (req, res) => {
  try {
    const claims = await Claim.find({
      requesterId: req.user.id
    })
      .populate("foundReportId", "title category location status")
      .sort({ createdAt: -1 });

    return res.json({ claims });
  } catch (error) {
    return res.status(500).json({
      message: "Failed to load requests"
    });
  }
});

// Requests received for my found reports
router.get("/received", requireAuth, async (req, res) => {
  try {
    const reports = await Report.find({
      userId: req.user.id,
      type: "found"
    }).select("_id");

    const reportIds = reports.map(report => report._id);

    const claims = await Claim.find({
      foundReportId: { $in: reportIds }
    })
      .select("+verificationAnswer")
      .populate("requesterId", "name")
      .populate("foundReportId", "title category status")
      .sort({ createdAt: -1 });

    return res.json({ claims });
  } catch (error) {
    return res.status(500).json({
      message: "Failed to load received requests"
    });
  }
});

// Accept or reject a request
router.patch("/:claimId/decision", requireAuth, async (req, res) => {
  try {
    const { claimId } = req.params;
    const { status, decisionNote } = req.body;

    if (!validId(claimId)) {
      return res.status(400).json({
        message: "Invalid request ID"
      });
    }

    if (!["accepted", "rejected"].includes(status)) {
      return res.status(400).json({
        message: "Status must be accepted or rejected"
      });
    }

    if (
      decisionNote !== undefined &&
      (typeof decisionNote !== "string" ||
        decisionNote.length > 1000)
    ) {
      return res.status(400).json({
        message: "Invalid decision note"
      });
    }

    const claim = await Claim.findById(claimId);

    if (!claim) {
      return res.status(404).json({
        message: "Request not found"
      });
    }

    const report = await Report.findById(claim.foundReportId);

    if (!report || String(report.userId) !== String(req.user.id)) {
      return res.status(403).json({
        message: "Not authorized"
      });
    }

    if (claim.status !== "pending" || report.status !== "open") {
      return res.status(409).json({
        message: "Request cannot be updated"
      });
    }

    if (status === "accepted") {
      if (report.custody !== "held" || !report.verificationQuestion) {
        return res.status(409).json({ message: "الغرض لم يعد متاحًا لطلب الاستلام." });
      }
      const accepted = await Claim.exists({
        foundReportId: report._id,
        status: { $in: ["accepted", "completed"] },
        _id: { $ne: claim._id }
      });

      if (accepted) {
        return res.status(409).json({
          message: "Another request is already accepted"
        });
      }
    }

    claim.status = status;
    claim.decisionNote = decisionNote || "";
    await claim.save();

    return res.json({
      message: "Request updated",
      claim
    });
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ message: "Another request is already accepted" });
    console.error("Decision error:", error);
    return res.status(500).json({
      message: "Failed to update request"
    });
  }
});

// Schedule pickup
router.patch("/:claimId/pickup", requireAuth, async (req, res) => {
  try {
    const { claimId } = req.params;
    const { pickupDate, pickupLocation } = req.body;

    if (!validId(claimId)) {
      return res.status(400).json({
        message: "Invalid request ID"
      });
    }

    const date = new Date(pickupDate);

    if (
      !pickupDate ||
      Number.isNaN(date.getTime()) ||
      date.getTime() <= Date.now() ||
      typeof pickupLocation !== "string" ||
      !pickupLocation.trim() ||
      pickupLocation.length > 300
    ) {
      return res.status(400).json({
        message: "Valid future date and location required"
      });
    }

    const claim = await Claim.findById(claimId);

    if (!claim) {
      return res.status(404).json({
        message: "Request not found"
      });
    }

    const report = await Report.findById(claim.foundReportId);

    if (!report || String(report.userId) !== String(req.user.id)) {
      return res.status(403).json({
        message: "Not authorized"
      });
    }

    if (claim.status !== "accepted") {
      return res.status(409).json({
        message: "Only accepted requests can be scheduled"
      });
    }

    claim.pickupDate = date;
    claim.pickupLocation = pickupLocation.trim();

    await claim.save();

    return res.json({
      message: "Pickup scheduled",
      claim
    });
  } catch (error) {
    return res.status(500).json({
      message: "Failed to schedule pickup"
    });
  }
});

// Complete pickup
router.patch("/:claimId/complete", requireAuth, async (req, res) => {
  try {
    const { claimId } = req.params;

    if (!validId(claimId)) {
      return res.status(400).json({
        message: "Invalid request ID"
      });
    }

    const claim = await Claim.findById(claimId);

    if (!claim) {
      return res.status(404).json({
        message: "Request not found"
      });
    }

    const report = await Report.findById(claim.foundReportId);

    if (!report || String(report.userId) !== String(req.user.id)) {
      return res.status(403).json({
        message: "Not authorized"
      });
    }

    if (
      claim.status !== "accepted" ||
      !claim.pickupDate ||
      !claim.pickupLocation
    ) {
      return res.status(409).json({
        message: "Accepted and scheduled request required"
      });
    }

    claim.status = "completed";
    await claim.save();

    // Other pending claims are no longer actionable.
    await Claim.updateMany({
      foundReportId: report._id,
      status: "pending"
    }, {
      $set: {
        status: "rejected",
        decisionNote: "Item already handed over"
      }
    });

    report.status = "delivered";
    await report.save();

    return res.json({
      message: "Pickup completed",
      claim
    });
  } catch (error) {
    console.error("Complete pickup error:", error);
    return res.status(500).json({
      message: "Failed to complete pickup"
    });
  }
});

// Private conversation between the finder and approved requester.
async function conversation(req, res) {
  if (!validId(req.params.claimId)) {
    res.status(400).json({ message: "معرّف الطلب غير صالح." });
    return null;
  }
  const claim = await Claim.findById(req.params.claimId).select("+messages");
  if (!claim) {
    res.status(404).json({ message: "الطلب غير موجود." });
    return null;
  }
  const report = await Report.findById(claim.foundReportId).select("title userId");
  if (!report || (String(claim.requesterId) !== req.user.id && String(report.userId) !== req.user.id)) {
    res.status(403).json({ message: "غير مصرح لك برؤية المحادثة." });
    return null;
  }
  if (!["accepted", "completed"].includes(claim.status)) {
    res.status(403).json({ message: "التواصل متاح بعد الموافقة على الطلب." });
    return null;
  }
  return { claim, report };
}

router.get("/:claimId/messages", requireAuth, async (req, res) => {
  try {
    const result = await conversation(req, res);
    if (!result) return;
    const { claim, report } = result;
    res.json({ title: report.title, reportId: String(report._id),
      status: claim.status, isFinder: String(report.userId) === req.user.id,
      messages: claim.messages || [] });
  } catch (_) {
    res.status(500).json({ message: "تعذر تحميل المحادثة." });
  }
});

router.post("/:claimId/messages", requireAuth, async (req, res) => {
  try {
    const result = await conversation(req, res);
    if (!result) return;
    const { claim } = result;
    const text = typeof req.body.text === "string" ? req.body.text.trim() : "";
    if (!text || text.length > 1000) return res.status(400).json({ message: "اكتبي رسالة من ١ إلى ١٠٠٠ حرف." });
    const updated = await Claim.findOneAndUpdate(
      { _id: claim._id, status: "accepted" },
      { $push: { messages: { $each: [{ senderId: req.user.id, text, sentAt: new Date() }], $slice: -200 } } },
      { new: true, runValidators: true }
    ).select("+messages");
    if (!updated) return res.status(409).json({ message: "المحادثة مغلقة." });
    res.status(201).json({ messages: updated.messages });
  } catch (_) {
    res.status(500).json({ message: "تعذر إرسال الرسالة." });
  }
});

module.exports = router;
