const response = require("../helpers/response.helper");
const jwt = require("jsonwebtoken");
const DB = require("../models");


const MUTATING_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

const auth = async (req, res, next) => {
    try {
        const token = req.headers.token;
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const user = await DB.user.findById(decoded.id).select("username role isActive");
        if (!user || user.isActive === false) {
            return res.status(403).json({ success: false, message: "This account is inactive or unavailable" });
        }

        req.user = { ...decoded, name: user.username, role: user.role };
        req.token = token;

        if (MUTATING_METHODS.has(req.method)) {
            res.once("finish", () => {
                DB.auditLog.create({
                    actorId: user._id,
                    actorUsername: user.username,
                    actorRole: user.role,
                    method: req.method,
                    path: req.originalUrl.split("?")[0],
                    statusCode: res.statusCode,
                    ip: req.ip,
                }).catch((error) => console.error("Failed to record audit event:", error));
            });
        }

        return next();
    } catch (error) {
        if (error.name === "TokenExpiredError") {
            return response.TOKEN_EXPIRED({ res, err: error });
        }
        if (error.name === "JsonWebTokenError" || error.name === "TypeError") {
            return response.TOKEN_NEEDED({ res, err: error });
        }
        console.error("Authentication failed:", error);
        return response.INTERNAL_SERVER_ERROR({ res });
    }
};

module.exports = auth;
