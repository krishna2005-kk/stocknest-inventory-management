export function isInReportingPeriod(value, period, now = new Date()) {
  if (period === "all") return true;

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return false;

  if (period === "today") {
    return date.getFullYear() === now.getFullYear()
      && date.getMonth() === now.getMonth()
      && date.getDate() === now.getDate();
  }

  if (period === "month") {
    return date.getFullYear() === now.getFullYear()
      && date.getMonth() === now.getMonth()
      && date <= now;
  }

  if (period === "week") {
    const weekStart = new Date(now);
    weekStart.setHours(0, 0, 0, 0);
    weekStart.setDate(weekStart.getDate() - ((weekStart.getDay() + 6) % 7));
    return date >= weekStart && date <= now;
  }

  return true;
}
