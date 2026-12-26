/* The Sitdown: one hour at 8 PM Toronto time every day, plus 3 PM on Saturday and Sunday.
   Pure clock maths, so the same answer comes out on any machine and across daylight-saving changes. */
export const HOUR = 3600e3, TZ = 'America/Toronto', hoursOn = dow => dow === 0 || dow === 6 ? [15, 20] : [20];
const fmt = new Intl.DateTimeFormat('en-US', { timeZone: TZ, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' });
/* the Toronto wall clock at an instant, written as if it were UTC */
const wall = ms => { const p = {}; for (const x of fmt.formatToParts(new Date(ms))) p[x.type] = +x.value; return Date.UTC(p.year, p.month - 1, p.day, p.hour % 24, p.minute, p.second) };
const instant = w => { const t = w - (wall(w) - w); return t - (wall(t) - w) };
/* { on, start, end, last }: the hour that is open now or opens next, and when the one before it started */
export function sitdown(now) {
  const day0 = Math.floor(wall(now) / 864e5) * 864e5; let last = 0;
  for (let d = -8; d < 9; d++) { const day = day0 + d * 864e5; for (const h of hoursOn(new Date(day).getUTCDay())) { const start = instant(day + h * HOUR), end = start + HOUR; if (now >= end) { last = start; continue } return { on: now >= start, start, end, last } } }
}
