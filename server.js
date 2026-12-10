require("dotenv").config();

const path = require("path");
const fs = require("fs");
const express = require("express");
const session = require("express-session");
const SQLiteStore = require("connect-sqlite3")(session);
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const bcrypt = require("bcrypt");
const Joi = require("joi");
const sqlite3 = require("sqlite3").verbose();

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === "production";
const sessionSecret = process.env.SESSION_SECRET;

if (!sessionSecret || sessionSecret.length < 32) {
  console.error("SESSION_SECRET must be set to a random value of at least 32 characters. Copy .env.example to .env and update it.");
  process.exit(1);
}

const dataDir = path.join(__dirname, "data");
fs.mkdirSync(dataDir, { recursive: true });
const db = new sqlite3.Database(path.join(dataDir, "users.db"));

db.serialize(() => {
  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE COLLATE NOCASE,
      password_hash TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    )
  `);
});

const run = (sql, params = []) => new Promise((resolve, reject) => {
  db.run(sql, params, function (error) {
    if (error) return reject(error);
    resolve({ lastID: this.lastID, changes: this.changes });
  });
});
const get = (sql, params = []) => new Promise((resolve, reject) => {
  db.get(sql, params, (error, row) => error ? reject(error) : resolve(row));
});

app.disable("x-powered-by");
if (isProduction) app.set("trust proxy", 1);

app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'"],
      imgSrc: ["'self'", "data:"],
      connectSrc: ["'self'"],
      objectSrc: ["'none'"],
      upgradeInsecureRequests: isProduction ? [] : null
    }
  }
}));
app.use(express.json({ limit: "10kb" }));
app.use(express.urlencoded({ extended: false, limit: "10kb" }));

app.use(session({
  name: "secureauth.sid",
  store: new SQLiteStore({
    db: "sessions.sqlite",
    dir: dataDir,
    table: "sessions",
    concurrentDB: true
  }),
  secret: sessionSecret,
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    secure: isProduction,
    sameSite: "strict",
    maxAge: 1000 * 60 * 60
  }
}));

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { error: "Too many attempts. Please wait 15 minutes and try again." }
});

const registerSchema = Joi.object({
  name: Joi.string().trim().min(2).max(60).required(),
  email: Joi.string().trim().email().max(254).required(),
  password: Joi.string().min(10).max(72).required()
});
const loginSchema = Joi.object({
  email: Joi.string().trim().email().max(254).required(),
  password: Joi.string().min(1).max(72).required()
});

function validate(schema) {
  return (req, res, next) => {
    const { error, value } = schema.validate(req.body, {
      abortEarly: false,
      stripUnknown: true
    });
    if (error) {
      return res.status(400).json({
        error: "Please check the information you entered.",
        details: error.details.map(item => item.message)
      });
    }
    req.body = value;
    next();
  };
}

function requireAuth(req, res, next) {
  if (!req.session.user) return res.status(401).json({ error: "Please sign in to continue." });
  next();
}

app.get("/api/health", (_req, res) => res.json({ status: "ok" }));

app.post("/api/register", authLimiter, validate(registerSchema), async (req, res, next) => {
  try {
    const name = req.body.name;
    const email = req.body.email.toLowerCase();
    const existing = await get("SELECT id FROM users WHERE email = ?", [email]);
    if (existing) return res.status(409).json({ error: "An account with this email already exists." });

    const passwordHash = await bcrypt.hash(req.body.password, 12);
    const result = await run(
      "INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)",
      [name, email, passwordHash]
    );

    req.session.regenerate(error => {
      if (error) return next(error);
      req.session.user = { id: result.lastID, name, email };
      req.session.save(saveError => {
        if (saveError) return next(saveError);
        res.status(201).json({ message: "Account created successfully.", user: req.session.user });
      });
    });
  } catch (error) {
    if (error.code === "SQLITE_CONSTRAINT") return res.status(409).json({ error: "An account with this email already exists." });
    next(error);
  }
});

app.post("/api/login", authLimiter, validate(loginSchema), async (req, res, next) => {
  try {
    const email = req.body.email.toLowerCase();
    const user = await get("SELECT id, name, email, password_hash FROM users WHERE email = ?", [email]);
    const valid = user ? await bcrypt.compare(req.body.password, user.password_hash) : false;

    if (!valid) return res.status(401).json({ error: "Email or password is incorrect." });

    req.session.regenerate(error => {
      if (error) return next(error);
      req.session.user = { id: user.id, name: user.name, email: user.email };
      req.session.save(saveError => {
        if (saveError) return next(saveError);
        res.json({ message: "Signed in successfully.", user: req.session.user });
      });
    });
  } catch (error) {
    next(error);
  }
});

app.get("/api/me", requireAuth, (req, res) => res.json({ user: req.session.user }));

app.post("/api/logout", requireAuth, (req, res, next) => {
  req.session.destroy(error => {
    if (error) return next(error);
    res.clearCookie("secureauth.sid", {
      httpOnly: true,
      secure: isProduction,
      sameSite: "strict"
    });
    res.json({ message: "You have been signed out." });
  });
});

app.use(express.static(path.join(__dirname, "public")));

app.use((error, _req, res, _next) => {
  console.error("Application error:", error.message);
  res.status(500).json({ error: "Something went wrong. Please try again." });
});

app.listen(PORT, () => {
  console.log(`SecureAuth is running at http://localhost:${PORT}`);
});
