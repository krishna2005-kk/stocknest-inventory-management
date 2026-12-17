require('dotenv').config();
require('./config/db.conn');
const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const app = express();
const port = process.env.PORT || 5000;

app.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok' });
});

const origins = new Set([
  ...(process.env.ALLOWED_ORIGINS || '').split(',').map((value) => value.trim()).filter(Boolean),
  ...(process.env.FRONTEND_URL ? [process.env.FRONTEND_URL.trim()] : []),
  ...(process.env.NODE_ENV === 'production' ? [] : ['http://localhost:3000', 'http://localhost:4000', 'http://localhost:5000', 'http://localhost:5173']),
]);
const corsOptions = { origin(origin, callback) { if (!origin || origins.has(origin)) return callback(null, true); return callback(new Error('Origin is not allowed by CORS')); }, credentials: true, methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'] };
app.use(cors(corsOptions));
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  next();
});
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: false, limit: '1mb' }));

// Small per-process throttle for credential and OTP endpoints; configure a shared limiter for multi-instance deployments.
const authAttempts = new Map();
app.use('/api/user', (req, res, next) => {
  if (!['POST', 'PUT'].includes(req.method) || !/login|signin|send-otp|verify-otp|forgot/i.test(req.path)) return next();
  const now = Date.now();
  const key = `${req.ip}:${req.path}`;
  const entry = authAttempts.get(key);
  if (!entry || now - entry.startedAt > 15 * 60 * 1000) authAttempts.set(key, { startedAt: now, count: 1 });
  else if (++entry.count > 20) { res.setHeader('Retry-After', '900'); return res.status(429).json({ status: false, message: 'Too many attempts. Try again in 15 minutes.' }); }
  if (authAttempts.size > 10000) for (const [attemptKey, attempt] of authAttempts) if (now - attempt.startedAt > 15 * 60 * 1000) authAttempts.delete(attemptKey);
  next();
});

app.use('/api', require('./routers/index'));
app.use('/uploads', express.static(path.join(__dirname, 'uploads'), { dotfiles: 'deny', index: false, maxAge: '1d' }));
app.use('/images', express.static(path.join(__dirname, 'images'), { dotfiles: 'deny', index: false, maxAge: '1d' }));
app.use(require('./middleware/errorhandler.middleware'));

fs.mkdirSync(path.join(__dirname, 'controllers/invoice/generated-pdfs'), { recursive: true });
app.listen(port, () => console.log(`SERVER RUNNING ON PORT: ${port}`));
