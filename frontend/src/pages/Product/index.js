import axios from "axios";
import React, { useEffect, useMemo, useState } from "react";
import { Url, config } from "../../Url";
import { ToastContainer, toast } from "react-toastify";
import { NavLink } from "react-router-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faFileCirclePlus, faFilePen, faTrashCan, faSearch } from "@fortawesome/free-solid-svg-icons";
import "./ProductList.css";

const formatINR = (amount) => new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
}).format(Number(amount || 0));

const ProductList = (props) => {
    const [data, setData] = useState([]);
    const [searchQuery, setSearchQuery] = useState("");
    const [recordsPerPage, setRecordsPerPage] = useState(10);
    const [currentPage, setCurrentPage] = useState(1);
    const [deletingId, setDeletingId] = useState("");
    const URL = Url + "/product";

    const fetchData = async () => {
        try {
            const response = await axios.get(URL, config);
            setData(response.data?.payload?.productData || []);
        } catch (error) {
            toast.error(error.response?.data?.message || "Unable to load products");
        }
    };

    useEffect(() => {
        fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const filteredData = useMemo(() => {
        const query = searchQuery.trim().toLowerCase();
        if (!query) return data;
        return data.filter((item) => [
            item.productName, item.hsnCode, item.brand, item.category,
            item.variant, item.watt, item.specification,
        ].some((value) => String(value || "").toLowerCase().includes(query)));
    }, [data, searchQuery]);

    const totalPages = Math.ceil(filteredData.length / recordsPerPage);
    const safePage = Math.min(currentPage, Math.max(totalPages, 1));
    const indexOfFirstRecord = filteredData.length ? (safePage - 1) * recordsPerPage : 0;
    const currentRecords = filteredData.slice(indexOfFirstRecord, indexOfFirstRecord + recordsPerPage);

    const handleDelete = async (productID) => {
        if (!window.confirm("Delete this product? This action cannot be undone.")) return;
        setDeletingId(productID);
        try {
            await axios.delete(`${URL}/${productID}`, config);
            setData((previous) => previous.filter((item) => item._id !== productID));
            toast.success("Product deleted successfully");
        } catch (error) {
            toast.error(error.response?.data?.message || "Unable to delete product");
        } finally {
            setDeletingId("");
        }
    };

    return (
        <main className="col-md-9 ms-sm-auto col-lg-10 px-md-4">
            <ToastContainer />
            <div className="d-flex justify-content-between flex-wrap flex-md-nowrap align-items-center pt-2 pb-2 border-bottom">
                <h3 className="m-0">{props.name}</h3>
                <div className="btn-toolbar mb-2 mb-md-0">
                    <NavLink to="add" className="btn btn-md btn-outline-dark">
                        Add Product <FontAwesomeIcon icon={faFileCirclePlus} className="mx-2" />
                    </NavLink>
                </div>
            </div>

            <div className="row mt-3 align-items-center">
                <div className="col-md-5 mb-3">
                    <div className="search-box">
                        <FontAwesomeIcon icon={faSearch} className="search-icon" />
                        <input
                            type="search"
                            className="form-control"
                            placeholder="Search name, brand, category, watt, HSN..."
                            value={searchQuery}
                            onChange={(event) => { setSearchQuery(event.target.value); setCurrentPage(1); }}
                            aria-label="Search products"
                        />
                    </div>
                </div>
                <div className="col-md-3 mb-3">
                    <div className="entries-selector">
                        <span>Show</span>
                        <select className="form-control" value={recordsPerPage} onChange={(event) => { setRecordsPerPage(Number(event.target.value)); setCurrentPage(1); }}>
                            {[10, 20, 30, 40, 100].map((size) => <option value={size} key={size}>{size}</option>)}
                        </select>
                        <span>entries</span>
                    </div>
                </div>
                <div className="col-md-4 mb-3 text-md-end">
                    <strong>{filteredData.length}</strong> product(s)
                </div>
            </div>

            <div className="mt-2 table-responsive">
                <table className="table custom-table align-middle">
                    <thead>
                        <tr>
                            <th>Product</th>
                            <th>Category / Brand</th>
                            <th>Variant / Power</th>
                            <th>Stock</th>
                            <th>Unit</th>
                            <th>MRP</th>
                            <th>HSN</th>
                            <th>Action</th>
                        </tr>
                    </thead>
                    <tbody>
                        {currentRecords.length ? currentRecords.map((item) => (
                            <tr key={item._id}>
                                <td>
                                    <strong>{item.productName || "-"}</strong>
                                    {item.specification && <div className="small text-muted">{item.specification}</div>}
                                </td>
                                <td>
                                    <div>{item.category || "-"}</div>
                                    <div className="small text-muted">{item.brand || "-"}</div>
                                </td>
                                <td>
                                    <div>{item.variant || "-"}</div>
                                    <div className="small text-muted">{item.watt || "-"}</div>
                                </td>
                                <td>{Number(item.stock || 0).toLocaleString("en-IN")}</td>
                                <td>{item.unit || "Pcs"}</td>
                                <td>{item.mrp ? formatINR(item.mrp) : "-"}</td>
                                <td>{item.hsnCode || "-"}</td>
                                <td className="action-icons text-nowrap">
                                    <NavLink
                                        to={`update/${item._id}`}
                                        state={item}
                                        className="link-primary mx-2"
                                        aria-label={`Edit ${item.productName}`}
                                        title="Edit product"
                                    >
                                        <FontAwesomeIcon icon={faFilePen} />
                                    </NavLink>
                                    <button
                                        type="button"
                                        className="btn btn-link link-danger p-0 mx-2"
                                        onClick={() => handleDelete(item._id)}
                                        disabled={deletingId === item._id}
                                        aria-label={`Delete ${item.productName}`}
                                        title="Delete product"
                                    >
                                        <FontAwesomeIcon icon={faTrashCan} />
                                    </button>
                                </td>
                            </tr>
                        )) : (
                            <tr><td colSpan="8" className="text-center py-4">No products found.</td></tr>
                        )}
                    </tbody>
                </table>
            </div>

            <div className="d-flex justify-content-between align-items-center flex-wrap mt-3">
                <div className="small text-muted">
                    Showing {filteredData.length ? indexOfFirstRecord + 1 : 0} to {Math.min(indexOfFirstRecord + recordsPerPage, filteredData.length)} of {filteredData.length} entries
                </div>
                {totalPages > 1 && (
                    <nav aria-label="Product pages">
                        <ul className="pagination mb-0">
                            <li className={`page-item ${safePage === 1 ? "disabled" : ""}`}>
                                <button className="page-link" onClick={() => setCurrentPage(safePage - 1)} disabled={safePage === 1}>Previous</button>
                            </li>
                            {Array.from({ length: totalPages }, (_, index) => index + 1).map((page) => (
                                <li key={page} className={`page-item ${safePage === page ? "active" : ""}`}>
                                    <button className="page-link" onClick={() => setCurrentPage(page)}>{page}</button>
                                </li>
                            ))}
                            <li className={`page-item ${safePage === totalPages ? "disabled" : ""}`}>
                                <button className="page-link" onClick={() => setCurrentPage(safePage + 1)} disabled={safePage === totalPages}>Next</button>
                            </li>
                        </ul>
                    </nav>
                )}
            </div>
        </main>
    );
};

export default ProductList;

[executed on device: krishna-kalsariya (63176347-14fb-47a3-8de6-c6d5fbb09dec)]