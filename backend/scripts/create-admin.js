require("dotenv").config();

const bcryptjs = require("bcryptjs");
const moment = require("moment");
const mongoose = require("mongoose");
const DB = require("../models");
const { USER_TYPE: { ADMIN } } = require("../json/enum.json");

async function createInitialAdmin() {
    const { ADMIN_USERNAME, ADMIN_EMAIL, ADMIN_PASSWORD, MONGO_URL } = process.env;
    if (!ADMIN_USERNAME || !ADMIN_EMAIL || !ADMIN_PASSWORD || !MONGO_URL) {
        throw new Error("Set ADMIN_USERNAME, ADMIN_EMAIL, ADMIN_PASSWORD, and MONGO_URL in backend/.env first.");
    }
    if (ADMIN_PASSWORD.length < 6) {
        throw new Error("ADMIN_PASSWORD must be at least 6 characters long.");
    }

    await mongoose.connect(MONGO_URL);
    const adminExists = await DB.user.exists({ role: ADMIN });
    if (adminExists) {
        console.log("An administrator already exists. No account was created.");
        return;
    }

    const accountConflict = await DB.user.findOne({ $or: [{ email: ADMIN_EMAIL }, { username: ADMIN_USERNAME }] });
    if (accountConflict) {
        throw new Error("The chosen email or username already belongs to another account.");
    }

    const password = await bcryptjs.hash(ADMIN_PASSWORD, 10);
    await DB.user.create({
        username: ADMIN_USERNAME,
        email: ADMIN_EMAIL,
        password,
        role: ADMIN,
        isActive: true,
        plan: "free",
        expiryDate: moment().add(7, "days").toDate(),
    });

    console.log("Initial administrator created. Remove the bootstrap password from backend/.env after setup.");
}

createInitialAdmin()
    .catch((error) => {
        console.error("Could not create the initial administrator:", error.message);
        process.exitCode = 1;
    })
    .finally(async () => {
        if (mongoose.connection.readyState !== 0) await mongoose.disconnect();
    });
