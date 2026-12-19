import express, { Request, Response, Router } from "express";
import { otpStore, tokenStore } from "./store";

const router: Router = express.Router();

const OTP_TTL_MS = Number(process.env.OTP_TTL_MS || 300000);

/**
 * POST /api/auth/login
 * Body: { email, password }
 * Generates a 6-digit mock OTP and prints it to the server console.
 */
router.post("/login", (req: Request, res: Response) => {
  const { email, password } = req.body || {};

  if (!email || typeof email !== "string" || !email.includes("@")) {
    return res.status(400).json({ error: "A valid email is required" });
  }
  if (!password || typeof password !== "string") {
    return res.status(400).json({ error: "Password is required" });
  }

  const code = String(Math.floor(100000 + Math.random() * 900000));
  otpStore.set(email, { code, expires: Date.now() + OTP_TTL_MS });

  console.log("\n========================================");
  console.log("  MOCK OTP GENERATED");
  console.log("  Email :", email);
  console.log("  OTP   :", code);
  console.log("  TTL   :", OTP_TTL_MS / 1000, "seconds");
  console.log("========================================\n");

  return res.json({
    message: "OTP generated. Check the server console.",
    email,
    ttlSeconds: OTP_TTL_MS / 1000,
  });
});

/**
 * POST /api/auth/verify
 * Body: { email, code }
 * Verifies the OTP and returns a mock token.
 */
router.post("/verify", (req: Request, res: Response) => {
  const { email, code } = req.body || {};

  if (!email || !code) {
    return res.status(400).json({ error: "Email and OTP code are required" });
  }

  const record = otpStore.get(email);

  if (!record) {
    return res.status(400).json({ error: "No OTP found for this email" });
  }
  if (Date.now() > record.expires) {
    otpStore.delete(email);
    return res.status(400).json({ error: "OTP has expired" });
  }
  if (record.code !== String(code)) {
    return res.status(400).json({ error: "Invalid OTP code" });
  }

  otpStore.delete(email);

  const token = `tca-${Buffer.from(email).toString("base64")}-${Date.now()}`;
  tokenStore.set(token, { email, issuedAt: Date.now() });

  return res.json({
    token,
    email,
    message: "Authentication successful",
  });
});

/**
 * GET /api/auth/me
 * Header: Authorization: Bearer <token>
 */
router.get("/me", (req: Request, res: Response) => {
  const header = req.headers.authorization || "";
  const token = header.replace("Bearer ", "").trim();
  const session = tokenStore.get(token);

  if (!session) {
    return res.status(401).json({ error: "Invalid or missing token" });
  }

  return res.json({ email: session.email, issuedAt: session.issuedAt });
});

export default router;
