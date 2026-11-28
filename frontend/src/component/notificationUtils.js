const LOW_STOCK_THRESHOLD = 5;
const DAY_IN_MS = 24 * 60 * 60 * 1000;

export function buildNotifications(user, products = [], now = new Date()) {
  const notifications = [];

  if (user?.expiryDate) {
    const daysLeft = Math.floor((new Date(user.expiryDate).getTime() - now.getTime()) / DAY_IN_MS);
    if (daysLeft >= 0 && daysLeft <= 2) {
      notifications.push({
        type: "plan-expiry",
        message: `Your plan expires in ${daysLeft} day(s). Please renew to continue using the service.`,
      });
    }
  }

  products
    .filter((product) => Number(product.stock) <= LOW_STOCK_THRESHOLD)
    .forEach((product) => {
      notifications.push({
        type: "low-stock",
        productId: product._id,
        message: `Low stock for ${product.productName}. Current stock: ${product.stock}. Please reorder!`,
      });
    });

  return notifications;
}

export { LOW_STOCK_THRESHOLD };
