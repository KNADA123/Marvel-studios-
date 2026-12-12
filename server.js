const express = require("express");
const nodemailer = require("nodemailer");

const app = express();
app.disable("x-powered-by");
app.use(express.json({ limit: "30kb" }));

const PORT = process.env.PORT || 10000;
const ORIGIN = process.env.CORS_ORIGIN || "https://marvel-studios-ent.onrender.com";
const EMAIL_TO = process.env.APPLICATION_TO || "marvel.groupco.ent@gmail.com";

app.use((req, res, next) => {
  const origin = req.headers.origin;
  if (origin === ORIGIN) {
    res.setHeader("Access-Control-Allow-Origin", ORIGIN);
    res.setHeader("Vary", "Origin");
    res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  }
  if (req.method === "OPTIONS") return res.sendStatus(204);
  next();
});

app.get("/health", (_req, res) => res.json({ ok: true }));

app.post("/api/applications", async (req, res) => {
  const d = req.body || {};
  if (d._honey) return res.status(200).json({ ok: true });
  const required = ["name", "email", "role", "letter"];
  if (required.some((key) => typeof d[key] !== "string" || !d[key].trim())) {
    return res.status(400).json({ error: "Please complete all required fields." });
  }
  if (d.name.length > 120 || d.email.length > 254 || d.letter.length > 12000) {
    return res.status(413).json({ error: "The application is too long." });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email)) {
    return res.status(400).json({ error: "Please enter a valid email address." });
  }
  const { SMTP_USER, SMTP_PASS } = process.env;
  if (!SMTP_USER || !SMTP_PASS) {
    return res.status(503).json({ error: "Email delivery is not configured yet." });
  }

  try {
    const transporter = nodemailer.createTransport({
      host: "smtp.gmail.com",
      port: 465,
      secure: true,
      auth: { user: SMTP_USER, pass: SMTP_PASS }
    });
    await transporter.sendMail({
      from: '"MARVEL Studios&Ent Applications" <' + SMTP_USER + '>',
      to: EMAIL_TO,
      replyTo: d.email.trim(),
      subject: "New application – MARVEL Studios&Ent",
      text: [
        "New application – MARVEL Studios&Ent",
        "",
        "Name: " + d.name.trim(),
        "Email: " + d.email.trim(),
        "Phone: " + (d.phone || "-"),
        "Country and city: " + (d.city || "-"),
        "Role: " + d.role.trim(),
        "Portfolio: " + (d.link || "-"),
        "",
        "Cover letter:",
        d.letter.trim()
      ].join("\n")
    });
    return res.status(200).json({ ok: true, message: "Application sent." });
  } catch (error) {
    console.error("Application email failed:", error.message);
    return res.status(502).json({ error: "Email delivery failed. Please try again later." });
  }
});

app.listen(PORT, "0.0.0.0", () => console.log("MARVEL application API listening on " + PORT));
