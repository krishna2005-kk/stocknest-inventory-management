const response = require("../../helpers/response.helper");
const DB = require("../../models");
const { USER_TYPE: { ADMIN }, TRASANCTION_TYPE } = require("../../json/enum.json");
const messages = require("../../json/message.json")
const { aggregateQuantities, canReversePurchase } = require("../../helpers/inventory.helper");
const { calculateBill } = require("../../helpers/billing.helper");

module.exports = {
    /* Get Purchase Bill API */
    getPurchase: async (req, res) => {
        try {
            // Chekck if id is present in params
            const filter = req.user.role === ADMIN
                ? { ...req.query, ...(req.params.id ? { _id: req.params.id } : {}) }
                : { ...req.query, ...(req.params.id ? { _id: req.params.id } : {}), userId: req.user.id };

            // Fetch purchaseBill & purchaseItems with populated productId and vendorId
            const purchaseBills = await DB.purchase.find(filter).populate("userId", "-password -otp -otpExpiry -role -createdAt -updatedAt").populate("vendorId", "-createdAt -updatedAt -userId").sort({ createdAt: -1 }).lean();

            const purchaseBillIds = purchaseBills.map(bill => bill._id);

            const purchaseItems = await DB.purchaseItem.find({
                purchaseBillId: { $in: purchaseBillIds },
                ...(req.user.role === ADMIN ? {} : { userId: req.user.id })
            })
            .populate("productId", "-createdAt -updatedAt -userId")
            .lean()
            .select("-createdAt -updatedAt -userId");
            

            // Group purchase items by purchaseBillId
            const purchaseItemsMap = purchaseItems.reduce((acc, item) => {
                const billId = item.purchaseBillId.toString();
                if (!acc[billId]) acc[billId] = [];
                acc[billId].push(item);
                return acc;
            }, {});

            // Attach purchase items to their respective purchase bills
            const result = purchaseBills.map(bill => ({
                ...bill,
                purchaseItems: purchaseItemsMap[bill._id.toString()] || []
            }));

            return response.OK({ res, count: result.length, message: messages.PURCHASE_FETCHED_SUCCESSFULLY, payload: { purchaseBills: result } });
        } catch (error) {
            console.error("Error getting purchase: ", error);
            return response.INTERNAL_SERVER_ERROR({ res });
        }
    },

    /* Create Purchase Bill API */

    createPurchase: async (req, res) => {
        try {

            let { vendorId, purchaseBillItems } = req.body
            const userId = req.user.id;
            const { items: normalizedItems, ...billTotals } = calculateBill(purchaseBillItems, req.body.isGSTBill);
            if (!(await DB.vendor.findOne({ _id: vendorId, userId }))) return response.NOT_FOUND({ res, message: messages.VENDOR_NOT_FOUND })

            // Check all products existence
            let productUpdates = [];

            for (const item of purchaseBillItems) {
                const product = await DB.product.findOne({ _id: item.productId, userId });
                if (!product) {
                    return response.NOT_FOUND({ res, message: `Product with ID ${item.productId} not found` });
                }
                productUpdates.push({ productId: item.productId, qty: item.qty });
            }

            // Create Purchase Bill
            const purchaseBill = await DB.purchase.create({ userId, vendorId, billNo: req.body.billNo.trim(), billDate: req.body.billDate, isGSTBill: req.body.isGSTBill, remarks: req.body.remarks || "", ...billTotals });

            // Create Purchase Items
            const purchaseItems = normalizedItems.map(item => ({
                userId,
                productId: item.productId,
                purchaseBillId: purchaseBill._id,
                vendorId,
                qty: item.qty,
                unit: item.unit,
                rate: item.rate,
                GSTPercentage: item.GSTPercentage,
                GSTAmount: item.GSTAmount,
                amount: item.amount,
                totalAmount: item.totalAmount,
            }));
            await DB.purchaseItem.insertMany(purchaseItems);

            // Update stock in product model (increase stock)
            for (const update of productUpdates) {
                await DB.product.findOneAndUpdate({ _id: update.productId, userId }, { $inc: { stock: update.qty } }, { new: true });
            }

            // Create transaction reports
            await DB.report.create({
                purchaseBillId: purchaseBill._id,
                billNo: purchaseBill.billNo,
                billDate: purchaseBill.billDate,
                vendorId: vendorId,
                amount: purchaseBill.totalAmount,
                GSTPercentage: purchaseBill.GSTPercentage,
                GSTAmount: purchaseBill.GSTAmount,
                taxableAmount: purchaseBill.finalAmount,
                transaction_type: TRASANCTION_TYPE.PURCHASE,
                userId,
            });


            return response.CREATED({ res, message: messages.PURCHASE_CREATED_SUCCESSFULLY, payload: { purchaseBill } });

        } catch (error) {
            console.error("Error creating purchase: ", error);
            return response.INTERNAL_SERVER_ERROR({ res });
        }
    },

    /* Update Purchase Bill API */
    updatePurchase: async (req, res) => {
        try {
            const { purchaseBillItems } = req.body;
            const userId = req.user.id;
            const purchaseBillId = req.params.id;
            const { items: normalizedItems, ...billTotals } = calculateBill(purchaseBillItems, req.body.isGSTBill);

            // Check if purchase bill exists
            const existingPurchaseBill = await DB.purchase.findOne({ _id: purchaseBillId, userId })
            if (!existingPurchaseBill) return response.NOT_FOUND({ res, message: messages.PURCHASE_NOT_FOUND });

            const vendorId = req.body.vendorId || existingPurchaseBill.vendorId;
            if (!(await DB.vendor.findOne({ _id: vendorId, userId }))) {
                return response.NOT_FOUND({ res, message: messages.VENDOR_NOT_FOUND });
            }

            // Retrieve existing purchase items to adjust stock
            const existingItems = await DB.purchaseItem.find({ purchaseBillId, userId });

            // Do not remove quantity that has already been consumed by sales.
            const existingQtyByProduct = aggregateQuantities(existingItems);
            for (const [productId, qty] of existingQtyByProduct) {
                const product = await DB.product.findOne({ _id: productId, userId });
                if (!product || !canReversePurchase(product.stock, qty)) {
                    return response.BAD_REQUEST({ res, message: "This purchase cannot be updated because some of its stock has already been used." });
                }
            }

            // Check all products before changing stock or removing the current bill items
            let productUpdates = [];
            for (const item of purchaseBillItems) {
                const product = await DB.product.findOne({ _id: item.productId, userId });
                if (!product) {
                    return response.NOT_FOUND({ res, message: `Product with ID ${item.productId} not found` });
                }
                productUpdates.push({ productId: item.productId, qty: item.qty });
            }

            // Restore old stock
            for (const item of existingItems) {
                await DB.product.findOneAndUpdate({ _id: item.productId, userId }, { $inc: { stock: -item.qty } });
            }

            // Delete existing purchase items
            await DB.purchaseItem.deleteMany({ purchaseBillId, userId });

            // Update Purchase Bill
            await DB.purchase.findOneAndUpdate({ _id: purchaseBillId, userId }, { billNo: req.body.billNo.trim(), billDate: req.body.billDate, isGSTBill: req.body.isGSTBill, remarks: req.body.remarks || "", vendorId, ...billTotals }, { new: true });

            // Create new purchase items
            const newPurchaseItems = normalizedItems.map(item => ({
                userId,
                productId: item.productId,
                purchaseBillId,
                vendorId,
                qty: item.qty,
                unit: item.unit,
                rate: item.rate,
                GSTPercentage: item.GSTPercentage,
                GSTAmount: item.GSTAmount,
                amount: item.amount,
                totalAmount: item.totalAmount,
            }));
            await DB.purchaseItem.insertMany(newPurchaseItems);

            // Update stock in product model (increase stock)
            for (const update of productUpdates) {
                await DB.product.findOneAndUpdate({ _id: update.productId, userId }, { $inc: { stock: update.qty } }, { new: true });
            }

            // Update report
            if (await DB.report.findOne({ purchaseBillId, userId })) {
                await DB.report.findOneAndUpdate({ purchaseBillId, userId }, {
                    billNo: req.body.billNo,
                    billDate: req.body.billDate,
                    vendorId,
                    amount: billTotals.totalAmount,
                    GSTPercentage: billTotals.GSTPercentage,
                    GSTAmount: billTotals.GSTAmount,
                    taxableAmount: billTotals.finalAmount,
                }, { new: true })
            }
            return response.OK({ res, message: messages.PURCHASE_UPDATED_SUCCESSFULLY });
        } catch (error) {
            console.error("Error updating purchase: ", error);
            return response.INTERNAL_SERVER_ERROR({ res });
        }
    },

    /* Delete Purchase Bill API */
    deletePurchase: async (req, res) => {
        try {
            const userId = req.user.id;
            const purchaseBill = await DB.purchase.findOne({ _id: req.params.id, userId });
            if (!purchaseBill) return response.NOT_FOUND({ res, message: messages.PURCHASE_NOT_FOUND });

            const purchaseItems = await DB.purchaseItem.find({ purchaseBillId: req.params.id, userId });
            const qtyByProduct = aggregateQuantities(purchaseItems);
            for (const [productId, qty] of qtyByProduct) {
                const product = await DB.product.findOne({ _id: productId, userId });
                if (!product || !canReversePurchase(product.stock, qty)) {
                    return response.BAD_REQUEST({ res, message: "This purchase cannot be deleted because some of its stock has already been used." });
                }
            }

            for (const [productId, qty] of qtyByProduct) {
                await DB.product.findOneAndUpdate({ _id: productId, userId }, { $inc: { stock: -qty } });
            }

            await DB.purchase.deleteOne({ _id: req.params.id, userId });
            await DB.purchaseItem.deleteMany({ purchaseBillId: req.params.id, userId });
            await DB.report.deleteMany({ purchaseBillId: req.params.id, userId });

            return response.OK({ res, message: messages.PURCHASE_DELETED_SUCCESSFULLY });
        } catch (error) {
            console.error("Error deleting purchase: ", error);
            return response.INTERNAL_SERVER_ERROR({ res });
        }
    },
};
