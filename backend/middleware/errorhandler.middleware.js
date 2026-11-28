const { ValidationError } = require("express-validation");

// Execute after error come from any routes
const errorHandler = (err, req, res, next) => {
    if (err instanceof ValidationError) {
        /* Check body error */
        if (err.details.body) {
            const errorDetails = err.details.body.map((detail) => ({
                field: detail.context.key,
                message: detail.message.replace(/\\/g, "").replace(/\"/g, ""),
            }));

            // Return response
            return res.status(err.statusCode).json({
                status: "false",
                errors: errorDetails[0],
            });
        }

        /* Check params error */
        if (err.details.params) {
            const errorDetails = err.details.params.map((detail) => ({
                field: detail.context.key,
                message: detail.message,
            }));

            // Return response
            return res.status(err.statusCode).json({
                status: "false",
                errors: errorDetails[0],
            });
        }

        /* Check query error */
        if (err.details.query) {
            const errorDetails = err.details.query.map((detail) => ({
                field: detail.context.key,
                message: detail.message,
            }));

            // Return response
            return res.status(err.statusCode).json({
                status: "false",
                errors: errorDetails[0],
            });
        }
    }

    if (res.headersSent) return next(err);
    if (err && err.message === "Origin is not allowed by CORS") {
        return res.status(403).json({ status: false, message: "Request origin is not allowed" });
    }
    if (err && err.name === "MulterError") {
        return res.status(err.code === "LIMIT_FILE_SIZE" ? 413 : 400).json({ status: false, message: err.code === "LIMIT_FILE_SIZE" ? "Image must be 5 MB or smaller" : "Invalid upload" });
    }
    if (err && err.type === "entity.too.large") return res.status(413).json({ status: false, message: "Request body is too large" });
    console.error("Unhandled request error:", err && err.message);
    return res.status(500).json({ status: false, message: "Internal server error" });
};

module.exports = errorHandler;
