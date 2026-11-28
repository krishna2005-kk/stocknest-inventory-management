const { USER_TYPE: { ADMIN } } = require("../json/enum.json");

const adminOnly = (req, res, next) => {
    if (req.user?.role !== ADMIN) {
        return res.status(403).json({
            success: false,
            message: "Admin access required",
        });
    }

    return next();
};

module.exports = adminOnly;
