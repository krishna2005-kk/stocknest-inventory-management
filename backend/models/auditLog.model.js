const { Schema, model } = require("mongoose");

const auditLogSchema = new Schema(
    {
        actorId: { type: Schema.Types.ObjectId, ref: "users" },
        actorUsername: { type: String, required: true },
        actorRole: { type: String, required: true },
        method: { type: String, required: true },
        path: { type: String, required: true },
        statusCode: { type: Number, required: true },
        ip: { type: String },
    },
    { versionKey: false, timestamps: { createdAt: true, updatedAt: false } }
);

auditLogSchema.index({ createdAt: -1 });

module.exports = model("auditLog", auditLogSchema, "auditLogs");
