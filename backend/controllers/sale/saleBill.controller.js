const response = require("../../helpers/response.helper");
const DB = require("../../models");
const { USER_TYPE: { ADMIN }, TRASANCTION_TYPE } = require("../../json/enum.json");
const messages = require("../../json/message.json")

module.exports = {
    /* Get Sale Bill API */
    getSale: async (req, res) => {
        try {
            // Check if id is present in params
            const filter = req.user.role === ADMIN
                ? { ...req.query, ...(req.params.id ? { _id: req.params.id } : {}) }
                : { ...req.query, ...(req.params.id ? { _id: req.params.id } : {}), userId: req.user.id };

            // Fetch saleBill & saleItems with populated productId and customerId
            const saleBills = await DB.sale.find(filter)
                .populate("userId", "-password -otp -otpExpiry -role -createdAt -updatedAt")
                .populate("customerId", "-createdAt -updatedAt -userId")
                .sort({ createdAt: -1 })
                .lean();

            const saleBillIds = saleBills.map(bill => bill._id);

            const saleItems = await DB.saleItem.find({
                saleBillId: { $in: saleBillIds },
                ...(req.user.role === ADMIN ? {} : { userId: req.user.id })
            })
                .populate("productId", "-createdAt -updatedAt -userId")
                .lean()
                .select("-createdAt -updatedAt -userId");

            // Group sale items by saleBillId
            const saleItemsMap = saleItems.reduce((acc, item) => {
                const billId = item.saleBillId.toString();
                if (!acc[billId]) acc[billId] = [];
                acc[billId].push(item);
                return acc;
            }, {});

            // Attach sale items to their respective sale bills
            const result = saleBills.map(bill => ({
                ...bill,
                saleItems: saleItemsMap[bill._id.toString()] || []
            }));

            return response.OK({ res, count: result.length, message: messages.SALE_FETCHED_SUCCESSFULLY, payload: { saleBills: result } });
        } catch (error) {
            console.error("Error getting sale: ", error);
            return response.INTERNAL_SERVER_ERROR({ res });
        }
    },

    /* Create Sale Bill API */
    create: async (req, res) => {
        try {
            const { customerId, saleBillItems } = req.body;
            const userId = req.user.id;
            if (!(await DB.customer.findOne({ _id: customerId, userId }))) return response.NOT_FOUND({ res, message: messages.CUSTOMER_NOT_FOUND });

            let insufficientStockProducts = [];
            let productUpdates = [];

            const requestedQtyByProduct = new Map();
            for (const item of saleBillItems) {
                const key = String(item.productId);
                requestedQtyByProduct.set(key, (requestedQtyByProduct.get(key) || 0) + item.qty);
            }

            for (const [productId, qty] of requestedQtyByProduct) {
                const product = await DB.product.findOne({ _id: productId, userId });
                if (!product) {
                    return response.NOT_FOUND({ res, message: `Product with ID ${productId} not found` });
                }
                if (product.stock < qty) {
                    insufficientStockProducts.push({ productId, productName: product.productName, availableStock: product.stock });
                } else {
                    productUpdates.push({ productId, qty });
                }
            }

            if (insufficientStockProducts.length > 0) {
                return response.BAD_REQUEST({ res, message: `Stock is not enough for the following products: ${insufficientStockProducts.map(p => `${p.productName} (Available: ${p.availableStock})`).join(", ")}`, data: insufficientStockProducts });
            }
            // Create Purchase Bill
            const saleBill = await DB.sale.create({ ...req.body, userId });

            // Create Purchase Items
            const saleItems = saleBillItems.map(item => ({
                userId,
                productId: item.productId,
                saleBillId: saleBill._id,
                customerId,
                qty: item.qty,
                unit: item.unit,
                rate: item.rate,
                GSTPercentage: item.GSTPercentage,
                GSTAmount: item.GSTAmount,
                totalAmount: item.totalAmount,
            }));
            await DB.saleItem.insertMany(saleItems);

            // Update stock in product model
            for (const update of productUpdates) {
                await DB.product.findOneAndUpdate({ _id: update.productId, userId }, { $inc: { stock: -update.qty } }, { new: true });
            }

            // Create transaction reports
            await DB.report.create({
                saleBillId: saleBill._id,
                billNo: saleBill.billNo,
                billDate: saleBill.billDate,
                customerId: customerId,
                amount: saleBill.totalAmount,
                GSTPercentage: saleBill.GSTPercentage,
                GSTAmount: saleBill.GSTAmount,
                taxableAmount: saleBill.finalAmount,
                transaction_type: TRASANCTION_TYPE.SALE,
                userId,
            });

            return response.CREATED({ res, message: messages.SALE_CREATED_SUCCESSFULLY, payload: { saleBill } })

        } catch (error) {
            console.error("Error getting sale: ", error);
            return response.INTERNAL_SERVER_ERROR({ res });
        }
    },


    /* Update existed Sale Bill API */
    update: async (req, res) => {
        try {
            const { saleBillItems } = req.body;
            const userId = req.user.id;
            const saleBillId = req.params.id;

            // Check if sale bill exists
            const existingSaleBill = await DB.sale.findOne({ _id: saleBillId, userId });
            if (!existingSaleBill) return response.NOT_FOUND({ res, message: messages.SALE_NOT_FOUND });

            // Retrieve existing sale items to adjust stock
            const existingItems = await DB.saleItem.find({ saleBillId, userId });
            const customerId = req.body.customerId || existingSaleBill.customerId;
            if (!(await DB.customer.findOne({ _id: customerId, userId }))) {
                return response.NOT_FOUND({ res, message: messages.CUSTOMER_NOT_FOUND });
            }

            const previousQtyByProduct = new Map();
            for (const item of existingItems) {
                const key = String(item.productId);
                previousQtyByProduct.set(key, (previousQtyByProduct.get(key) || 0) + item.qty);
            }
            const requestedQtyByProduct = new Map();
            for (const item of saleBillItems) {
                const key = String(item.productId);
                requestedQtyByProduct.set(key, (requestedQtyByProduct.get(key) || 0) + item.qty);
            }

            const productUpdates = [];
            for (const [productId, qty] of requestedQtyByProduct) {
                const product = await DB.product.findOne({ _id: productId, userId });
                if (!product) {
                    return response.NOT_FOUND({ res, message: `Product with ID ${productId} not found` });
                }

                const availableStock = product.stock + (previousQtyByProduct.get(productId) || 0);
                if (qty > availableStock) {
                    return response.BAD_REQUEST({ res, message: `Insufficient stock for Product ID ${productId}. Available quantity: ${availableStock}` });
                }
                productUpdates.push({ productId, qty });
            }

            // All requested entities and stock levels are validated before changing inventory.
            for (const item of existingItems) {
                await DB.product.findOneAndUpdate({ _id: item.productId, userId }, { $inc: { stock: item.qty } });
            }
            await DB.saleItem.deleteMany({ saleBillId, userId });

            // Update Sale Bill
            await DB.sale.findOneAndUpdate({ _id: saleBillId, userId }, { ...req.body, customerId }, { new: true });

            // Create new sale items
            const newSaleItems = saleBillItems.map(item => ({
                userId,
                productId: item.productId,
                saleBillId,
                customerId,
                qty: item.qty,
                unit: item.unit,
                rate: item.rate,
                GSTPercentage: item.GSTPercentage,
                GSTAmount: item.GSTAmount,
                amount: item.amount,
                totalAmount: item.totalAmount,
            }));
            await DB.saleItem.insertMany(newSaleItems);

            // Update stock in product model (decrease stock)
            for (const update of productUpdates) {
                await DB.product.findOneAndUpdate({ _id: update.productId, userId }, { $inc: { stock: -update.qty } });
            }

            // Update report
            if (await DB.report.findOne({ saleBillId, userId })) {
                await DB.report.findOneAndUpdate({ saleBillId, userId }, {
                    billNo: req.body.billNo,
                    billDate: req.body.billDate,
                    customerId,
                    amount: req.body.totalAmount,
                    GSTPercentage: req.body.GSTPercentage,
                    GSTAmount: req.body.GSTAmount,
                    taxableAmount: req.body.finalAmount,
                }, { new: true });
            }

            return response.OK({ res, message: messages.SALE_UPDATED_SUCCESSFULLY });
        } catch (error) {
            console.error("Error updating sale: ", error);
            return response.INTERNAL_SERVER_ERROR({ res });
        }
    },

    /* Delete Sale Bill API */
    delete: async (req, res) => {
        try {
            const userId = req.user.id;
            const saleBill = await DB.sale.findOne({ _id: req.params.id, userId });
            if (!saleBill) return response.NOT_FOUND({ res, message: messages.SALE_NOT_FOUND });

            const saleItems = await DB.saleItem.find({ saleBillId: req.params.id, userId });
            for (const item of saleItems) {
                await DB.product.findOneAndUpdate({ _id: item.productId, userId }, { $inc: { stock: item.qty } });
            }

            await DB.sale.deleteOne({ _id: req.params.id, userId });
            await DB.saleItem.deleteMany({ saleBillId: req.params.id, userId });
            await DB.report.deleteMany({ saleBillId: req.params.id, userId });

            return response.OK({ res, message: messages.SALE_DELETED_SUCCESSFULLY });
        } catch (error) {
            console.error("Error deleting sale: ", error);
            return response.INTERNAL_SERVER_ERROR({ res });
        }
    },
};
