const nodemailer = require("nodemailer")
require("dotenv").config();

const port = Number(process.env.EMAIL_PORT) || 465;
const emailUser = process.env.EMAIL_USER || process.env.EMAIL;
const emailPassword = process.env.EMAIL_PASSWORD || process.env.EMAIL_PASS;

// Use explicit SMTP settings when provided; otherwise default to implicit TLS on port 465.
const transporter = nodemailer.createTransport({
    secure: process.env.EMAIL_SECURE
        ? process.env.EMAIL_SECURE.toLowerCase() === "true"
        : port === 465,
    host: process.env.EMAIL_HOST,
    port,
    auth: {
        user: emailUser,
        pass: emailPassword,
    },
});

module.exports = transporter;
