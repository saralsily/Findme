const jwt = require("jsonwebtoken");

function requireAuth(req, res, next) {
  const authHeader = req.headers.authorization || "";
  const tokenFromHeader = authHeader.startsWith("Bearer ")
    ? authHeader.slice(7).trim()
    : null;
  const tokenFromCookie =
    req.cookies && req.cookies.token ? req.cookies.token : null;
  const token = tokenFromHeader || tokenFromCookie;

  if (!token) {
    return res.status(401).json({
      message: "يجب تسجيل الدخول أولًا للوصول إلى هذا المورد."
    });
  }

  try {
    const secret = process.env.JWT_SECRET || "dev-secret-change-me";
    const decoded = jwt.verify(token, secret);
    req.user = {
      id: decoded.id || decoded.userId,
      name: decoded.name,
      email: decoded.email
    };
    return next();
  } catch (_err) {
    return res.status(401).json({
      message: "الجلسة أو رمز التحقق غير صالح أو منتهي."
    });
  }
}

module.exports = { requireAuth };