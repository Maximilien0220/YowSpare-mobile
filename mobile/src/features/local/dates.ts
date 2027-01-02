/** « 05/01/2027 » ou « 2027-01-05 » vers « 2027-01-05 », ou null si la date n'existe pas. */
export const parseDay = (text: string): string | null => {
  const local = text.trim().match(/^(\d{1,2})[/.\-\s](\d{1,2})[/.\-\s](\d{4})$/);
  const iso = text.trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
  const [year, month, day] = local ? [local[3], local[2], local[1]] : iso ? [iso[1], iso[2], iso[3]] : [];
  if (!year || !month || !day) return null;
  const date = new Date(Date.UTC(Number(year), Number(month) - 1, Number(day)));
  if (date.getUTCMonth() !== Number(month) - 1 || date.getUTCDate() !== Number(day)) return null;
  return date.toISOString().slice(0, 10);
};

export const dayText = (iso?: string | null) => {
  const day = iso ? parseDay(iso) : null;
  return day ? day.split("-").reverse().join("/") : "";
};

export const addDays = (days: number, from = new Date()) => {
  const date = new Date(from);
  date.setDate(date.getDate() + days);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
};
