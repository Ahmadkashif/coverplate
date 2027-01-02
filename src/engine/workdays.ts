// Days a housing authority's office is normally closed: weekends and the federal holidays in 5 U.S.C. 6103.
import { addDays } from "./deadlines.ts";

const pad = (n: number) => String(n).padStart(2, "0");
const weekday = (d: string) => new Date(`${d}T12:00:00Z`).getUTCDay();
/** The nth given weekday of a month. The last one when n is 0. */
function nth(year: number, month: number, day: number, n: number): string {
  let d = `${year}-${pad(month)}-01`;
  while (weekday(d) !== day) d = addDays(d, 1);
  d = addDays(d, 7 * Math.max(0, n - 1));
  if (n === 0) while (addDays(d, 7).slice(5, 7) === pad(month)) d = addDays(d, 7);
  return d;
}
export function federalHolidays(year: number): string[] {
  const fixed = ["01-01", "06-19", "07-04", "11-11", "12-25"].map((x) => `${year}-${x}`).concat(`${year + 1}-01-01`);
  // On a Saturday the Friday before is the day off, on a Sunday the Monday after.
  const seen = fixed.map((d) => (weekday(d) === 6 ? addDays(d, -1) : weekday(d) === 0 ? addDays(d, 1) : d));
  return [...seen, nth(year, 1, 1, 3), nth(year, 2, 1, 3), nth(year, 5, 1, 0), nth(year, 9, 1, 1), nth(year, 10, 1, 2), nth(year, 11, 4, 4)].filter((d) => d.startsWith(`${year}-`)).sort();
}
export const isWorkday = (d: string) => ![0, 6].includes(weekday(d)) && !federalHolidays(Number(d.slice(0, 4))).includes(d);
/** This day, or the next one on which an office is open. */
export function workday(d: string): string { while (!isWorkday(d)) d = addDays(d, 1); return d; }
