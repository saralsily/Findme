const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const { requireAuth } = require("../middleware/auth");

const router = express.Router();

function createToken(user) {
const secret = process.env.JWT_SECRET;
return jwt.sign(
{
id: user._id.toString(),
name: user.name,
email: user.email
},
secret,
{ expiresIn: "7d" }
);
}

router.post("/register", async (req, res) => {
try {
const name = typeof req.body.name === "string" ? req.body.name.trim() : "";
const email =
typeof req.body.email === "string" ? req.body.email.trim().toLowerCase() : "";
const password = typeof req.body.password === "string" ? req.body.password : "";

if (!name || !email || !password) {
  return res.status(400).json({
    message: "الاسم والبريد الإلكتروني وكلمة المرور مطلوبة."
  });
}

if (name.length > 80 || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
  return res.status(400).json({ message: "تحققي من الاسم والبريد الإلكتروني." });
}

if (password.length < 8 || Buffer.byteLength(password, "utf8") > 72) {
  return res.status(400).json({
    message: "كلمة المرور من ٨ أحرف على الأقل وبحد أقصى ٧٢ بايت."
  });
}

const existingUser = await User.findOne({ email });
if (existingUser) {
  return res.status(409).json({
    message: "هذا البريد الإلكتروني مسجل مسبقًا."
  });
}

const hashedPassword = await bcrypt.hash(password, 10);

const createdUser = await User.create({
  name,
  email,
  password: hashedPassword
});

const token = createToken(createdUser);

return res.status(201).json({
  token,
  user: {
    id: createdUser._id.toString(),
    name: createdUser.name,
    email: createdUser.email
  }
});
} catch (err) {
if (err.code === 11000) return res.status(409).json({ message: "هذا البريد الإلكتروني مسجل مسبقًا." });
return res.status(500).json({
message: "حدث خطأ أثناء إنشاء الحساب.",
error: err.message
});
}
});

router.post("/login", async (req, res) => {
try {
const email =
typeof req.body.email === "string" ? req.body.email.trim().toLowerCase() : "";
const password = typeof req.body.password === "string" ? req.body.password : "";

if (!email || !password) {
  return res.status(400).json({
    message: "أدخلي البريد الإلكتروني وكلمة المرور."
  });
}

const user = await User.findOne({ email });
if (!user) {
  return res.status(401).json({
    message: "البريد الإلكتروني أو كلمة المرور غير صحيحة."
  });
}

const isMatch = await bcrypt.compare(password, user.password);
if (!isMatch) {
  return res.status(401).json({
    message: "البريد الإلكتروني أو كلمة المرور غير صحيحة."
  });
}

const token = createToken(user);

return res.status(200).json({
  token,
  user: {
    id: user._id.toString(),
    name: user.name,
    email: user.email
  }
});
} catch (err) {
return res.status(500).json({
message: "حدث خطأ أثناء تسجيل الدخول.",
error: err.message
});
}
});

router.post("/logout", (_req, res) => {
return res.status(200).json({
message: "تم تسجيل الخروج بنجاح."
});
});

router.get("/me", requireAuth, async (req, res) => {
try {
const user = await User.findById(req.user.id).select("_id name email");
if (!user) {
return res.status(404).json({
message: "المستخدم غير موجود."
});
}

return res.status(200).json({
  user: {
    id: user._id.toString(),
    name: user.name,
    email: user.email
  }
});
} catch (err) {
return res.status(500).json({
message: "حدث خطأ أثناء جلب بيانات المستخدم.",
error: err.message
});
}
});

module.exports = router;