const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const authenticateToken = require("../middleware/authMiddleware");
const jwtSecret = require("../config/authSecret");
const { readStore, writeStore, nextId } = require("../utils/jsonStore");

const router = express.Router();
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

router.post("/", async (req, res) => {
  const { name, email, password } = req.body || {};
  if (typeof name !== "string" || typeof email !== "string" || typeof password !== "string") {
    return res.status(400).json({ error: "Nama, email, dan password wajib diisi" });
  }

  const normalizedName = name.trim();
  const normalizedEmail = email.trim().toLowerCase();

  if (!normalizedName || normalizedName.length > 100) {
    return res.status(400).json({ error: "Nama harus berisi 1 sampai 100 karakter" });
  }
  if (!emailPattern.test(normalizedEmail) || normalizedEmail.length > 255) {
    return res.status(400).json({ error: "Format email tidak valid" });
  }
  if (password.length < 8 || Buffer.byteLength(password, "utf8") > 72) {
    return res.status(400).json({ error: "Password harus berisi 8 sampai 72 byte" });
  }

  const store = readStore();
  if (store.users.some((user) => user.email === normalizedEmail)) {
    return res.status(409).json({ error: "Email sudah terdaftar" });
  }

  const user = {
    id: nextId(store.users),
    name: normalizedName,
    email: normalizedEmail,
    password_hash: await bcrypt.hash(password, 10),
    created_at: new Date().toISOString(),
  };
  store.users.push(user);
  writeStore(store);

  return res.status(201).json({
    message: "Akun berhasil dibuat",
    user: { id: user.id, name: user.name, email: user.email, created_at: user.created_at },
  });
});

router.post("/login", async (req, res) => {
  const { email, password } = req.body || {};
  if (typeof email !== "string" || typeof password !== "string") {
    return res.status(400).json({ error: "Email dan password wajib diisi" });
  }

  const normalizedEmail = email.trim().toLowerCase();
  const store = readStore();
  const user = store.users.find((item) => item.email === normalizedEmail);

  if (!user || !(await bcrypt.compare(password, user.password_hash))) {
    return res.status(401).json({ error: "Email atau password salah" });
  }

  const token = jwt.sign({ sub: String(user.id) }, jwtSecret, { expiresIn: "1h" });
  return res.status(200).json({
    message: "Login berhasil",
    token,
    user: { id: user.id, name: user.name, email: user.email },
  });
});

router.get("/me", authenticateToken, (req, res) => {
  const store = readStore();
  const user = store.users.find((item) => item.id === req.userId);

  if (!user) {
    return res.status(404).json({ error: "Pengguna tidak ditemukan" });
  }

  return res.status(200).json({
    user: { id: user.id, name: user.name, email: user.email, created_at: user.created_at },
  });
});

module.exports = router;
