const express = require("express");
const mongoose = require("mongoose");
const Report = require("../models/Report");
const { requireAuth } = require("../middleware/auth");

const router = express.Router();

// POST /api/reports - إنشاء بلاغ جديد (بدون query params مع POST)
router.post("/", requireAuth, async (req, res) => {
try {
const {
title,
type,
category,
description,
image,
location,
eventTime,
custody,
currentLocation,
verificationQuestion,
custodyUpdatedAt
} = req.body;

if (!title || !type || !category ||
  !location ||
  !eventTime) {
  return res.status(400).json({
    message: "العنوان والنوع والتصنيف والموقع والوقت مطلوبة."
  });
}

if (type !== "lost" && type !== "found") {
  return res.status(400).json({
    message: "نوع البلاغ يجب أن يكون lost أو found."
  });
}

const allowedCustody = ["", "held", "security", "left"];
const safeCustody = allowedCustody.includes(custody) ? custody : "";
const validDate = value => value && !Number.isNaN(new Date(value).getTime());
if (!validDate(eventTime) || (custodyUpdatedAt && !validDate(custodyUpdatedAt))) {
  return res.status(400).json({ message: "التاريخ والوقت غير صالحين." });
}
if (![title, category, location].every(value => typeof value === "string" && value.trim()) ||
    title.trim().length > 120) {
  return res.status(400).json({ message: "تحققي من اسم الغرض والتصنيف والموقع." });
}
if (type === "found" && (!safeCustody || !String(currentLocation || "").trim() ||
    (safeCustody === "held" && !String(verificationQuestion || "").trim()))) {
  return res.status(400).json({ message: "أكملي موقع الغرض وسؤال التحقق إذا كان معك." });
}
if (image && (typeof image !== "string" || image.length > 1500000 ||
    !/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(image))) {
  return res.status(400).json({ message: "الصورة غير صالحة أو أكبر من الحد المسموح." });
}

const report = await Report.create({
  userId: req.user.id,
  title: String(title).trim(),
  type,
  category: String(category).trim(),
  description: description ? String(description).trim() : "",
  image: image ? String(image).trim() : "",
  location: String(location).trim(),
  eventTime: new Date(eventTime),
  status: "open",
  custody: type === "found" ? safeCustody : "",
  currentLocation: currentLocation ? String(currentLocation).trim() : "",
  custodyUpdatedAt: type === "found" ? new Date(custodyUpdatedAt || Date.now()) : null,
  verificationQuestion: type === "found" && safeCustody === "held" && verificationQuestion
    ? String(verificationQuestion).trim()
    : ""
});

return res.status(201).json({ report });
} catch (err) {
return res.status(500).json({
message: "حدث خطأ أثناء إنشاء البلاغ.",
error: err.message
});
}
});

// GET /api/reports/my - جلب بلاغات الطالبة المسجلة فقط
router.get("/my", requireAuth, async (req, res) => {
try {
const filter = { userId: req.user.id };

if (req.query.type === "lost" || req.query.type === "found") {
  filter.type = req.query.type;
}

const reports = await Report.find(filter).sort({ createdAt: -1 });
return res.status(200).json({ reports });
} catch (err) {
return res.status(500).json({
message: "حدث خطأ أثناء جلب بلاغاتك.",
error: err.message
});
}
});

// GET /api/reports/:id - جلب تفاصيل بلاغ محدد
router.get("/:id", requireAuth, async (req, res) => {
try {
const { id } = req.params;

if (!mongoose.Types.ObjectId.isValid(id)) {
  return res.status(400).json({
    message: "معرّف البلاغ غير صالح."
  });
}

const report = await Report.findById(id);
if (!report) {
  return res.status(404).json({
    message: "البلاغ غير موجود."
  });
}

return res.status(200).json({ report });
} catch (err) {
return res.status(500).json({
message: "حدث خطأ أثناء جلب تفاصيل البلاغ.",
error: err.message
});
}
});

// PATCH /api/reports/:id/status - تحديث حالة الغرض ومكانه ووقته
router.patch("/:id/status", requireAuth, async (req, res) => {
try {
const { id } = req.params;

if (!mongoose.Types.ObjectId.isValid(id)) {
  return res.status(400).json({
    message: "معرّف البلاغ غير صالح."
  });
}

const report = await Report.findById(id);
if (!report) {
  return res.status(404).json({
    message: "البلاغ غير موجود."
  });
}

// التأكد أن اللي يحدّث البلاغ هو صاحبته فقط
if (report.userId.toString() !== req.user.id) {
  return res.status(403).json({
    message: "غير مصرح لك بتعديل هذا البلاغ."
  });
}

const { custody, currentLocation, status, eventTime, verificationQuestion, custodyUpdatedAt } = req.body;
if (report.status !== "open") return res.status(409).json({ message: "لا يمكن تعديل بلاغ مغلق أو تم تسليمه." });
if (status !== undefined && !["open", "closed"].includes(status)) {
  return res.status(400).json({ message: "حالة البلاغ غير صحيحة." });
}
if (report.type !== "found" && (custody !== undefined || currentLocation !== undefined || verificationQuestion !== undefined || custodyUpdatedAt !== undefined)) {
  return res.status(400).json({ message: "لا يمكن تحديث موقع الاستلام لبلاغ مفقود." });
}
if ((eventTime !== undefined && Number.isNaN(new Date(eventTime).getTime())) ||
    (custodyUpdatedAt !== undefined && Number.isNaN(new Date(custodyUpdatedAt).getTime()))) {
  return res.status(400).json({ message: "التاريخ والوقت غير صالحين." });
}
const allowedCustody = ["", "held", "security", "left"];

if (custody !== undefined) {
  if (!allowedCustody.includes(custody)) {
    return res.status(400).json({
      message: "قيمة وضع الغرض غير صحيحة."
    });
  }
  report.custody = custody;
}

if (currentLocation !== undefined) {
  report.currentLocation = String(currentLocation).trim();
}

if (status !== undefined) {
  report.status = String(status).trim();
}

if (eventTime !== undefined) {
  report.eventTime = new Date(eventTime);
}

if (verificationQuestion !== undefined) {
  report.verificationQuestion = String(verificationQuestion).trim();
}
if (report.type === "found") {
  if (report.custody !== "held") report.verificationQuestion = "";
  if (!report.custody || !report.currentLocation ||
      (report.custody === "held" && !report.verificationQuestion)) {
    return res.status(400).json({ message: "أكملي معلومات الغرض وسؤال التحقق." });
  }
  if (custody !== undefined || currentLocation !== undefined || verificationQuestion !== undefined || custodyUpdatedAt !== undefined) {
    report.custodyUpdatedAt = new Date(custodyUpdatedAt || Date.now());
  }
}
await report.save();
return res.status(200).json({ report });
} catch (err) {
return res.status(500).json({
message: "حدث خطأ أثناء تحديث البلاغ.",
error: err.message
});
}
});

module.exports = router;