const response = require("../helpers/response.helper");
const DB = require("../models");

module.exports = {
    getAuditLogs: async (req, res) => {
        try {
            const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
            const limit = Math.min(100, Math.max(1, Number.parseInt(req.query.limit, 10) || 25));
            const [auditLogs, count] = await Promise.all([
                DB.auditLog.find().sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
                DB.auditLog.countDocuments(),
            ]);

            return response.OK({
                res,
                count,
                payload: { auditLogs, page, limit, totalPages: Math.ceil(count / limit) },
            });
        } catch (error) {
            console.error("Error fetching audit logs:", error);
            return response.INTERNAL_SERVER_ERROR({ res });
        }
    },
};
