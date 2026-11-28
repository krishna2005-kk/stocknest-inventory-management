const test = require("node:test");
const assert = require("node:assert/strict");
const { aggregateQuantities, canFulfillSale, canReversePurchase } = require("./inventory.helper");

test("aggregateQuantities combines duplicate product lines", () => {
    const quantities = aggregateQuantities([
        { productId: "product-a", qty: 2 },
        { productId: "product-b", qty: 4 },
        { productId: "product-a", qty: 3 },
    ]);

    assert.deepEqual([...quantities.entries()], [["product-a", 5], ["product-b", 4]]);
});

test("canFulfillSale includes stock restored from the existing sale", () => {
    assert.equal(canFulfillSale(2, 5, 3), true);
    assert.equal(canFulfillSale(2, 6, 3), false);
});

test("canReversePurchase refuses to remove stock already used by sales", () => {
    assert.equal(canReversePurchase(8, 8), true);
    assert.equal(canReversePurchase(7, 8), false);
});
