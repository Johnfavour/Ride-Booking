const pad = (n: number) => String(n).padStart(2, '0');

export const toISODate = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const toTime = (d: Date) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;
export const todayISO = () => toISODate(new Date());

/** One hour from now, rounded up to the next quarter hour. */
export function defaultSchedule(): { date: string; time: string } {
  const d = new Date(Date.now() + 60 * 60 * 1000);
  d.setMinutes(Math.ceil(d.getMinutes() / 15) * 15, 0, 0);
  return { date: toISODate(d), time: toTime(d) };
}

export const toDate = (date: string, time: string) => new Date(`${date}T${time}`);

export function isAtLeastMinutesAhead(date: string, time: string, minutes: number): boolean {
  return toDate(date, time).getTime() - Date.now() >= minutes * 60 * 1000;
}
