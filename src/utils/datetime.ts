/**
 * Get current Sydney time as ISO-like string for database storage
 * Format: YYYY-MM-DD HH:MM:SS
 */
export function getSydneyNow(): string {
  const now = new Date();
  const sydneyFormatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Australia/Sydney",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });

  const parts = sydneyFormatter.formatToParts(now);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";

  return `${get("year")}-${get("month")}-${get("day")} ${get("hour")}:${get("minute")}:${get("second")}`;
}

/**
 * Convert a Sydney date string to display format
 * Input: YYYY-MM-DD HH:MM:SS
 * Output: DD/MM/YYYY, HH:MM:SS
 */
export function formatSydneyDate(dateString: string): string {
  const [datePart, timePart] = dateString.split(" ");
  const [year, month, day] = datePart.split("-");
  return `${day}/${month}/${year}, ${timePart}`;
}
