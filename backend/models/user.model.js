const { Schema, model } = require("mongoose");
const { USER_TYPE: { USER }, } = require("../json/enum.json");

const userSchema = new Schema(
    {
        email: { type: String, required: true, trim: true, lowercase: true },
        username: { type: String, required: true, trim: true },
        password: { type: String, required: true },
        otp: { type: String },
        otpExpiry: { type: Date },
        firstName: { type: String },
        lastName: { type: String },
        city: { type: String },
        state: { type: String },
        shopName: { type: String },
        profileImage: { type: String },
        expiryDate: { type: Date },
        plan: { type: String },
        role: { type: String, default: USER },
        isActive: { type: Boolean, default: true },
        isDemoAccount: { type: Boolean, default: false },
        processedPaymentIds: { type: [String], default: [] },
    },
    { versionKey: false, timestamps: true }
);

module.exports = model("users", userSchema, "users");

[executed on device: krishna-kalsariya (63176347-14fb-47a3-8de6-c6d5fbb09dec)]