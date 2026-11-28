const roundMoney = (value) => Math.round((Number(value) + Number.EPSILON) * 100) / 100;

function calculateBill(items, isGSTBill) {
  if (!Array.isArray(items) || items.length === 0) throw new Error("At least one bill item is required");
  let totalAmount = 0;
  let GSTAmount = 0;
  const normalizedItems = items.map((item) => {
    const qty = Number(item.qty);
    const rate = Number(item.rate);
    const GSTPercentage = isGSTBill ? Number(item.GSTPercentage || 0) : 0;
    if (!Number.isFinite(qty) || qty <= 0 || !Number.isFinite(rate) || rate < 0 || !Number.isFinite(GSTPercentage) || GSTPercentage < 0 || GSTPercentage > 100) {
      throw new Error("Bill item quantity, rate, or tax rate is invalid");
    }
    const amount = roundMoney(qty * rate);
    const itemGST = roundMoney(amount * GSTPercentage / 100);
    totalAmount = roundMoney(totalAmount + amount);
    GSTAmount = roundMoney(GSTAmount + itemGST);
    return { ...item, qty, rate, amount, GSTPercentage, GSTAmount: itemGST, totalAmount: roundMoney(amount + itemGST) };
  });
  return { items: normalizedItems, totalAmount, GSTAmount, finalAmount: roundMoney(totalAmount + GSTAmount), GSTPercentage: totalAmount ? roundMoney(GSTAmount / totalAmount * 100) : 0 };
}

module.exports = { calculateBill, roundMoney };
