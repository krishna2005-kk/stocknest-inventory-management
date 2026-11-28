function aggregateQuantities(items = []) {
    return items.reduce((quantities, item) => {
        const productId = String(item.productId);
        quantities.set(productId, (quantities.get(productId) || 0) + Number(item.qty));
        return quantities;
    }, new Map());
}

function canFulfillSale(currentStock, requestedQty, returnedQty = 0) {
    return Number(currentStock) + Number(returnedQty) >= Number(requestedQty);
}

function canReversePurchase(currentStock, purchasedQty) {
    return Number(currentStock) >= Number(purchasedQty);
}

module.exports = { aggregateQuantities, canFulfillSale, canReversePurchase };
