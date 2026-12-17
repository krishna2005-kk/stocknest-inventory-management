const { Schema, model } = require("mongoose");

const productSchema = new Schema(
    {
        productName: { type: String, required: true, trim: true },
        stock: { type: Number, default: 0, min: 0 },
        unit: { type: String, default: "Pcs", trim: true },
        hsnCode: { type: String, default: "", trim: true },
        brand: { type: String, default: "Mantra Enterprise", trim: true },
        category: { type: String, default: "", trim: true },
        variant: { type: String, default: "", trim: true },
        watt: { type: String, default: "", trim: true },
        specification: { type: String, default: "", trim: true },
        mrp: { type: Number, min: 0, default: 0 },
        sourceNote: { type: String, default: "", trim: true },
        isDemoRecord: { type: Boolean, default: false },
        userId: { type: Schema.Types.ObjectId, ref: "users" },
    },
    { versionKey: false, timestamps: true }
);

module.exports = model("product", productSchema, "product");
