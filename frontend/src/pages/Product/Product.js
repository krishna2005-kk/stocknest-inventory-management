import React, { useEffect, useState } from "react";
import { Url, config } from "../../Url";
import { useNavigate, useParams } from "react-router-dom";
import axios from "axios";
import { toast } from "react-toastify";

const emptyValues = {
    productName: "",
    stock: "0",
    unit: "Pcs",
    hsnCode: "",
    brand: "",
    category: "",
    variant: "",
    watt: "",
    specification: "",
    mrp: "0",
    sourceNote: "",
};

const Product = () => {
    const params = useParams();
    const navigate = useNavigate();
    const [values, setValues] = useState(emptyValues);
    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);
    const URL = Url + "/product";
    const isEditing = Boolean(params.id);

    const handleInput = (event) => {
        const { name, value } = event.target;
        setValues((prev) => ({ ...prev, [name]: value }));
    };

    const fetchData = async () => {
        if (!params.id) return;
        setLoading(true);
        try {
            const response = await axios.get(`${URL}/${params.id}`, config);
            const product = response.data?.payload?.productData?.[0];
            if (!product) {
                toast.error("Product not found");
                navigate("/product");
                return;
            }
            setValues({
                ...emptyValues,
                ...product,
                stock: String(product.stock ?? 0),
                mrp: String(product.mrp ?? 0),
            });
        } catch (error) {
            toast.error(error.response?.data?.message || "Unable to load product");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [params.id]);

    const handleSubmit = async (event) => {
        event.preventDefault();
        if (saving) return;
        const payload = {
            ...values,
            stock: Number(values.stock || 0),
            mrp: Number(values.mrp || 0),
        };
        setSaving(true);
        try {
            if (isEditing) {
                await axios.put(`${URL}/${params.id}`, payload, config);
                toast.success("Product updated successfully");
            } else {
                await axios.post(URL + "/", payload, config);
                toast.success("Product created successfully");
            }
            navigate("/product");
        } catch (error) {
            toast.error(error.response?.data?.message || "Unable to save product");
        } finally {
            setSaving(false);
        }
    };

    const handleCancel = () => navigate("/product");

    return (
        <main className="col-md-9 ms-sm-auto col-lg-10 px-md-4">
            <div className="d-flex justify-content-between flex-wrap flex-md-nowrap align-items-center pt-2 pb-2 border-bottom">
                <h3 className="m-0">{isEditing ? "UPDATE" : "ADD"} PRODUCT</h3>
            </div>

            {loading ? (
                <p className="mt-4">Loading product...</p>
            ) : (
                <form onSubmit={handleSubmit}>
                    <div className="row mt-3">
                        <div className="col-md-6 mb-3">
                            <label htmlFor="productName" className="required-star">Product Name <span className="text-danger">*</span></label>
                            <input className="form-control" id="productName" name="productName" value={values.productName} onChange={handleInput} placeholder="Enter product name" required maxLength={160} />
                        </div>
                        <div className="col-md-6 mb-3">
                            <label htmlFor="brand">Brand</label>
                            <input className="form-control" id="brand" name="brand" value={values.brand} onChange={handleInput} placeholder="e.g. Mantra Enterprise" maxLength={100} />
                        </div>
                        <div className="col-md-6 mb-3">
                            <label htmlFor="category">Category</label>
                            <input className="form-control" id="category" name="category" value={values.category} onChange={handleInput} placeholder="e.g. LED COB Light" maxLength={100} />
                        </div>
                        <div className="col-md-6 mb-3">
                            <label htmlFor="variant">Variant</label>
                            <input className="form-control" id="variant" name="variant" value={values.variant} onChange={handleInput} placeholder="e.g. Single Colour / 3-in-1 Switch" maxLength={120} />
                        </div>
                        <div className="col-md-6 mb-3">
                            <label htmlFor="watt">Watt / Power</label>
                            <input className="form-control" id="watt" name="watt" value={values.watt} onChange={handleInput} placeholder="e.g. 12W or 120W" maxLength={30} />
                        </div>
                        <div className="col-md-6 mb-3">
                            <label htmlFor="specification">Specifications</label>
                            <input className="form-control" id="specification" name="specification" value={values.specification} onChange={handleInput} placeholder="Dimensions, voltage, IP rating..." maxLength={300} />
                        </div>
                        <div className="col-md-6 mb-3">
                            <label htmlFor="mrp">MRP (₹)</label>
                            <input className="form-control" id="mrp" name="mrp" type="number" min="0" step="0.01" value={values.mrp} onChange={handleInput} placeholder="Enter MRP" />
                        </div>
                        <div className="col-md-6 mb-3">
                            <label htmlFor="stock">Opening Stock</label>
                            <input className="form-control" id="stock" name="stock" type="number" min="0" step="1" value={values.stock} onChange={handleInput} placeholder="Enter stock quantity" />
                        </div>
                        <div className="col-md-6 mb-3">
                            <label htmlFor="unit">Unit</label>
                            <select className="form-control" id="unit" name="unit" value={values.unit} onChange={handleInput}>
                                <option value="Pcs">Pcs</option>
                                <option value="Meter">Meter</option>
                                <option value="Box">Box</option>
                                <option value="Kg">Kg</option>
                                <option value="Ltr">Ltr</option>
                            </select>
                        </div>
                        <div className="col-md-6 mb-3">
                            <label htmlFor="hsnCode">HSN Code</label>
                            <input className="form-control" id="hsnCode" name="hsnCode" value={values.hsnCode} onChange={handleInput} placeholder="Enter HSN code (if verified)" maxLength={20} />
                        </div>
                        <div className="col-md-12 mb-3">
                            <label htmlFor="sourceNote">Source / Notes</label>
                            <input className="form-control" id="sourceNote" name="sourceNote" value={values.sourceNote} onChange={handleInput} placeholder="e.g. Mantra Enterprise January 2026 brochure, page 7" maxLength={200} />
                        </div>
                    </div>
                    <div className="mt-2 button-group">
                        <button className="btn btn-primary me-3 fw-bold" type="submit" style={{ width: "130px" }} disabled={saving}>
                            {saving ? "Saving..." : isEditing ? "Update" : "Save"}
                        </button>
                        <button className="btn btn-danger fw-bold" type="button" onClick={handleCancel} style={{ width: "130px" }}>
                            Cancel
                        </button>
                    </div>
                </form>
            )}
        </main>
    );
};

export default Product;
