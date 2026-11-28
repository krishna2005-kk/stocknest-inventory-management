require("dotenv").config();
const express = require("express");
const router = express.Router();
const Razorpay = require("razorpay");
const crypto = require("crypto");
const moment = require("moment");
const auth = require("../middleware/auth.middleware");
const DB = require("../models");


 //Initialize Razorpay with Test Keys
const razorpay = new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID, // Replace with your Razorpay Test Key ID
    key_secret: process.env.RAZORPAY_SECRET, // Replace with your Razorpay Test Key Secret
});

const PLANS = {
    month: { amount: 49900, durationMonths: 1, name: "1 Month Plan" },
    quarter: { amount: 129900, durationMonths: 3, name: "3 Months Plan" },
    year: { amount: 499900, durationMonths: 12, name: "1 Year Plan" },
};

router.get("/getPaymentDetails/:paymentId", auth, async (req, res) => {
  const { paymentId } = req.params;
  
    try {
      const payment = await razorpay.payments.fetch(paymentId);
      const order = await razorpay.orders.fetch(payment.order_id);
      if (order.notes?.userId !== String(req.user.id)) {
        return res.status(404).json({ error: "Payment not found" });
      }
      res.json({
        paymentId: payment.id,
        amount: payment.amount / 100, // Convert back to rupees
        currency: payment.currency,
        status: payment.status,
        createdAt: payment.created_at,
      });
    } catch (error) {
      console.error("Error fetching payment details:", error);
      res.status(500).json({ error: "Failed to fetch payment details" });
    }
  }),

//Create a Razorpay Order
router.post("/createOrder", auth, async (req, res) => {
    const { planId } = req.body;
    const plan = PLANS[planId];
    if (!plan) return res.status(400).json({ error: "Select a valid subscription plan" });

    const options = {
        amount: plan.amount,
        currency: "INR",
        receipt: `subscription_${Date.now()}`,
        notes: { userId: String(req.user.id), planId },
    };

    try {
        const response = await razorpay.orders.create(options);
        res.json({
            id: response.id,
            currency: response.currency,
            amount: response.amount,
            key_id: process.env.RAZORPAY_KEY_ID,
        });
    } catch (error) {
        console.log(error);
        res.status(500).send("Error creating order");
    }
});

// Verify Payment
router.post("/verifyPayment", auth, async (req, res) => {
    const { orderCreationId, razorpayPaymentId, razorpaySignature } = req.body;

    if (![orderCreationId, razorpayPaymentId, razorpaySignature].every((value) => typeof value === "string" && value.length > 0)) {
        return res.status(400).json({ msg: "failure", error: "Payment verification fields are required" });
    }

    try {
        const digest = crypto
            .createHmac("sha256", process.env.RAZORPAY_SECRET)
            .update(`${orderCreationId}|${razorpayPaymentId}`)
            .digest();
        const suppliedSignature = Buffer.from(razorpaySignature, "hex");
        if (digest.length !== suppliedSignature.length || !crypto.timingSafeEqual(digest, suppliedSignature)) {
            return res.status(400).json({ msg: "failure" });
        }

        const order = await razorpay.orders.fetch(orderCreationId);
        const plan = PLANS[order.notes?.planId];
        if (!plan || order.notes?.userId !== String(req.user.id) || order.amount !== plan.amount || order.currency !== "INR") {
            return res.status(400).json({ msg: "failure", error: "Order does not match this account or plan" });
        }

        const payment = await razorpay.payments.fetch(razorpayPaymentId);
        if (payment.order_id !== order.id || payment.status !== "captured" || payment.amount !== plan.amount || payment.currency !== "INR") {
            return res.status(400).json({ msg: "failure", error: "Payment is not captured for this order" });
        }

        const user = await DB.user.findById(req.user.id);
        if (!user) return res.status(404).json({ msg: "failure", error: "User not found" });
        if (user.processedPaymentIds?.includes(payment.id)) {
            return res.status(409).json({ msg: "failure", error: "Payment was already applied" });
        }

        const now = new Date();
        const baseDate = user.expiryDate && user.expiryDate > now ? user.expiryDate : now;
        const expiryDate = moment(baseDate).add(plan.durationMonths, "months").toDate();
        const update = await DB.user.updateOne(
            { _id: user._id, processedPaymentIds: { $ne: payment.id } },
            { $set: { expiryDate, plan: plan.name }, $addToSet: { processedPaymentIds: payment.id } }
        );
        if (!update.modifiedCount) return res.status(409).json({ msg: "failure", error: "Payment was already applied" });

        return res.json({ msg: "success", plan: plan.name, expiryDate });
    } catch (error) {
        console.error("Payment verification failed:", error);
        return res.status(500).json({ msg: "failure", error: "Payment verification failed" });
    }
});

module.exports = router;
