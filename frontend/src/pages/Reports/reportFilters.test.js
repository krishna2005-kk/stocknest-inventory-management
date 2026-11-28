import { isInReportingPeriod } from "./reportFilters";

describe("isInReportingPeriod", () => {
  const now = new Date(2026, 10, 28, 12, 0, 0);

  it("filters today, the current week, and the current month", () => {
    expect(isInReportingPeriod(new Date(2026, 10, 28, 8), "today", now)).toBe(true);
    expect(isInReportingPeriod(new Date(2026, 10, 23, 8), "week", now)).toBe(true);
    expect(isInReportingPeriod(new Date(2026, 10, 2, 8), "month", now)).toBe(true);
    expect(isInReportingPeriod(new Date(2026, 10, 22, 8), "week", now)).toBe(false);
  });

  it("keeps all valid dates for all time and rejects invalid dates in a period", () => {
    expect(isInReportingPeriod("2025-01-01", "all", now)).toBe(true);
    expect(isInReportingPeriod("not-a-date", "month", now)).toBe(false);
  });
});
