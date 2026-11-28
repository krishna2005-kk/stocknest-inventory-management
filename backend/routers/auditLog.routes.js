const express = require("express");
const router = express.Router();
const auth = require("../middleware/auth.middleware");
const adminOnly = require("../middleware/admin.middleware");
const { getAuditLogs } = require("../controllers/auditLog.controller");

router.get("/", auth, adminOnly, getAuditLogs);

module.exports = router;
