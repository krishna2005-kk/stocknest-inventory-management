const test = require("node:test");
const assert = require("node:assert/strict");
const { calculateBill } = require("./billing.helper");

test("calculates server totals and weighted effective GST", () => {
  const result = calculateBill([{ qty: 2, rate: 10, GSTPercentage: 5 }, { qty: 1, rate: 20, GSTPercentage: 18 }], true);
  assert.equal(result.totalAmount, 40);
  assert.equal(result.GSTAmount, 4.6);
  assert.equal(result.finalAmount, 44.6);
  assert.equal(result.GSTPercentage, 11.5);
  assert.equal(result.items[0].totalAmount, 21);
});

test("does not apply item tax to a non-GST bill", () => {
  const result = calculateBill([{ qty: 1, rate: 100, GSTPercentage: 18 }], false);
  assert.equal(result.GSTAmount, 0);
  assert.equal(result.finalAmount, 100);
  assert.equal(result.items[0].GSTPercentage, 0);
});

test("rejects zero quantity and invalid tax rates", () => {
  assert.throws(() => calculateBill([{ qty: 0, rate: 1 }], true));
  assert.throws(() => calculateBill([{ qty: 1, rate: 1, GSTPercentage: 101 }], true));
});
