import { buildNotifications } from "./notificationUtils";

describe("buildNotifications", () => {
  const now = new Date("2026-11-28T12:00:00.000Z");

  it("keeps plan expiry and low stock notifications together", () => {
    const result = buildNotifications(
      { expiryDate: "2026-11-30T12:00:00.000Z" },
      [{ _id: "p1", productName: "Rice", stock: 2 }],
      now
    );

    expect(result).toHaveLength(2);
    expect(result.map(({ type }) => type)).toEqual(["plan-expiry", "low-stock"]);
  });

  it("does not notify for expired plans or stock above the threshold", () => {
    const result = buildNotifications(
      { expiryDate: "2026-11-27T12:00:00.000Z" },
      [{ _id: "p2", productName: "Tea", stock: 6 }],
      now
    );

    expect(result).toEqual([]);
  });

  it("includes a plan expiring today", () => {
    const result = buildNotifications({ expiryDate: now.toISOString() }, [], now);

    expect(result).toHaveLength(1);
    expect(result[0].type).toBe("plan-expiry");
  });
});
