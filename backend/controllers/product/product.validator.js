const { validate } = require("express-validation");
const Joi = require("joi");

const productFields = {
    productName: Joi.string().trim().min(1).max(160).required(),
    stock: Joi.number().min(0),
    unit: Joi.string().trim().max(30).allow(""),
    hsnCode: Joi.string().trim().max(20).allow(""),
    brand: Joi.string().trim().max(100).allow(""),
    category: Joi.string().trim().max(100).allow(""),
    variant: Joi.string().trim().max(120).allow(""),
    watt: Joi.string().trim().max(30).allow(""),
    specification: Joi.string().trim().max(300).allow(""),
    mrp: Joi.number().min(0),
    sourceNote: Joi.string().trim().max(200).allow(""),
};

const idParams = Joi.object({
    id: Joi.string().pattern(/^[0-9a-fA-F]{24}$/).message("Invalid ObjectId").required(),
});

module.exports = {
    createProduct: validate({ body: Joi.object(productFields) }),
    updateProduct: validate({ body: Joi.object(productFields), params: idParams }),
    deleteProduct: validate({ params: idParams }),
};

[executed on device: krishna-kalsariya (63176347-14fb-47a3-8de6-c6d5fbb09dec)]