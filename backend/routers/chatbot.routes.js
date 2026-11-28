const express = require("express");
const { getChatbotResponse } = require("../controllers/chatbot.controller");

const router = express.Router();
const auth = require("../middleware/auth.middleware");

router.post("/query", auth, getChatbotResponse);

module.exports = router;
