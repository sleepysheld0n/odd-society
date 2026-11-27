// Today's date in India as YYYY-MM-DD. IST has no daylight saving, so this is stable.
export function todayIST(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());
}