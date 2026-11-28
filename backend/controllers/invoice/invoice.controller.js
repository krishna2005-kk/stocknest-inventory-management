const path = require("path");
const fs = require("fs");
const response = require("../../helpers/response.helper");
const DB = require("../../models");
const messages = require("../../json/message.json");
const puppeteer = require("puppeteer");
const { invoiceHTML } = require("../../services/invoice/invoice.template");

module.exports = {
    generateInvoicePDF: async (req, res) => {
        let filePath;
        try {
            const saleBill = await DB.sale.findOne({ _id: req.params.id, userId: req.user.id })
                .populate("userId", "-password -otp -otpExpiry -role -createdAt -updatedAt")
                .populate("customerId", "-createdAt -updatedAt -userId")
                .lean();
            if (!saleBill) return response.NOT_FOUND({ res, message: messages.SALE_NOT_FOUND });

            const saleItems = await DB.saleItem.find({ saleBillId: saleBill._id, userId: req.user.id })
                .populate("productId", "-createdAt -updatedAt -userId")
                .lean()
                .select("-createdAt -updatedAt -userId");
            const bill = { ...saleBill, saleItems };

            const pdfDir = path.join(__dirname, "generated-pdfs");
            fs.mkdirSync(pdfDir, { recursive: true });
            const fileName = `invoice_${Date.now()}_${Math.random().toString(36).slice(2, 8)}.pdf`;
            filePath = path.join(pdfDir, fileName);

            const browser = await puppeteer.launch();
            try {
                const page = await browser.newPage();
                await page.setRequestInterception(true);
                page.on("request", (request) => {
                    if (request.url().startsWith("data:") || request.url() === "about:blank") {
                        request.continue();
                    } else {
                        request.abort();
                    }
                });
                await page.setContent(invoiceHTML({ bill }), { waitUntil: "domcontentloaded" });
                await page.pdf({ path: filePath, format: "A4", printBackground: true });
            } finally {
                await browser.close();
            }

            res.setHeader("Content-Type", "application/pdf");
            res.setHeader("Content-Disposition", `inline; filename="invoice-${String(saleBill.billNo).replace(/[^a-zA-Z0-9_-]/g, "_")}.pdf"`);
            return res.sendFile(filePath, (sendError) => {
                if (fs.existsSync(filePath)) fs.unlink(filePath, () => {});
                if (sendError && !res.headersSent) response.INTERNAL_SERVER_ERROR({ res });
            });
        } catch (error) {
            if (filePath && fs.existsSync(filePath)) fs.unlinkSync(filePath);
            console.error("Error generating invoice PDF:", error);
            return response.INTERNAL_SERVER_ERROR({ res });
        }
    },
};
