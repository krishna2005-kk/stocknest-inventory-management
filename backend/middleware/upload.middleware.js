const path = require("path");
const crypto = require("crypto");
const multer = require("multer");

// Set storage engine
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, "./uploads");
    },
    filename: function (req, file, cb) {
        cb(null, `${crypto.randomUUID()}${path.extname(file.originalname).toLowerCase()}`);
    },
});

// Initialize upload
const upload = multer({
    storage: storage,
    limits: { fileSize: 1024 * 1024 * 5 }, //* Limit file size to 5 MB

    fileFilter: (req, file, cb) => {
        const fileType = /jpeg|jpg|png/;
        const ext = path.extname(file.originalname).toLowerCase();
        const expectedMime = { ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png" }[ext];
        const mimetype = expectedMime === file.mimetype;
        const extname = Boolean(expectedMime);

        if (mimetype && extname) {
            return cb(null, true);
        }
        cb(new Error("Error: Images Only!"));
    },
});

module.exports = upload;
