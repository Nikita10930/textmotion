/* =========================================================================
   TextMotion — Backend (Node.js + Express)
   - Auth: register/login with bcryptjs (password hashing) + JWT (sessions)
   - Database: users.json and animations.json (simple JSON-file storage)
   - Video storage: saved directly as a base64 string INSIDE animations.json
     (no separate uploads folder / disk file-writes needed — this avoids
     issues with synced folders like OneDrive-backed Desktop directories).
   ========================================================================= */

const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const fs = require("fs");
const path = require("path");

const { JWT_SECRET, PORT } = require("./config");
const authMiddleware = require("./middleware/auth");

const app = express();
const USERS_FILE = path.join(__dirname, "data", "users.json");
const ANIM_FILE = path.join(__dirname, "data", "animations.json");

function ensureDir(dir) {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
}
ensureDir(path.join(__dirname, "data"));

// Videos are short, low-res base64 clips — 25mb gives plenty of headroom.
app.use(express.json({ limit: "25mb" }));
app.use(express.static(path.join(__dirname, "public")));

app.get("/", (req, res) => {
  res.redirect("/register.html");
});

// ---------- JSON-file "database" helpers ----------
function readJSON(file) {
  ensureDir(path.dirname(file));
  if (!fs.existsSync(file)) fs.writeFileSync(file, "[]");
  try {
    return JSON.parse(fs.readFileSync(file, "utf-8"));
  } catch {
    return [];
  }
}
function writeJSON(file, data) {
  ensureDir(path.dirname(file));
  fs.writeFileSync(file, JSON.stringify(data, null, 2));
}

// =========================================================
// AUTH ROUTES
// =========================================================

app.post("/api/auth/register", (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password) {
    return res.status(400).json({ error: "Name, email and password are all required." });
  }
  if (password.length < 4) {
    return res.status(400).json({ error: "Password must be at least 4 characters." });
  }

  const users = readJSON(USERS_FILE);
  const exists = users.some(u => u.email.toLowerCase() === email.toLowerCase());
  if (exists) {
    return res.status(409).json({ error: "An account with this email already exists." });
  }

  const passwordHash = bcrypt.hashSync(password, 10);
  const newUser = {
    id: Date.now(),
    name: name.trim(),
    email: email.trim().toLowerCase(),
    passwordHash,
    createdAt: new Date().toISOString()
  };
  users.push(newUser);
  writeJSON(USERS_FILE, users);

  res.status(201).json({ success: true, message: "Account created. Please log in." });
});

app.post("/api/auth/login", (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: "Email and password are required." });
  }

  const users = readJSON(USERS_FILE);
  const user = users.find(u => u.email.toLowerCase() === email.trim().toLowerCase());
  if (!user || !bcrypt.compareSync(password, user.passwordHash)) {
    return res.status(401).json({ error: "Invalid email or password." });
  }

  const token = jwt.sign(
    { id: user.id, name: user.name, email: user.email },
    JWT_SECRET,
    { expiresIn: "7d" }
  );

  res.json({ success: true, token, name: user.name });
});

// =========================================================
// ANIMATION ROUTES (protected — require login)
// =========================================================

app.get("/api/animations", authMiddleware, (req, res) => {
  const all = readJSON(ANIM_FILE);
  const mine = all
    .filter(a => a.userId === req.user.id)
    .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
  res.json(mine);
});

app.post("/api/animations", authMiddleware, (req, res) => {
  try {
    const { text, background, action, videoDataUrl } = req.body;
    if (!videoDataUrl) {
      return res.status(400).json({ error: "No video data received." });
    }

    const all = readJSON(ANIM_FILE);
    const entry = {
      id: Date.now(),
      userId: req.user.id,
      text: text || "",
      background: background || "default",
      action: action || "idle",
      videoDataUrl,
      createdAt: new Date().toISOString()
    };
    all.push(entry);
    writeJSON(ANIM_FILE, all);

    res.status(201).json(entry);
  } catch (err) {
    console.error("Save animation error:", err);
    res.status(500).json({ error: "Server error while saving the animation." });
  }
});

app.delete("/api/animations/:id", authMiddleware, (req, res) => {
  const id = Number(req.params.id);
  const all = readJSON(ANIM_FILE);
  const entry = all.find(a => a.id === id && a.userId === req.user.id);

  if (!entry) {
    return res.status(404).json({ error: "Animation not found." });
  }

  const remaining = all.filter(a => a.id !== id);
  writeJSON(ANIM_FILE, remaining);

  res.json({ success: true });
});

app.use((err, req, res, next) => {
  console.error("Unhandled server error:", err);
  res.status(500).json({ error: err.message || "Internal server error." });
});

app.listen(PORT, () => {
  console.log(`\n✅ TextMotion running at: http://localhost:${PORT}\n`);
});