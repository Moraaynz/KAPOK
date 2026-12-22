const jwt = require("jsonwebtoken");
const jwtSecret = require("../config/authSecret");

function authenticateToken(req, res, next) {
  const authorization = req.get("authorization");

  if (!authorization || !authorization.startsWith("Bearer ")) {
    return res.status(401).json({ error: "Token autentikasi diperlukan" });
  }

  const token = authorization.slice(7).trim();

  if (!token) {
    return res.status(401).json({ error: "Token autentikasi diperlukan" });
  }

  let payload;

  try {
    payload = jwt.verify(token, jwtSecret);
  } catch {
    return res.status(401).json({ error: "Token tidak valid atau sudah kedaluwarsa" });
  }

  if (!payload || typeof payload !== "object" || typeof payload.sub !== "string") {
    return res.status(401).json({ error: "Token tidak valid" });
  }

  const userId = Number(payload.sub);

  if (!Number.isSafeInteger(userId) || userId < 1) {
    return res.status(401).json({ error: "Token tidak valid" });
  }

  req.userId = userId;
  return next();
}

module.exports = authenticateToken;
