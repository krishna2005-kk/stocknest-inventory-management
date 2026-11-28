const { Schema, model } = require("mongoose");
const { USER_TYPE: { USER }, } = require("../json/enum.json");

let user_schema = new Schema(
    {
        email: {
            type: String,
            required: true,
        },
        username: {
            type: String,
            required: true,
        },
        password: {
            type: String,
            required: true,
        },
        otp: { type: String },
        otpExpiry: { type: Date },
        firstName: { type: String, },
        lastName: { type: String, },
        city: { type: String, },
        state: { type: String, },
        shopName: { type: String, },
        profileImage: { type: String, },
        expiryDate: { type: Date, },
        plan: { type: String, },
        role: {
            type: String,
            default: USER,
        },
        isActive: { type: Boolean, default: true },
        processedPaymentIds: { type: [String], default: [] },
    },
    {
        versionKey: false,
        timestamps: true,
    }
);

module.exports = model("users", user_schema, "users");
